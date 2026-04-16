# IntentLoop Web

IntentLoop Web is a planning-first ADHD behavior change product built with `Next.js`, `Supabase`, `Inngest`, `Resend`, and a provider-based AI layer.

## What ships in v1

- Public marketing surface: landing page, FAQ, privacy, terms, disclaimer
- Magic-link auth through Supabase, with a demo fallback while infra is unconfigured
- Goal lifecycle from onboarding to research to plan building
- AI-guided chat for onboarding, planning, revision, and freeform reflection
- Editable implementation plan document with version history
- One-off prompt preview email
- Privacy controls for export and deletion requests

## Stack

- `Next.js` App Router with TypeScript
- `Supabase` for auth and primary persistence
- `Inngest` for async research jobs
- `Resend` for one-off prompt test email
- `Anthropic` behind an `AIProvider` interface, with a mock provider for local use
- `PostHog` and `Sentry` hooks for analytics and errors

## Local setup

1. Copy `.env.example` to `.env.local`.
2. If you want a zero-config local run, leave Supabase unset and keep `NEXT_PUBLIC_DEMO_MODE=on`.
3. Install dependencies with `npm install`.
4. Start the app with `npm run dev`.

## Environment notes

- `INTENTLOOP_AI_PROVIDER=mock` keeps the product usable without an Anthropic key.
- Set `INTENTLOOP_AI_PROVIDER=anthropic` and `ANTHROPIC_API_KEY` to enable the live provider.
- If `INNGEST_EVENT_KEY` is absent, research runs inline from the API route.
- If `RESEND_API_KEY` is absent, prompt test sends return a preview response instead of sending an email.

## Supabase

- Apply the migration in [`supabase/migrations/0001_initial.sql`](/Users/wisdom/Desktop/IntentLoop/supabase/migrations/0001_initial.sql).
- The migration creates the core tables, RLS policies, and a profile sync trigger from `auth.users`.

## Tests

- `npm test` runs unit and integration tests with Vitest.
- The repository includes service-level integration coverage for onboarding, research, and plan-building state transitions.
