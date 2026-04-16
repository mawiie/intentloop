import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUserProfile } from "@/lib/auth";
import { captureException } from "@/lib/analytics";
import { applyPlanPatchForUser } from "@/lib/services/plan-patches";
import { planPatchSchema } from "@/lib/validation/plan";

type RouteContext = {
  params: Promise<{ goalId: string }>;
};

const applyPlanPatchSchema = z.object({
  patch: planPatchSchema,
  sourceMessageId: z.string().optional()
});

export async function POST(request: Request, context: RouteContext) {
  try {
    const user = await getCurrentUserProfile();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { goalId } = await context.params;
    const body = applyPlanPatchSchema.parse(await request.json());
    const result = await applyPlanPatchForUser(
      user,
      goalId,
      body.patch,
      "proposal_confirmed"
    );

    return NextResponse.json({
      ...result,
      sourceMessageId: body.sourceMessageId
    });
  } catch (error) {
    captureException(error, { route: "plan.apply-patch" });
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Unable to update the plan."
      },
      { status: 400 }
    );
  }
}
