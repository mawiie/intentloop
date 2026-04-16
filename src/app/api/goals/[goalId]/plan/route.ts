import { NextResponse } from "next/server";
import { getCurrentUserProfile } from "@/lib/auth";
import { getRepository } from "@/lib/data";
import { getGoalRecord } from "@/lib/services/goals";
import { mergePlanPatch } from "@/lib/services/plan-utils";
import { planPatchSchema } from "@/lib/validation/plan";
import { uniqueId } from "@/lib/utils";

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
  if (!record) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ plan: record.plan, goal: record.goal });
}

export async function PUT(request: Request, context: RouteContext) {
  const user = await getCurrentUserProfile();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { goalId } = await context.params;
  const record = await getGoalRecord(user.id, goalId);
  if (!record) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const patch = planPatchSchema.parse(await request.json());
  const repository = await getRepository();
  const plan = await repository.savePlan(mergePlanPatch(record.plan, record.goal, patch));

  await repository.createPlanVersion({
    id: uniqueId("planver"),
    planId: plan.id,
    version: plan.version,
    snapshot: plan,
    summary: "Plan edited directly.",
    createdAt: new Date().toISOString()
  });

  return NextResponse.json({ plan });
}
