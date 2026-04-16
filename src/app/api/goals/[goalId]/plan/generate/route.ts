import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUserProfile } from "@/lib/auth";
import { captureException } from "@/lib/analytics";
import { generatePlanCheckpoint } from "@/lib/services/plan-checkpoint";

type RouteContext = {
  params: Promise<{ goalId: string }>;
};

const generatePlanSchema = z.object({
  reason: z.enum(["manual", "break"]).default("manual")
});

export async function POST(request: Request, context: RouteContext) {
  try {
    const user = await getCurrentUserProfile();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { goalId } = await context.params;
    const body = generatePlanSchema.parse(await request.json().catch(() => ({})));
    const result = await generatePlanCheckpoint(user, goalId, body.reason);

    return NextResponse.json(result);
  } catch (error) {
    captureException(error, { route: "plan.generate" });
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to generate a plan checkpoint."
      },
      { status: 400 }
    );
  }
}
