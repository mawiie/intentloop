import { z } from "zod";

const envSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_SUPABASE_URL: z.string().optional(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),
  ANTHROPIC_CONVERSATION_MODEL: z.string().default("claude-sonnet-4-6"),
  ANTHROPIC_RESEARCH_MODEL: z.string().default("claude-sonnet-4-6"),
  INTENTLOOP_AI_PROVIDER: z.enum(["anthropic", "mock"]).default("mock"),
  INNGEST_EVENT_KEY: z.string().optional(),
  INNGEST_SIGNING_KEY: z.string().optional(),
  RESEND_API_KEY: z.string().optional(),
  RESEND_FROM: z.string().default("IntentLoop <hello@example.com>"),
  POSTHOG_KEY: z.string().optional(),
  POSTHOG_HOST: z.string().url().default("https://us.i.posthog.com"),
  SENTRY_DSN: z.string().optional(),
  NEXT_PUBLIC_DEMO_MODE: z.enum(["on", "off"]).default("on")
});

export const env = envSchema.parse({
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
  ANTHROPIC_CONVERSATION_MODEL: process.env.ANTHROPIC_CONVERSATION_MODEL,
  ANTHROPIC_RESEARCH_MODEL: process.env.ANTHROPIC_RESEARCH_MODEL,
  INTENTLOOP_AI_PROVIDER: process.env.INTENTLOOP_AI_PROVIDER,
  INNGEST_EVENT_KEY: process.env.INNGEST_EVENT_KEY,
  INNGEST_SIGNING_KEY: process.env.INNGEST_SIGNING_KEY,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  RESEND_FROM: process.env.RESEND_FROM,
  POSTHOG_KEY: process.env.POSTHOG_KEY,
  POSTHOG_HOST: process.env.POSTHOG_HOST,
  SENTRY_DSN: process.env.SENTRY_DSN,
  NEXT_PUBLIC_DEMO_MODE: process.env.NEXT_PUBLIC_DEMO_MODE
});

export const hasSupabaseEnv =
  Boolean(env.NEXT_PUBLIC_SUPABASE_URL) &&
  Boolean(env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

export const hasServiceRole = Boolean(env.SUPABASE_SERVICE_ROLE_KEY);
export const isDemoMode = env.NEXT_PUBLIC_DEMO_MODE === "on" && !hasSupabaseEnv;
