export const clientEnv = {
  appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  posthogKey: process.env.POSTHOG_KEY,
  posthogHost: process.env.POSTHOG_HOST ?? "https://us.i.posthog.com",
  demoMode: process.env.NEXT_PUBLIC_DEMO_MODE ?? "on"
};
