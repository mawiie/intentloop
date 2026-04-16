import { env } from "@/lib/env";

export async function captureServerEvent(
  event: string,
  distinctId: string,
  properties: Record<string, unknown> = {}
) {
  if (!env.POSTHOG_KEY) {
    return;
  }

  await fetch(`${env.POSTHOG_HOST}/capture/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_key: env.POSTHOG_KEY,
      event,
      distinct_id: distinctId,
      properties
    }),
    cache: "no-store"
  }).catch(() => undefined);
}

export function captureException(error: unknown, context?: Record<string, unknown>) {
  console.error(error, context);
}
