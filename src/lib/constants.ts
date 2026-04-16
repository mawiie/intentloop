import type { ConversationMode, GoalStatus } from "@/lib/types/domain";

export const APP_NAME = "IntentLoop";
export const MAX_ACTIVE_GOALS = 2;
export const DEFAULT_LOCALE = "en-US";
export const DEFAULT_TIMEZONE = "America/New_York";

export const GOAL_STATUS_LABELS: Record<GoalStatus, string> = {
  draft_onboarding: "Onboarding",
  research_pending: "Research",
  plan_building: "Plan building",
  planned: "Active plan",
  archived: "Archived"
};

export const MODE_LABELS: Record<ConversationMode, string> = {
  onboarding: "Onboarding",
  planning: "Plan building",
  revision: "Revision",
  freeform: "Freeform"
};

export const TIME_ESTIMATES = {
  onboarding: "10 to 15 minutes",
  planning: "15 to 25 minutes",
  revision: "5 to 10 minutes",
  freeform: "2 to 5 minutes"
} as const;

export const NAV_LINKS = [
  { href: "/faq", label: "FAQ" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/disclaimer", label: "Disclaimer" }
];
