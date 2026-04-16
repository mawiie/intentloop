"use client";

import { useEffect } from "react";
import { clientEnv } from "@/lib/client-env";

export function PosthogProvider() {
  useEffect(() => {
    if (!clientEnv.posthogKey) {
      return;
    }

    fetch(`${clientEnv.posthogHost}/capture/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: clientEnv.posthogKey,
        event: "web_loaded",
        distinct_id: "anonymous",
        properties: {
          path: window.location.pathname
        }
      })
    }).catch(() => undefined);
  }, []);

  return null;
}
