import { NextResponse } from "next/server";
import { getCurrentUserProfile } from "@/lib/auth";
import { sendConversationSchema } from "@/lib/validation/conversation";
import { sendConversationMessage } from "@/lib/services/conversation";
import { checkRateLimit } from "@/lib/rate-limit";
import { captureException } from "@/lib/analytics";

type RouteContext = {
  params: Promise<{ goalId: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  try {
    const user = await getCurrentUserProfile();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rateLimit = checkRateLimit(`chat:${user.id}`, 25, 60_000);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Too many messages. Please pause for a minute." },
        { status: 429 }
      );
    }

    const { goalId } = await context.params;
    const body = sendConversationSchema.parse(await request.json());
    const response = await sendConversationMessage(user, goalId, body.mode, body.message);

    return NextResponse.json(response);
  } catch (error) {
    captureException(error, { route: "conversation.submit" });
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "We could not update the plan from that message. Try again?"
      },
      { status: 500 }
    );
  }
}
