import { env } from "@/lib/env";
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
import { onboardingPrompt } from "@/lib/prompts/onboarding";
import { planningPrompt } from "@/lib/prompts/planning";
import { revisionPrompt } from "@/lib/prompts/revision";
import { freeformPrompt } from "@/lib/prompts/freeform";
import { planPatchSchema } from "@/lib/validation/plan";

type AnthropicMessageResponse = {
  content?: Array<Record<string, any>>;
  error?: {
    message?: string;
    type?: string;
  };
};

type ResearchJson = {
  summary?: unknown;
  sources?: unknown;
  followUpQuestions?: unknown;
};

type ConversationJson = {
  content?: unknown;
  summary?: unknown;
  planPatch?: unknown;
  plan_patch?: unknown;
};

const planPatchKeys = new Set([
  "title",
  "goalStatement",
  "identityAnchor",
  "contextSnapshot",
  "blockers",
  "ifThenStatements",
  "degradedModePlans",
  "combAssessment",
  "frictionAudit",
  "stressTests",
  "promptDesign",
  "revisionNotes",
  "status",
  "readyForResearch",
  "readyForPlan",
  "planSpecificityHint"
]);

function promptForMode(mode: ConversationMode) {
  switch (mode) {
    case "onboarding":
      return onboardingPrompt();
    case "planning":
      return planningPrompt();
    case "revision":
      return revisionPrompt();
    case "freeform":
    default:
      return freeformPrompt();
  }
}

function messageHistory(messages: ConversationMessage[]) {
  return messages.map((message) => ({
    role: message.role === "assistant" ? "assistant" : "user",
    content: message.content
  }));
}

function textFromResponse(content: Array<Record<string, any>>) {
  return content
    .filter((block) => block.type === "text")
    .map((block) => String(block.text ?? ""))
    .join("");
}

function parseObjectCandidate<T>(raw: string): T | null {
  const trimmed = raw.trim();
  const withoutFence = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  for (const candidate of [
    trimmed,
    withoutFence,
    withoutFence.slice(withoutFence.indexOf("{"), withoutFence.lastIndexOf("}") + 1)
  ]) {
    if (!candidate || !candidate.startsWith("{")) {
      continue;
    }

    try {
      return JSON.parse(candidate) as T;
    } catch {
      // Try the next representation before falling back to prose.
    }
  }

  return null;
}

function normalizePlanPatch(value: unknown): PlanPatch | undefined {
  if (!value || typeof value !== "object") {
    return undefined;
  }

  const parsed = planPatchSchema.safeParse(value);
  if (parsed.success) {
    return parsed.data;
  }

  const safePatch: Record<string, unknown> = {};
  const candidate = value as Record<string, unknown>;

  for (const [key, patchValue] of Object.entries(candidate)) {
    if (!planPatchKeys.has(key)) {
      continue;
    }

    const partial = planPatchSchema.safeParse({ [key]: patchValue });
    if (partial.success) {
      safePatch[key] = patchValue;
    }
  }

  const safeParsed = planPatchSchema.safeParse(safePatch);
  return safeParsed.success && Object.keys(safePatch).length ? safeParsed.data : undefined;
}

function contentFromMalformedJson(raw: string) {
  const match = raw.match(
    /"content"\s*:\s*"([\s\S]*?)"\s*,\s*"(?:summary|planPatch|plan_patch)"/
  );
  if (!match?.[1]) {
    return raw;
  }

  return match[1]
    .replace(/\\"/g, "\"")
    .replace(/\\n/g, "\n")
    .replace(/\\t/g, "\t");
}

export function parseConversationJson(raw: string): AIConversationTurn {
  const parsed = parseObjectCandidate<ConversationJson>(raw);

  if (parsed) {
    const planPatch = normalizePlanPatch(parsed.planPatch ?? parsed.plan_patch);

    return {
      content: String(parsed.content ?? "").trim() || contentFromMalformedJson(raw),
      summary: parsed.summary ? String(parsed.summary) : undefined,
      planPatch
    };
  }

  return {
    content: contentFromMalformedJson(raw),
    summary: "AI response could not be parsed into structured output."
  };
}

function normalizeSources(value: unknown): AIResearchResult["sources"] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((source) => {
      if (!source || typeof source !== "object") {
        return null;
      }

      const record = source as Record<string, unknown>;
      return {
        title: String(record.title ?? "Background source"),
        url: String(record.url ?? ""),
        note: String(record.note ?? record.description ?? "")
      };
    })
    .filter((source): source is AIResearchResult["sources"][number] => Boolean(source));
}

function normalizeQuestions(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.map((question) => String(question)).filter(Boolean);
}

export function parseResearchJson(raw: string): AIResearchResult {
  const parsed = parseObjectCandidate<ResearchJson>(raw);

  if (parsed) {
    return {
      summary: String(parsed.summary ?? raw).trim(),
      sources: normalizeSources(parsed.sources),
      followUpQuestions: normalizeQuestions(parsed.followUpQuestions)
    };
  }

  return {
    summary:
      raw.trim() ||
      "Research completed, but the provider did not return a structured summary.",
    sources: [],
    followUpQuestions: [
      "What cue should start this behavior?",
      "What is the smallest low-capacity version?",
      "What would make the first action easier to start?"
    ]
  };
}

function contextBlock(context: AIConversationContext) {
  return JSON.stringify(
    {
      profile: {
        locale: context.profile.locale,
        timezone: context.profile.timezone
      },
      goal: {
        title: context.goal.title,
        goalText: context.goal.goalText,
        identityAnchor: context.goal.identityAnchor,
        status: context.goal.status,
        blockers: context.goal.blockers
      },
      plan: context.plan,
      research: context.research,
      sessionSummary: context.session.summary
    },
    null,
    2
  );
}

export class AnthropicAIProvider implements AIProvider {
  constructor(private readonly apiKey: string) {}

  private async createMessage(body: Record<string, any>) {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": this.apiKey,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify(body)
    });

    const text = await response.text();
    let payload: AnthropicMessageResponse = {};

    try {
      payload = text ? (JSON.parse(text) as AnthropicMessageResponse) : {};
    } catch {
      payload = {
        error: {
          message: text.slice(0, 240)
        }
      };
    }

    if (!response.ok) {
      throw new Error(
        payload.error?.message ?? `Anthropic request failed with ${response.status}.`
      );
    }

    if (!payload.content) {
      throw new Error("Anthropic response did not include message content.");
    }

    return payload.content;
  }

  async runConversation(
    mode: ConversationMode,
    context: AIConversationContext,
    messages: ConversationMessage[]
  ): Promise<AIConversationTurn> {
    const content = await this.createMessage({
      model: env.ANTHROPIC_CONVERSATION_MODEL,
      max_tokens: 1200,
      system: `${promptForMode(mode)}\n\nContext:\n${contextBlock(context)}`,
      messages: messageHistory(messages)
    });

    return parseConversationJson(textFromResponse(content));
  }

  async runResearch(
    goal: Goal,
    context: Pick<AIConversationContext, "profile">
  ): Promise<AIResearchResult> {
    const content = await this.createMessage({
      model: env.ANTHROPIC_RESEARCH_MODEL,
      max_tokens: 1400,
      system: [
        "You are an internal research agent for IntentLoop.",
        "Research the user's behavior goal with evidence-based, practical planning guidance.",
        "Return valid JSON only with keys summary, sources, followUpQuestions. Do not use markdown fences or prose outside the JSON object.",
        "If web search is unavailable, still return a JSON object with a concise summary, empty sources, and follow-up questions.",
        "Do not include clinical advice or medication recommendations."
      ].join(" "),
      messages: [
        {
          role: "user",
          content: `Goal: ${goal.goalText}\nLocale: ${context.profile.locale}\nTimezone: ${context.profile.timezone}`
        }
      ],
      tools: [
        {
          type: "web_search_20250305",
          name: "web_search",
          max_uses: 4,
          user_location: {
            type: "approximate",
            country: "US",
            city: "New York",
            region: "New York",
            timezone: context.profile.timezone
          }
        }
      ]
    });

    const raw = textFromResponse(content);
    return parseResearchJson(raw);
  }

  async moderate(input: string, locale: string): Promise<ModerationResult> {
    return moderateInput(input, locale);
  }
}

export function createAnthropicProvider() {
  if (!env.ANTHROPIC_API_KEY) {
    throw new Error("ANTHROPIC_API_KEY is required for the Anthropic provider.");
  }

  return new AnthropicAIProvider(env.ANTHROPIC_API_KEY);
}
