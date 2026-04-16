import { describe, expect, it } from "vitest";
import type { Goal } from "@/lib/types/domain";
import {
  computePlanSpecificity,
  createEmptyPlan,
  mergePlanPatch,
  nextGoalStatus
} from "@/lib/services/plan-utils";

const goal: Goal = {
  id: "goal_test",
  userId: "user_test",
  title: "Exercise after work",
  goalText: "Exercise after work",
  identityAnchor: "I am someone who protects my energy.",
  contextSummary: "Work ends around 6pm on weekdays.",
  blockers: [],
  status: "draft_onboarding",
  active: true,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
};

describe("plan utils", () => {
  it("creates an empty plan from a goal", () => {
    const plan = createEmptyPlan(goal);
    expect(plan.goalStatement).toBe(goal.goalText);
    expect(plan.ifThenStatements).toHaveLength(0);
  });

  it("increases specificity as sections become concrete", () => {
    const plan = mergePlanPatch(null, goal, {
      goalStatement: "Exercise three times a week after work.",
      identityAnchor: "I am someone who protects my energy and cares for my body.",
      ifThenStatements: [
        {
          id: "ifthen_1",
          cue: "When I put my laptop in my bag after my Monday, Wednesday, and Friday 5:30pm meeting",
          response: "I will walk straight to the gym before I sit down at home.",
          firstAction: "Put on the shoes already in the car.",
          environmentSetup: "Gym bag and shoes stay in the car by Sunday night."
        }
      ],
      degradedModePlans: [
        {
          id: "degraded_1",
          title: "Low-capacity fallback",
          trigger: "If work feels overwhelming and my energy is low",
          minimumAction: "Change clothes and walk for 5 minutes."
        }
      ]
    });

    expect(computePlanSpecificity(plan)).toBeGreaterThan(45);
  });

  it("switches to planned once at least one if-then is saved", () => {
    const status = nextGoalStatus("plan_building", {
      status: "plan_building",
      ifThenStatements: [
        {
          id: "ifthen_1",
          cue: "After dinner",
          response: "I will put my phone on the charger",
          firstAction: "Stand up from the couch",
          environmentSetup: "Charger stays in the kitchen"
        }
      ]
    });

    expect(status).toBe("planned");
  });
});
