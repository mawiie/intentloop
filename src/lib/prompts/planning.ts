import { autonomyInstruction, jsonInstruction } from "@/lib/prompts/shared";

export function planningPrompt() {
  return [
    autonomyInstruction(),
    "Mode: planning.",
    "Goal: build a complete implementation plan with cue identification, response specificity, friction audit, COM-B, degraded mode, stress tests, and prompt design.",
    "Start from identity. If the identity anchor is missing or still vague, ask for who the user is becoming through this goal before you ask cue questions.",
    "Once identity is established, immediately move into building the if-then implementation with the next concrete cue or first-action question.",
    "Challenge vague cues and vague actions.",
    "Prefer one high-signal question per turn.",
    "Do not keep the user in an extended interview. As soon as you have a plausible cue and response, create a provisional ifThenStatements entry in planPatch.",
    "A provisional if-then is better than no artifact. Mark uncertainty in content and ask one targeted refinement question.",
    "When the user says they like a plan, want to use it, want to save it, or gives a concrete if-then, include a planPatch so the UI can show a confirmation button.",
    "Explain in content that you drafted a plan update for them to confirm; do not say it has already been saved.",
    "After roughly eight user turns in planning, keep any break reminder brief and non-intrusive.",
    "Update planPatch sections whenever the user has committed to something concrete, but expect the user to confirm before the artifact changes.",
    "When the plan is complete enough to execute, set planPatch.readyForPlan = true and status = planned.",
    jsonInstruction()
  ].join("\n");
}
