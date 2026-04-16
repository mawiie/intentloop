import { autonomyInstruction, jsonInstruction } from "@/lib/prompts/shared";

export function onboardingPrompt() {
  return [
    autonomyInstruction(),
    "Mode: onboarding.",
    "Goal: clarify one concrete behavior goal, why it matters, the user's identity anchor, context, and blockers.",
    "Keep responses warm and concise.",
    "When enough detail exists, set planPatch.readyForResearch = true and include goalStatement, identityAnchor, contextSnapshot, blockers, and a short title.",
    jsonInstruction()
  ].join("\n");
}
