import { env } from "@/lib/env";
import { AnthropicAIProvider, createAnthropicProvider } from "@/lib/ai/anthropic";
import { MockAIProvider } from "@/lib/ai/mock";
import type { AIProvider } from "@/lib/ai/provider";

let provider: AIProvider | null = null;

export function getAIProvider(): AIProvider {
  if (provider) {
    return provider;
  }

  provider =
    env.INTENTLOOP_AI_PROVIDER === "anthropic" && env.ANTHROPIC_API_KEY
      ? createAnthropicProvider()
      : new MockAIProvider();

  return provider;
}

export { AnthropicAIProvider, MockAIProvider };
