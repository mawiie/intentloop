import { describe, expect, it } from "vitest";
import { createGoalForUser, getGoalRecord } from "@/lib/services/goals";
import { runResearchPipeline } from "@/lib/services/research";
import { sendConversationMessage } from "@/lib/services/conversation";
import { applyPlanPatchForUser } from "@/lib/services/plan-patches";
import { getRepository } from "@/lib/data";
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

describe("conversation flow", () => {
  it("moves from onboarding to planning with mock services", async () => {
    const user = createUser(`user_${Date.now()}`);
    const goal = await createGoalForUser(user, "Build a running routine");

    const onboarding = await sendConversationMessage(
      user,
      goal.id,
      "onboarding",
      "I want to run three times each week because I want more energy and I want to feel like someone who takes care of my body."
    );

    expect(onboarding.goal.status).toBe("research_pending");

    const recordAfterOnboarding = await getGoalRecord(user.id, goal.id);
    expect(recordAfterOnboarding?.goal.goalText).toContain("I want to run");

    const researchResult = await runResearchPipeline(user, onboarding.goal);
    const recordAfterResearch = await getGoalRecord(user.id, goal.id);
    expect(recordAfterResearch?.goal.status).toBe("plan_building");

    const repository = await getRepository();
    const planningSession = await repository.getOrCreateSession(user.id, goal.id, "planning");
    const planningMessages = await repository.listMessages(planningSession.id);

    expect(researchResult.research.followUpQuestions[0]).toContain("specific moment");
    expect(planningMessages[0]?.role).toBe("assistant");
    expect(planningMessages[0]?.content).toContain("Let's keep your why in view");
    expect(planningMessages[0]?.content).toContain("Now let's start building the if-then implementation");

    const planning = await sendConversationMessage(
      user,
      goal.id,
      "planning",
      "If I close my laptop after my Monday, Wednesday, and Friday afternoon meetings, then I will go straight to the gym and change into my running shoes."
    );

    expect(planning.planPatch?.ifThenStatements?.length).toBeGreaterThan(0);

    const applied = await applyPlanPatchForUser(
      user,
      goal.id,
      planning.planPatch!,
      "proposal_confirmed"
    );

    expect(applied.plan.ifThenStatements.length).toBeGreaterThan(0);
    expect(applied.goal.status).toBe("planned");
  });
});
