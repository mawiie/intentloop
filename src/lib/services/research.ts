import { getAIProvider } from "@/lib/ai";
import { captureException, captureServerEvent } from "@/lib/analytics";
import { getRepository } from "@/lib/data";
import type { Goal, ResearchContext, UserProfile } from "@/lib/types/domain";
import { uniqueId } from "@/lib/utils";

export async function runResearchPipeline(user: UserProfile, goal: Goal) {
  const provider = getAIProvider();
  const repository = await getRepository();

  try {
    const result = await provider.runResearch(goal, { profile: user });

    const research: ResearchContext = {
      id: uniqueId("research"),
      goalId: goal.id,
      summary: result.summary,
      sources: result.sources,
      followUpQuestions: result.followUpQuestions,
      createdAt: new Date().toISOString()
    };

    await repository.saveResearch(research);
    await repository.updateGoal({
      ...goal,
      status: "plan_building",
      updatedAt: new Date().toISOString()
    });

    await repository.saveAuditLog({
      id: uniqueId("audit"),
      userId: user.id,
      goalId: goal.id,
      action: "research_completed",
      payload: { sources: research.sources.length },
      createdAt: new Date().toISOString()
    });

    await captureServerEvent("research_completed", user.id, {
      goalId: goal.id
    });

    return research;
  } catch (error) {
    captureException(error, { goalId: goal.id, userId: user.id });
    throw error;
  }
}
