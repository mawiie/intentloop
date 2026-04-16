"use client";

import { createBrowserClient } from "@supabase/ssr";
import { clientEnv } from "@/lib/client-env";

let client:
  | ReturnType<typeof createBrowserClient>
  | null = null;

export function createSupabaseBrowserClient() {
  if (!clientEnv.supabaseUrl || !clientEnv.supabaseAnonKey) {
    return null;
  }

  if (!client) {
    client = createBrowserClient(
      clientEnv.supabaseUrl,
      clientEnv.supabaseAnonKey
    );
  }

  return client;
}
