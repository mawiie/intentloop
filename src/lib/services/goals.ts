import { MAX_ACTIVE_GOALS } from "@/lib/constants";
import { getRepository } from "@/lib/data";
import type { UserProfile } from "@/lib/types/domain";
import { uniqueId } from "@/lib/utils";

export async function createGoalForUser(user: UserProfile, title: string) {
  const repository = await getRepository();
  const goals = await repository.listGoals(user.id);
  const activeGoals = goals.filter((record) => record.goal.active);

  if (activeGoals.length >= MAX_ACTIVE_GOALS) {
    throw new Error(`IntentLoop limits active goals to ${MAX_ACTIVE_GOALS} in v1.`);
  }

  return repository.createGoal(user, title);
}

export async function getGoalRecord(userId: string, goalId: string) {
  const repository = await getRepository();
  return repository.getGoal(userId, goalId);
}

export async function listGoalRecords(userId: string) {
  const repository = await getRepository();
  const goals = await repository.listGoals(userId);
  return goals.filter((record) => record.goal.active && record.goal.status !== "archived");
}

export async function renameGoalForUser(user: UserProfile, goalId: string, title: string) {
  const repository = await getRepository();
  const record = await repository.getGoal(user.id, goalId);

  if (!record) {
    throw new Error("Goal not found.");
  }

  if (!record.goal.active || record.goal.status === "archived") {
    throw new Error("Archived goals cannot be renamed.");
  }

  const now = new Date().toISOString();
  const goal = await repository.updateGoal({
    ...record.goal,
    title,
    updatedAt: now
  });

  await repository.saveAuditLog({
    id: uniqueId("audit"),
    userId: user.id,
    goalId,
    action: "goal_renamed",
    payload: {
      previousTitle: record.goal.title,
      title
    },
    createdAt: now
  });

  return goal;
}

export async function archiveGoalForUser(user: UserProfile, goalId: string) {
  const repository = await getRepository();
  const record = await repository.getGoal(user.id, goalId);

  if (!record) {
    throw new Error("Goal not found.");
  }

  const now = new Date().toISOString();
  const goal = await repository.updateGoal({
    ...record.goal,
    active: false,
    status: "archived",
    updatedAt: now
  });

  await repository.saveAuditLog({
    id: uniqueId("audit"),
    userId: user.id,
    goalId,
    action: "goal_archived",
    payload: {
      title: record.goal.title,
      hadPlan: Boolean(record.plan)
    },
    createdAt: now
  });

  return goal;
}
