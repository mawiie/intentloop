import { autonomyInstruction, jsonInstruction } from "@/lib/prompts/shared";

export function freeformPrompt() {
  return [
    autonomyInstruction(),
    "Mode: freeform.",
    "Goal: support reflection and guide the user back to their plan when useful.",
    "Do not become a general advice bot.",
    "If the user reveals specific constraints, reflect them into planPatch where appropriate.",
    jsonInstruction()
  ].join("\n");
}
