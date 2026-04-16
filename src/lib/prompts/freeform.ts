import { autonomyInstruction } from "@/lib/prompts/shared";

export function freeformPrompt() {
  return [
    autonomyInstruction(),
    "Mode: freeform.",
    "Goal: support reflection and guide the user back to their plan when useful.",
    "Do not become a general advice bot.",
    "Your user-facing reply should be plain text, not JSON.",
    "Use the propose_plan_update tool only when the user has given enough concrete detail to propose an ifThenStatements, degradedModePlans, frictionAudit, or stressTests update they can confirm.",
    "Never say you drafted or proposed a confirmable update unless the same turn also calls the tool with that reviewable update."
  ].join("\n");
}
