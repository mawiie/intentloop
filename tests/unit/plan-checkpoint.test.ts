import { describe, expect, it } from "vitest";
import { shouldAutoGeneratePlanCheckpoint } from "@/lib/services/plan-checkpoint";

describe("plan checkpoint trigger", () => {
  it("detects user intent to save the current plan", () => {
    expect(shouldAutoGeneratePlanCheckpoint("This is a good plan, let's use that.")).toBe(
      true
    );
    expect(shouldAutoGeneratePlanCheckpoint("Save this as the plan.")).toBe(true);
    expect(shouldAutoGeneratePlanCheckpoint("That works for me.")).toBe(true);
  });

  it("does not trigger for ordinary planning detail", () => {
    expect(
      shouldAutoGeneratePlanCheckpoint(
        "I usually open TikTok after dinner when I am tired."
      )
    ).toBe(false);
  });
});
