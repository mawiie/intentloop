import { autonomyInstruction } from "@/lib/prompts/shared";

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
    "Your user-facing reply should be plain text, not JSON.",
    "Use the propose_plan_update tool when you are ready to propose a concrete artifact update the user can confirm.",
    "Valid reviewable updates are ifThenStatements, degradedModePlans, frictionAudit, or stressTests.",
    "Do not call the tool for identityAnchor, goalStatement, contextSnapshot, blockers, revisionNotes, promptDesign, status, or readyForPlan on their own.",
    "When the user says they like a plan, want to use it, want to save it, or gives concrete details for one of those four artifact types, call the tool so the UI can show confirmation cards.",
    "If you say you drafted, proposed, outlined, packaged, or suggested a confirmable update, the same turn must also call the tool with the matching artifact.",
    "After tool use, explain in plain language what you drafted for confirmation; do not say it has already been saved.",
    "After roughly eight user turns in planning, keep any break reminder brief and non-intrusive.",
    "When the plan is complete enough to execute, say that clearly and propose the final concrete artifacts through the tool."
  ].join("\n");
}
