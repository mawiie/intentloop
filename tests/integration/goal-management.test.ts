import { describe, expect, it } from "vitest";
import {
  archiveGoalForUser,
  createGoalForUser,
  getGoalRecord,
  listGoalRecords,
  renameGoalForUser
} from "@/lib/services/goals";
import { generatePlanCheckpoint } from "@/lib/services/plan-checkpoint";
import { sendConversationMessage } from "@/lib/services/conversation";
import type { UserProfile } from "@/lib/types/domain";

function createUser(id: string): UserProfile {
  return {
    id,
    email: `${id}@example.com`,
    name: "Test User",
    locale: "en-US",
    timezone: "America/New_York",
    preferences: {},
    createdAt: new Date().toISOString()
  };
}

describe("goal management", () => {
  it("renames a goal and hides it after archive", async () => {
    const user = createUser(`manager_${Date.now()}`);
    const goal = await createGoalForUser(user, "Original goal name");

    const renamed = await renameGoalForUser(user, goal.id, "Renamed goal");
    expect(renamed.title).toBe("Renamed goal");

    const record = await getGoalRecord(user.id, goal.id);
    expect(record?.goal.title).toBe("Renamed goal");

    await archiveGoalForUser(user, goal.id);
    const activeGoals = await listGoalRecords(user.id);

    expect(activeGoals).toHaveLength(0);
  });

  it("saves a standalone plan checkpoint from planning chat", async () => {
    const user = createUser(`checkpoint_${Date.now()}`);
    const goal = await createGoalForUser(user, "Reduce social app use");

    await sendConversationMessage(
      user,
      goal.id,
      "planning",
      "If I open Instagram or TikTok after dinner, then I will close it and put my phone on the charger in the kitchen."
    );

    const result = await generatePlanCheckpoint(user, goal.id, "break");

    expect(result.plan.ifThenStatements.length).toBeGreaterThan(0);
    expect(result.plan.ifThenStatements[0]?.cue).toContain("Instagram");
  });
});
