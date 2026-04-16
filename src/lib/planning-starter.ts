const cueQuestionPatterns = [
  /specific moment/i,
  /what happens right before/i,
  /right before/i,
  /\bcue\b/i,
  /\bsituation\b/i,
  /\bwhen\b/i
];

const defaultPlanningStarterQuestion =
  "What specific moment or situation usually happens right before this goal matters most?";

function trimSentence(value: string) {
  return value.trim().replace(/\s+/g, " ").replace(/[.?!]+$/, "");
}

export function normalizeIdentityAnchor(identityAnchor?: string | null) {
  const trimmed = trimSentence(identityAnchor ?? "");

  if (!trimmed) {
    return null;
  }

  if (/^i\s*(?:am|'m|’m)\s+becoming\b/i.test(trimmed)) {
    return `${trimmed}.`;
  }

  if (/^i\s*(?:am|'m|’m)\s+someone who\b/i.test(trimmed)) {
    return `${trimmed.replace(/^i\s*(?:am|'m|’m)\s+someone who/i, "I'm becoming someone who")}.`;
  }

  return `${trimmed}.`;
}

export function buildIdentityJourneyLine(identityAnchor?: string | null) {
  const normalized = normalizeIdentityAnchor(identityAnchor);
  return normalized ? `On this journey: ${normalized}` : null;
}

export function selectPlanningStarterQuestion(followUpQuestions: string[] = []) {
  return (
    followUpQuestions.find((question) =>
      cueQuestionPatterns.some((pattern) => pattern.test(question))
    ) ?? defaultPlanningStarterQuestion
  );
}

export function buildPlanningStarterPrompt(
  identityAnchor?: string | null,
  followUpQuestions: string[] = []
) {
  const question = selectPlanningStarterQuestion(followUpQuestions).trim();
  const normalizedIdentity = normalizeIdentityAnchor(identityAnchor);

  if (normalizedIdentity) {
    return `Let's keep your why in view: ${normalizedIdentity} Now let's start building the if-then implementation. ${question} One sentence is enough.`;
  }

  return "Before we build the if-then implementation, why is this goal important to you? Envision the type of person you are becoming as you achieve this goal. One sentence is enough, then we'll turn that into the cue and first action.";
}
