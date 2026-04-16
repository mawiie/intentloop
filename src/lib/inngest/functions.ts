import { inngest } from "@/lib/inngest/client";
import type { Goal, UserProfile } from "@/lib/types/domain";
import { runResearchPipeline } from "@/lib/services/research";

export const researchGoalFunction = inngest.createFunction(
  {
    id: "research-goal",
    triggers: [{ event: "goal/research.requested" }]
  },
  async ({ event }) => {
    const profile = event.data.profile as UserProfile;
    const goal = event.data.goal as Goal;

    await runResearchPipeline(profile, goal);
    return { ok: true };
  }
);
