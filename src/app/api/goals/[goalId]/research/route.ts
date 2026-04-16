import { NextResponse } from "next/server";
import { getCurrentUserProfile } from "@/lib/auth";
import { env } from "@/lib/env";
import { getGoalRecord } from "@/lib/services/goals";
import { runResearchPipeline } from "@/lib/services/research";
import { inngest } from "@/lib/inngest/client";
import { captureException } from "@/lib/analytics";

type RouteContext = {
  params: Promise<{ goalId: string }>;
};

export async function POST(_: Request, context: RouteContext) {
  try {
    const user = await getCurrentUserProfile();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { goalId } = await context.params;
    const goalRecord = await getGoalRecord(user.id, goalId);

    if (!goalRecord) {
      return NextResponse.json({ error: "Goal not found." }, { status: 404 });
    }

    if (env.INNGEST_EVENT_KEY) {
      await inngest.send({
        name: "goal/research.requested",
        data: {
          profile: user,
          goal: goalRecord.goal
        }
      });

      return NextResponse.json({ ok: true, status: "queued" });
    }

    await runResearchPipeline(user, goalRecord.goal);
    return NextResponse.json({ ok: true, status: "completed" });
  } catch (error) {
    captureException(error, { route: "research.prepare" });
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "We hit a snag preparing the planning session. Your data is safe. Try again?"
      },
      { status: 500 }
    );
  }
}
