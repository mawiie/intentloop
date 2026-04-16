import { NextResponse } from "next/server";
import { getCurrentUserProfile } from "@/lib/auth";
import { promptTestSchema } from "@/lib/validation/conversation";
import { sendPromptTestEmail } from "@/lib/services/email";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const user = await getCurrentUserProfile();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rateLimit = checkRateLimit(`prompt-test:${user.id}`, 5, 60_000);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Too many prompt tests. Please wait before sending another one." },
      { status: 429 }
    );
  }

  const body = promptTestSchema.parse(await request.json());
  const result = await sendPromptTestEmail(body);

  return NextResponse.json(result);
}
