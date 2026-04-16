import { NextResponse } from "next/server";
import { getCurrentUserProfile } from "@/lib/auth";
import { getGoalRecord } from "@/lib/services/goals";
import { getRepository } from "@/lib/data";

type RouteContext = {
  params: Promise<{ goalId: string }>;
};

export async function GET(_: Request, context: RouteContext) {
  const user = await getCurrentUserProfile();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { goalId } = await context.params;
  const record = await getGoalRecord(user.id, goalId);

  if (!record?.plan) {
    return NextResponse.json({ versions: [] });
  }

  const repository = await getRepository();
  const versions = await repository.listPlanVersions(record.plan.id);
  return NextResponse.json({ versions });
}
