import type {
  Goal,
  GoalStatus,
  ImplementationPlan,
  PlanPatch
} from "@/lib/types/domain";
import { clamp, uniqueId } from "@/lib/utils";

function cueSpecificityScore(value: string) {
  let score = 0;

  if (/\bwhen\b|\bafter\b|\bbefore\b|\bat\b/i.test(value)) {
    score += 20;
  }

  if (/\b(mon|tues|wednes|thurs|fri|satur|sun|am|pm|\d{1,2}:\d{2})/i.test(value)) {
    score += 15;
  }

  if (value.split(" ").length >= 6) {
    score += 15;
  }

  return score;
}

function responseSpecificityScore(value: string) {
  let score = 0;

  if (value.split(" ").length >= 8) {
    score += 20;
  }

  if (/\bwalk\b|\bopen\b|\bput\b|\bstart\b|\bwrite\b|\btake\b|\bmove\b/i.test(value)) {
    score += 15;
  }

  if (/\bminutes?\b|\breps?\b|\bpages?\b|\bblocks?\b|\bstep/i.test(value)) {
    score += 10;
  }

  return score;
}

export function computePlanSpecificity(plan: ImplementationPlan | null) {
  if (!plan) {
    return 0;
  }

  let score = 10;

  if (plan.goalStatement.length > 20) {
    score += 10;
  }

  if (plan.identityAnchor.length > 20) {
    score += 10;
  }

  score += Math.min(plan.ifThenStatements.length, 5) * 6;
  score += Math.min(plan.degradedModePlans.length, 3) * 5;
  score += Math.min(plan.frictionAudit.length, 5) * 3;
  score += Math.min(plan.stressTests.length, 5) * 3;

  for (const statement of plan.ifThenStatements) {
    score += cueSpecificityScore(statement.cue);
    score += responseSpecificityScore(statement.response);
    if (statement.firstAction.length >= 8) {
      score += 5;
    }
  }

  if (plan.combAssessment) {
    score += 12;
  }

  if (plan.promptDesign) {
    score += 8;
  }

  return clamp(score, 0, 100);
}

export function createEmptyPlan(goal: Goal): ImplementationPlan {
  return {
    id: uniqueId("plan"),
    goalId: goal.id,
    version: 1,
    goalStatement: goal.goalText || goal.title,
    identityAnchor: goal.identityAnchor || "",
    contextSnapshot: goal.contextSummary || "",
    blockers: goal.blockers || [],
    ifThenStatements: [],
    degradedModePlans: [],
    combAssessment: null,
    frictionAudit: [],
    stressTests: [],
    promptDesign: null,
    revisionNotes: [],
    specificityScore: 0,
    updatedAt: new Date().toISOString()
  };
}

export function mergePlanPatch(
  existing: ImplementationPlan | null,
  goal: Goal,
  patch: PlanPatch
) {
  const base = existing ?? createEmptyPlan(goal);

  const merged: ImplementationPlan = {
    ...base,
    goalStatement: patch.goalStatement ?? base.goalStatement,
    identityAnchor: patch.identityAnchor ?? base.identityAnchor,
    contextSnapshot: patch.contextSnapshot ?? base.contextSnapshot,
    blockers: patch.blockers ?? base.blockers,
    ifThenStatements: patch.ifThenStatements ?? base.ifThenStatements,
    degradedModePlans: patch.degradedModePlans ?? base.degradedModePlans,
    combAssessment:
      patch.combAssessment === undefined ? base.combAssessment : patch.combAssessment,
    frictionAudit: patch.frictionAudit ?? base.frictionAudit,
    stressTests: patch.stressTests ?? base.stressTests,
    promptDesign: patch.promptDesign === undefined ? base.promptDesign : patch.promptDesign,
    revisionNotes: patch.revisionNotes ?? base.revisionNotes,
    updatedAt: new Date().toISOString(),
    version: existing ? existing.version + 1 : 1
  };

  merged.specificityScore = computePlanSpecificity(merged);
  return merged;
}

export function nextGoalStatus(
  currentStatus: GoalStatus,
  patch: PlanPatch
): GoalStatus {
  if (patch.readyForResearch) {
    return "research_pending";
  }

  if (patch.readyForPlan) {
    return "planned";
  }

  if (patch.ifThenStatements?.length) {
    return "planned";
  }

  if (patch.status) {
    return patch.status;
  }

  if (currentStatus === "research_pending") {
    return "plan_building";
  }

  return currentStatus;
}
