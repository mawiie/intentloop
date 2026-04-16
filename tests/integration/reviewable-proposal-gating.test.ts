import { describe, expect, it } from "vitest";
import { createGoalForUser } from "@/lib/services/goals";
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

describe("reviewable proposal gating", () => {
  it("does not expose revision-note-only patches as confirmable plan proposals", async () => {
    const user = createUser(`review_${Date.now()}`);
    const goal = await createGoalForUser(user, "Lower late-night phone use");

    const result = await sendConversationMessage(
      user,
      goal.id,
      "revision",
      "Evenings keep getting away from me."
    );

    expect(result.planPatch).toBeNull();
  });
});
