import { NextResponse } from "next/server";
import { getCurrentUserProfile } from "@/lib/auth";
import { createGoalSchema } from "@/lib/validation/conversation";
import { createGoalForUser, listGoalRecords } from "@/lib/services/goals";

export async function GET() {
  const user = await getCurrentUserProfile();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const goals = await listGoalRecords(user.id);
  return NextResponse.json({ goals });
}

export async function POST(request: Request) {
  const user = await getCurrentUserProfile();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = createGoalSchema.parse(await request.json());

  try {
    const goal = await createGoalForUser(user, body.title);
    return NextResponse.json({ goal });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to create goal." },
      { status: 400 }
    );
  }
}
