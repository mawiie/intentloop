import { NextResponse } from "next/server";
import { getCurrentUserProfile } from "@/lib/auth";
import {
  archiveGoalForUser,
  getGoalRecord,
  renameGoalForUser
} from "@/lib/services/goals";
import { updateGoalSchema } from "@/lib/validation/conversation";
import { captureException } from "@/lib/analytics";

type RouteContext = {
  params: Promise<{ goalId: string }>;
};

export async function GET(_: Request, context: RouteContext) {
  const user = await getCurrentUserProfile();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { goalId } = await context.params;
  const goal = await getGoalRecord(user.id, goalId);

  if (!goal) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(goal);
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const user = await getCurrentUserProfile();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { goalId } = await context.params;
    const body = updateGoalSchema.parse(await request.json());
    const goal = await renameGoalForUser(user, goalId, body.title);

    return NextResponse.json({ goal });
  } catch (error) {
    captureException(error, { route: "goal.update" });
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unable to update this goal."
      },
      { status: 400 }
    );
  }
}

export async function DELETE(_: Request, context: RouteContext) {
  try {
    const user = await getCurrentUserProfile();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { goalId } = await context.params;
    const goal = await archiveGoalForUser(user, goalId);

    return NextResponse.json({ goal });
  } catch (error) {
    captureException(error, { route: "goal.archive" });
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unable to archive this goal."
      },
      { status: 400 }
    );
  }
}
