import {
  DEFAULT_TIMEZONE,
  MAX_ACTIVE_GOALS,
  TIME_ESTIMATES
} from "@/lib/constants";
import type { AIProvider } from "@/lib/ai/provider";
import { moderateInput } from "@/lib/safety";
import type {
  AIConversationContext,
  AIConversationTurn,
  AIResearchResult,
  ConversationMessage,
  ConversationMode,
  Goal,
  ModerationResult,
  PlanPatch
} from "@/lib/types/domain";
import { uniqueId } from "@/lib/utils";

function lastUserMessage(messages: ConversationMessage[]) {
  return [...messages].reverse().find((message) => message.role === "user")?.content ?? "";
}

function inferTitle(value: string) {
  return value
    .split(/[.!?]/)[0]
    .replace(/^i want to\s+/i, "")
    .trim()
    .slice(0, 80);
}

function buildOnboardingPatch(message: string): PlanPatch {
  const ready = message.length > 80 || /because/i.test(message);
  return {
    title: inferTitle(message) || "New goal",
    goalStatement: message,
    identityAnchor: /because (.*)/i.test(message)
      ? `I’m becoming someone who ${message.match(/because (.*)/i)?.[1] ?? "follows through"}`
      : "I’m becoming someone who follows through on what matters.",
    contextSnapshot:
      "Context still in progress. The user has begun describing their goal and motivation.",
    blockers: [],
    readyForResearch: ready,
    status: ready ? "research_pending" : "draft_onboarding"
  };
}

function buildPlanningPatch(
  message: string,
  context: AIConversationContext
): PlanPatch | undefined {
  const lower = message.toLowerCase();

  if (lower.includes("if") && lower.includes("then")) {
    return {
      ifThenStatements: [
        {
          id: uniqueId("ifthen"),
          cue: message.split("then")[0].replace(/^if/i, "").trim(),
          response: message.split("then")[1]?.trim() ?? message,
          firstAction: "Start with the smallest visible action.",
          environmentSetup: "Put the needed materials where the cue will happen."
        }
      ],
      status: "plan_building"
    };
  }

  if (lower.includes("low capacity") || lower.includes("bad day")) {
    return {
      degradedModePlans: [
        {
          id: uniqueId("degraded"),
          title: "Low-capacity version",
          trigger: "When the day feels overloaded or energy is low",
          minimumAction: message
        }
      ]
    };
  }

  if (lower.includes("remind") || lower.includes("notification") || lower.includes("prompt")) {
    return {
      promptDesign: {
        timingRules: ["One reminder before the cue window", "One softer follow-up if ignored"],
        contentTemplate: message,
        channels: ["in_app", "email"],
        escalationPreference: "soft_follow_up",
        quietHoursStart: context.profile.preferences.quietHoursStart ?? "21:30",
        quietHoursEnd: context.profile.preferences.quietHoursEnd ?? "07:30"
      }
    };
  }

  if (
    context.plan?.ifThenStatements.length &&
    context.plan?.degradedModePlans.length &&
    context.plan?.promptDesign
  ) {
    return {
      readyForPlan: true,
      status: "planned",
      revisionNotes: ["Mock provider marked the plan as ready based on core sections being filled."]
    };
  }

  return undefined;
}

function mockTurn(
  mode: ConversationMode,
  context: AIConversationContext,
  messages: ConversationMessage[]
): AIConversationTurn {
  const message = lastUserMessage(messages);

  switch (mode) {
    case "onboarding":
      return {
        content:
          "Tell me about one behavior you want to make easier to follow through on, and why it matters enough to earn space in your life right now.",
        summary: "Onboarding in progress",
        planPatch: buildOnboardingPatch(message)
      };
    case "planning":
      return {
        content:
          "Let’s make the next step more concrete. What is the exact cue you can observe, and what is the very first physical action you’ll take when it happens?",
        summary: "Plan building in progress",
        planPatch: buildPlanningPatch(message, context)
      };
    case "revision":
      return {
        content:
          "What part of the current plan has felt hardest to follow lately: noticing the cue, starting the action, or protecting the environment around it?",
        summary: "Revision chat active",
        planPatch: {
          revisionNotes: [
            "User opened a revision session to inspect what is making the plan harder to follow."
          ]
        }
      };
    case "freeform":
    default:
      return {
        content:
          "What stood out in the last few days, and do you want to reflect on it or turn it into a concrete update to the plan?",
        summary: "Freeform reflection",
        planPatch: undefined
      };
  }
}

export class MockAIProvider implements AIProvider {
  async runConversation(
    mode: ConversationMode,
    context: AIConversationContext,
    messages: ConversationMessage[]
  ) {
    return mockTurn(mode, context, messages);
  }

  async runResearch(goal: Goal): Promise<AIResearchResult> {
    return {
      summary: [
        `IntentLoop mock research prepared a planning brief for "${goal.goalText || goal.title}".`,
        "Focus on making the cue externally visible, reducing setup friction, and defining a smaller fallback for overloaded days.",
        "The plan builder should ask about environmental prep, competing routines, and how success will feel on an average weekday."
      ].join(" "),
      sources: [
        {
          title: "Implementation intentions overview",
          url: "https://en.wikipedia.org/wiki/Implementation_intention",
          note: "Use specific cues and concrete responses."
        },
        {
          title: "COM-B model overview",
          url: "https://en.wikipedia.org/wiki/COM-B",
          note: "Check capability, opportunity, and motivation directly."
        }
      ],
      followUpQuestions: [
        "What specific moment or situation usually happens right before this goal matters most?",
        "What will physically need to be ready before the cue fires?",
        "What is the smallest version of this behavior on a low-capacity day?",
        "How should the user be reminded without adding pressure?"
      ]
    };
  }

  async moderate(input: string, locale: string): Promise<ModerationResult> {
    return moderateInput(input, locale);
  }
}

export const mockProfileDefaults = {
  locale: "en-US",
  timezone: DEFAULT_TIMEZONE,
  maxActiveGoals: MAX_ACTIVE_GOALS,
  timeEstimate: TIME_ESTIMATES.onboarding
};
