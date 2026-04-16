import { describe, expect, it } from "vitest";
import {
  inferReviewablePlanPatchFromContent,
  getReviewablePlanPatch,
  hasReviewablePlanUpdate,
  listReviewablePlanProposals,
  mergeReviewableProposalPatches
} from "@/lib/reviewable-plan-patch";

describe("reviewable plan patch gating", () => {
  it("accepts concrete artifact updates", () => {
    const patch = {
      ifThenStatements: [
        {
          id: "ifthen_1",
          cue: "after dinner",
          response: "put my phone on the charger",
          firstAction: "stand up from the couch",
          environmentSetup: "charger stays in the kitchen"
        }
      ],
      status: "plan_building" as const
    };

    expect(hasReviewablePlanUpdate(patch)).toBe(true);
    expect(getReviewablePlanPatch(patch)).toEqual(patch);
  });

  it("rejects housekeeping-only patches", () => {
    const patch = {
      revisionNotes: ["User is still working through why evenings are hard."],
      status: "plan_building" as const,
      readyForPlan: false
    };

    expect(hasReviewablePlanUpdate(patch)).toBe(false);
    expect(getReviewablePlanPatch(patch)).toBeNull();
  });

  it("infers a reviewable if-then patch when the assistant says it drafted one for confirmation", () => {
    const patch = inferReviewablePlanPatchFromContent(
      "I've drafted an if-then statement for you to confirm.",
      "If I close my laptop after my afternoon meeting, then I will put on my running shoes and walk outside."
    );

    expect(patch?.ifThenStatements?.[0]?.cue).toContain("close my laptop");
    expect(patch?.ifThenStatements?.[0]?.response).toContain("put on my running shoes");
  });

  it("infers a friction audit from drafted bullet points", () => {
    const patch = inferReviewablePlanPatchFromContent(`I've drafted a friction audit for you to confirm.

- Bedroom: magnetic charging stand close enough to return
- Kitchen: magnetic fridge pouch`, "");

    expect(patch?.frictionAudit).toHaveLength(2);
    expect(patch?.frictionAudit?.[0]?.obstacle).toBe("Bedroom");
  });

  it("infers if-then and degraded-mode proposals from a labeled implementation summary", () => {
    const patch = inferReviewablePlanPatchFromContent(
      `I've drafted your complete implementation plan below — confirm it and it'll be saved.

**Identity anchor:** Someone who reclaims deep attention and lets boredom become a creative catalyst for building unconventional things.

**Core mechanic:** Two phone homes (magnetic dock in bedroom, magnetic fridge pouch in kitchen). Standing near the home = intentional use. Walking away = return it.

**Bed rule:** Phone docks before you get into bed. Doesn't leave the dock until you're physically standing in the morning.

**Degraded mode:** Magnetic pouch and dock travel with you. Bag becomes the phone home in cafes and places where dock isn't available.`,
      ""
    );

    expect(patch?.identityAnchor).toContain("reclaims deep attention");
    expect(patch?.ifThenStatements?.length).toBeGreaterThan(0);
    expect(patch?.ifThenStatements?.[0]?.cue).toContain("Before I get into bed");
    expect(patch?.degradedModePlans?.[0]?.minimumAction).toContain("Bag becomes the phone home");
  });

  it("splits a multi-section patch into section-level proposals", () => {
    const proposals = listReviewablePlanProposals({
      identityAnchor: "Someone who follows through calmly.",
      ifThenStatements: [
        {
          id: "ifthen_1",
          cue: "After dinner",
          response: "I will put my phone on the charger",
          firstAction: "Stand up from the couch",
          environmentSetup: "Charger stays in the kitchen"
        }
      ],
      degradedModePlans: [
        {
          id: "degraded_1",
          title: "Portable phone home",
          trigger: "When I am away from the kitchen charger",
          minimumAction: "Use the pouch in my bag instead"
        }
      ]
    });

    expect(proposals).toHaveLength(2);
    expect(proposals[0]?.label).toBe("If-then");
    expect(proposals[1]?.label).toBe("Degraded mode");
  });

  it("merges selected reviewable proposals into one patch", () => {
    const proposals = listReviewablePlanProposals({
      identityAnchor: "Someone who follows through calmly.",
      ifThenStatements: [
        {
          id: "ifthen_1",
          cue: "After dinner",
          response: "I will put my phone on the charger",
          firstAction: "Stand up from the couch",
          environmentSetup: "Charger stays in the kitchen"
        }
      ],
      degradedModePlans: [
        {
          id: "degraded_1",
          title: "Portable phone home",
          trigger: "When I am away from the kitchen charger",
          minimumAction: "Use the pouch in my bag instead"
        }
      ]
    });

    const merged = mergeReviewableProposalPatches(proposals);

    expect(merged.identityAnchor).toBe("Someone who follows through calmly.");
    expect(merged.ifThenStatements).toHaveLength(1);
    expect(merged.degradedModePlans).toHaveLength(1);
    expect(merged.frictionAudit).toBeUndefined();
  });
});
