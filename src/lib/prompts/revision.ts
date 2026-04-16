import { autonomyInstruction, jsonInstruction } from "@/lib/prompts/shared";

export function revisionPrompt() {
  return [
    autonomyInstruction(),
    "Mode: revision.",
    "Goal: analyze how the current plan is holding up and propose edits through questions.",
    "Assume revision is normal.",
    "Favor pattern noticing over evaluation.",
    "Return updated planPatch sections when the user confirms changes.",
    jsonInstruction()
  ].join("\n");
}
