import { getAIProvider } from "@/lib/ai";
import { captureException, captureServerEvent } from "@/lib/analytics";
import { getRepository } from "@/lib/data";
import { crisisReply } from "@/lib/safety";
import type {
  AIConversationContext,
  ConversationMessage,
  ConversationMode,
  GoalRecord,
  UserProfile
} from "@/lib/types/domain";
import { uniqueId } from "@/lib/utils";
import {
  getReviewablePlanPatch,
  inferReviewablePlanPatchFromContent
} from "@/lib/reviewable-plan-patch";
import { applyPlanPatchForUser } from "@/lib/services/plan-patches";

function buildContext(
  user: UserProfile,
  goalRecord: GoalRecord,
  sessionId: string,
  mode: ConversationMode
): AIConversationContext {
  return {
    profile: user,
    goal: goalRecord.goal,
    plan: goalRecord.plan,
    research: goalRecord.research,
    session: {
      id: sessionId,
      userId: user.id,
      goalId: goalRecord.goal.id,
      mode,
      summary: goalRecord.activeConversation?.summary ?? "",
      createdAt: goalRecord.activeConversation?.createdAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
  };
}

export async function sendConversationMessage(
  user: UserProfile,
  goalId: string,
  mode: ConversationMode,
  content: string
) {
  const repository = await getRepository();
  const goalRecord = await repository.getGoal(user.id, goalId);

  if (!goalRecord) {
    throw new Error("Goal not found.");
  }

  const provider = getAIProvider();
  const moderation = await provider.moderate(content, user.locale);

  if (moderation.state === "crisis") {
    await repository.saveSafetyEvent({
      id: uniqueId("safety"),
      userId: user.id,
      goalId,
      eventType: "crisis",
      severity: "high",
      inputSnippet: content.slice(0, 240),
      resources: moderation.resources ?? [],
      createdAt: new Date().toISOString()
    });

    return {
      assistantMessage: crisisReply(user.locale),
      plan: goalRecord.plan,
      goal: goalRecord.goal,
      session: await repository.getOrCreateSession(user.id, goalId, mode),
      messages: []
    };
  }

  if (moderation.state === "medical") {
    await repository.saveSafetyEvent({
      id: uniqueId("safety"),
      userId: user.id,
      goalId,
      eventType: "medical",
      severity: "medium",
      inputSnippet: content.slice(0, 240),
      resources: moderation.resources ?? [],
      createdAt: new Date().toISOString()
    });
  }

  const session = await repository.getOrCreateSession(user.id, goalId, mode);
  const previousMessages = await repository.listMessages(session.id);
  const userMessage: ConversationMessage = {
    id: uniqueId("msg"),
    sessionId: session.id,
    role: "user",
    content,
    planPatch: null,
    createdAt: new Date().toISOString()
  };

  const context = buildContext(user, goalRecord, session.id, mode);

  try {
    const turn = await provider.runConversation(mode, context, [
      ...previousMessages,
      userMessage
    ]);
    const reviewablePlanPatch =
      mode === "onboarding"
        ? null
        : getReviewablePlanPatch(turn.planPatch) ??
          inferReviewablePlanPatchFromContent(turn.content, content);

    const assistantMessage: ConversationMessage = {
      id: uniqueId("msg"),
      sessionId: session.id,
      role: "assistant",
      content:
        moderation.state === "medical" && moderation.message
          ? `${moderation.message}\n\n${turn.content}`
          : turn.content,
      planPatch: reviewablePlanPatch,
      createdAt: new Date().toISOString()
    };

    await repository.appendMessages([userMessage, assistantMessage]);

    let updatedGoal = goalRecord.goal;
    let updatedPlan = goalRecord.plan;

    if (turn.planPatch && mode === "onboarding") {
      const applied = await applyPlanPatchForUser(
        user,
        goalId,
        turn.planPatch,
        "conversation_auto"
      );
      updatedGoal = applied.goal;
      updatedPlan = applied.plan;
    }

    await repository.updateSession({
      ...session,
      summary: turn.summary ?? session.summary,
      updatedAt: new Date().toISOString()
    });

    await repository.saveAuditLog({
      id: uniqueId("audit"),
      userId: user.id,
      goalId,
      action: "conversation_turn",
      payload: {
        mode,
        planPatch: Boolean(reviewablePlanPatch),
        rawPlanPatch: Boolean(turn.planPatch),
        inferredPlanPatch:
          Boolean(reviewablePlanPatch) && !Boolean(getReviewablePlanPatch(turn.planPatch)),
        planPatchApplied: Boolean(turn.planPatch && mode === "onboarding"),
        moderation: moderation.state
      },
      createdAt: new Date().toISOString()
    });

    await captureServerEvent("conversation_turn_completed", user.id, {
      goalId,
      mode,
      specificityScore: updatedPlan?.specificityScore ?? 0
    });

    return {
      assistantMessage: assistantMessage.content,
      plan: updatedPlan,
      goal: updatedGoal,
      planPatch: reviewablePlanPatch,
      session,
      messages: [...previousMessages, userMessage, assistantMessage]
    };
  } catch (error) {
    captureException(error, { goalId, userId: user.id, mode });
    throw error;
  }
}
