import { Resend } from "resend";
import { env } from "@/lib/env";
import type { PromptTestPayload } from "@/lib/types/domain";

export async function sendPromptTestEmail(payload: PromptTestPayload) {
  if (!env.RESEND_API_KEY) {
    return {
      ok: true,
      transport: "preview",
      message: "RESEND_API_KEY is not configured, so no email was sent."
    };
  }

  const resend = new Resend(env.RESEND_API_KEY);

  await resend.emails.send({
    from: env.RESEND_FROM,
    to: payload.to,
    subject: payload.subject,
    text: `${payload.previewText}\n\nThis is a one-off prompt preview from IntentLoop.`,
    html: `
      <div style="font-family: Georgia, serif; line-height: 1.6; color: #2a2520;">
        <p>${payload.previewText}</p>
        <p style="color: #71675c;">This is a one-off prompt preview from IntentLoop.</p>
      </div>
    `
  });

  return { ok: true, transport: "resend" };
}
