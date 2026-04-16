import { getAIProvider } from "@/lib/ai";
import { captureException } from "@/lib/analytics";
import { getRepository } from "@/lib/data";
import {
  mergePlanPatch,
  nextGoalStatus
} from "@/lib/services/plan-utils";
import type {
  AIConversationContext,
  ConversationMessage,
  Goal,
  GoalRecord,
  PlanPatch,
  UserProfile
} from "@/lib/types/domain";
import { uniqueId } from "@/lib/utils";

type CheckpointReason = "manual" | "break";

export function shouldAutoGeneratePlanCheckpoint(message: string) {
  return /\b(use that|use this|save this|save that|go with that|go with this|lock it in|that works|looks good|good plan|let'?s use|make that the plan|turn this into (?:a )?plan|ship it)\b/i.test(
    message
  );
}

function transcriptFromMessages(messages: ConversationMessage[]) {
  return messages.map((message) => `${message.role}: ${message.content}`).join("\n");
}

function extractIfThen(transcript: string) {
  const compact = transcript.replace(/\s+/g, " ");
  const explicit = compact.match(/\bif\s+(.{6,180}?)\s+then\s+(.{6,220}?)(?:[.!?]|$)/i);

  if (explicit) {
    return {
      cue: explicit[1].trim(),
      response: explicit[2].trim()
    };
  }

  const when = compact.match(
    /\bwhen\s+(.{6,180}?)(?:,|\s+then)\s+(?:i will|i'll)\s+(.{6,220}?)(?:[.!?]|$)/i
  );

  if (when) {
    return {
      cue: `When ${when[1].trim()}`,
      response: `I will ${when[2].trim()}`
    };
  }

  return null;
}

function fallbackCue(goal: Goal, transcript: string) {
  if (/\binstagram\b|\btiktok\b|\bsocial\b/i.test(`${goal.title} ${goal.goalText} ${transcript}`)) {
    return "When I open Instagram or TikTok without a specific reason";
  }

  return "When I notice the target situation starting";
}

function fallbackResponse(goal: Goal, transcript: string) {
  if (/\binstagram\b|\btiktok\b|\bsocial\b/i.test(`${goal.title} ${goal.goalText} ${transcript}`)) {
    return "I will close the app and start a two-minute replacement action";
  }

  return `I will take the smallest visible step toward ${goal.goalText || goal.title}`;
}

function checkpointFallbackPatch(record: GoalRecord, messages: ConversationMessage[]): PlanPatch {
  const transcript = transcriptFromMessages(messages);
  const extracted = extractIfThen(transcript);
  const cue = extracted?.cue ?? fallbackCue(record.goal, transcript);
  const response = extracted?.response ?? fallbackResponse(record.goal, transcript);

  return {
    goalStatement: record.goal.goalText || record.plan?.goalStatement || record.goal.title,
    identityAnchor: record.goal.identityAnchor || record.plan?.identityAnchor,
    contextSnapshot:
      record.goal.contextSummary ||
      record.plan?.contextSnapshot ||
      "Saved as a checkpoint from the planning conversation so far.",
    blockers: record.goal.blockers.length ? record.goal.blockers : record.plan?.blockers,
    ifThenStatements: [
      {
        id: uniqueId("ifthen"),
        cue,
        response,
        firstAction: response.replace(/^I will\s+/i, "").slice(0, 160),
        environmentSetup:
          "Before the cue window, remove one friction point and put the replacement option within reach."
      }
    ],
    degradedModePlans: [
      {
        id: uniqueId("degraded"),
        title: "Low-capacity checkpoint",
        trigger: "When the full plan feels too heavy to start",
        minimumAction: "Pause for 10 seconds, name the cue, and do the smallest version."
      }
    ],
    frictionAudit: [
      {
        id: uniqueId("friction"),
        obstacle: "The cue or first action may still need sharpening.",
        mitigation: "Use this saved draft as the next session's starting point."
      }
    ],
    revisionNotes: ["Checkpoint saved from the planning conversation."]
  };
}

function mergeCheckpointPatch(fallback: PlanPatch, modelPatch?: PlanPatch): PlanPatch {
  if (!modelPatch) {
    return fallback;
  }

  return {
    ...fallback,
    ...modelPatch,
    ifThenStatements: modelPatch.ifThenStatements?.length
      ? modelPatch.ifThenStatements
      : fallback.ifThenStatements,
    degradedModePlans: modelPatch.degradedModePlans?.length
      ? modelPatch.degradedModePlans
      : fallback.degradedModePlans,
    frictionAudit: modelPatch.frictionAudit?.length
      ? modelPatch.frictionAudit
      : fallback.frictionAudit,
    revisionNotes: [
      ...(fallback.revisionNotes ?? []),
      ...(modelPatch.revisionNotes ?? [])
    ]
  };
}

function buildCheckpointContext(
  user: UserProfile,
  record: GoalRecord,
  sessionId: string
): AIConversationContext {
  return {
    profile: user,
    goal: record.goal,
    plan: record.plan,
    research: record.research,
    session: {
      id: sessionId,
      userId: user.id,
      goalId: record.goal.id,
      mode: "planning",
      summary: record.activeConversation?.summary ?? "",
      createdAt: record.activeConversation?.createdAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
  };
}

export async function generatePlanCheckpoint(
  user: UserProfile,
  goalId: string,
  reason: CheckpointReason
) {
  const repository = await getRepository();
  const record = await repository.getGoal(user.id, goalId);

  if (!record) {
    throw new Error("Goal not found.");
  }

  const session = await repository.getOrCreateSession(user.id, goalId, "planning");
  const messages = await repository.listMessages(session.id);
  const fallback = checkpointFallbackPatch(record, messages);
  let modelPatch: PlanPatch | undefined;

  try {
    const provider = getAIProvider();
    const turn = await provider.runConversation("planning", buildCheckpointContext(user, record, session.id), [
      ...messages,
      {
        id: uniqueId("msg"),
        sessionId: session.id,
        role: "user",
        content:
          "Create or update the standalone implementation plan artifact now from the conversation so far. Prefer a provisional cue-response implementation over asking more questions. Return JSON with content and planPatch.",
        planPatch: null,
        createdAt: new Date().toISOString()
      }
    ]);
    modelPatch = turn.planPatch;
  } catch (error) {
    captureException(error, { goalId, route: "plan.checkpoint" });
  }

  const patch = mergeCheckpointPatch(fallback, modelPatch);
  const plan = await repository.savePlan(mergePlanPatch(record.plan, record.goal, patch));
  const nextStatus = nextGoalStatus(record.goal.status, patch);
  const status =
    record.goal.status === "research_pending" && nextStatus === "research_pending"
      ? "plan_building"
      : nextStatus;

  const goal = await repository.updateGoal({
    ...record.goal,
    title: patch.title ?? record.goal.title,
    goalText: patch.goalStatement ?? record.goal.goalText,
    identityAnchor: patch.identityAnchor ?? record.goal.identityAnchor,
    contextSummary: patch.contextSnapshot ?? record.goal.contextSummary,
    blockers: patch.blockers ?? record.goal.blockers,
    status,
    updatedAt: new Date().toISOString()
  });

  await repository.createPlanVersion({
    id: uniqueId("planver"),
    planId: plan.id,
    version: plan.version,
    snapshot: plan,
    summary:
      reason === "break"
        ? "Plan checkpoint saved so the user can take a break."
        : "Plan checkpoint generated from conversation.",
    createdAt: new Date().toISOString()
  });

  await repository.saveAuditLog({
    id: uniqueId("audit"),
    userId: user.id,
    goalId,
    action: "plan_checkpoint_generated",
    payload: {
      reason,
      specificityScore: plan.specificityScore,
      ifThenCount: plan.ifThenStatements.length
    },
    createdAt: new Date().toISOString()
  });

  return {
    goal,
    plan
  };
}
