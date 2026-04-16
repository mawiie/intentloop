import { captureServerEvent } from "@/lib/analytics";
import { getRepository } from "@/lib/data";
import {
  mergePlanPatch,
  nextGoalStatus
} from "@/lib/services/plan-utils";
import type { Goal, GoalRecord, PlanPatch, PlanVersion, UserProfile } from "@/lib/types/domain";
import { uniqueId } from "@/lib/utils";

function planVersionFromGoal(
  goal: Goal,
  planId: string,
  snapshot: GoalRecord["plan"],
  summary: string
): PlanVersion {
  return {
    id: uniqueId("planver"),
    planId,
    version: snapshot?.version ?? 1,
    snapshot: snapshot!,
    summary,
    createdAt: new Date().toISOString()
  };
}

export async function applyPlanPatchForUser(
  user: UserProfile,
  goalId: string,
  patch: PlanPatch,
  source: "conversation_auto" | "proposal_confirmed" | "manual_edit"
) {
  const repository = await getRepository();
  const record = await repository.getGoal(user.id, goalId);

  if (!record) {
    throw new Error("Goal not found.");
  }

  const updatedGoal = await repository.updateGoal({
    ...record.goal,
    title: patch.title ?? record.goal.title,
    goalText: patch.goalStatement ?? record.goal.goalText,
    identityAnchor: patch.identityAnchor ?? record.goal.identityAnchor,
    contextSummary: patch.contextSnapshot ?? record.goal.contextSummary,
    blockers: patch.blockers ?? record.goal.blockers,
    status: nextGoalStatus(record.goal.status, patch),
    updatedAt: new Date().toISOString()
  });

  const plan = await repository.savePlan(mergePlanPatch(record.plan, updatedGoal, patch));

  await repository.createPlanVersion(
    planVersionFromGoal(
      updatedGoal,
      plan.id,
      plan,
      source === "proposal_confirmed"
        ? "Plan updated from a confirmed chat proposal."
        : "Plan updated from conversation."
    )
  );

  await repository.saveAuditLog({
    id: uniqueId("audit"),
    userId: user.id,
    goalId,
    action: "plan_patch_applied",
    payload: {
      source,
      keys: Object.keys(patch),
      specificityScore: plan.specificityScore
    },
    createdAt: new Date().toISOString()
  });

  await captureServerEvent("plan_patch_applied", user.id, {
    goalId,
    source,
    specificityScore: plan.specificityScore
  });

  return {
    goal: updatedGoal,
    plan
  };
}
