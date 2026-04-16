import type { PlanPatch } from "@/lib/types/domain";
import { uniqueId } from "@/lib/utils";

export type ReviewablePlanProposal = {
  id: string;
  label: string;
  preview: string;
  patch: PlanPatch;
};

export function hasReviewablePlanUpdate(
  patch: PlanPatch | null | undefined
): patch is PlanPatch {
  if (!patch) {
    return false;
  }

  return Boolean(
    patch.ifThenStatements?.length ||
      patch.degradedModePlans?.length ||
      patch.frictionAudit?.length ||
      patch.stressTests?.length
  );
}

export function getReviewablePlanPatch(
  patch: PlanPatch | null | undefined
): PlanPatch | null {
  return hasReviewablePlanUpdate(patch) ? patch : null;
}

function proposalSupportingFields(patch: PlanPatch): PlanPatch {
  return {
    title: patch.title,
    goalStatement: patch.goalStatement,
    identityAnchor: patch.identityAnchor,
    contextSnapshot: patch.contextSnapshot,
    blockers: patch.blockers
  };
}

export function listReviewablePlanProposals(
  patch: PlanPatch | null | undefined
): ReviewablePlanProposal[] {
  if (!hasReviewablePlanUpdate(patch)) {
    return [];
  }

  const shared = proposalSupportingFields(patch);
  const proposals: ReviewablePlanProposal[] = [];

  for (const statement of patch.ifThenStatements ?? []) {
    proposals.push({
      id: `ifthen:${statement.id}`,
      label: "If-then",
      preview: `If ${statement.cue}, then ${statement.response}`,
      patch: {
        ...shared,
        ifThenStatements: [statement]
      }
    });
  }

  for (const degraded of patch.degradedModePlans ?? []) {
    proposals.push({
      id: `degraded:${degraded.id}`,
      label: "Degraded mode",
      preview: `${degraded.trigger} -> ${degraded.minimumAction}`,
      patch: {
        ...shared,
        degradedModePlans: [degraded]
      }
    });
  }

  for (const friction of patch.frictionAudit ?? []) {
    proposals.push({
      id: `friction:${friction.id}`,
      label: "Friction audit",
      preview: `${friction.obstacle} -> ${friction.mitigation}`,
      patch: {
        ...shared,
        frictionAudit: [friction]
      }
    });
  }

  for (const stress of patch.stressTests ?? []) {
    proposals.push({
      id: `stress:${stress.id}`,
      label: "Stress test",
      preview: `${stress.scenario} -> ${stress.response}`,
      patch: {
        ...shared,
        stressTests: [stress]
      }
    });
  }

  return proposals;
}

export function mergeReviewableProposalPatches(proposals: ReviewablePlanProposal[]) {
  const merged = proposals.reduce<PlanPatch>((current, proposal) => {
    const patch = proposal.patch;

    return {
      title: current.title ?? patch.title,
      goalStatement: current.goalStatement ?? patch.goalStatement,
      identityAnchor: current.identityAnchor ?? patch.identityAnchor,
      contextSnapshot: current.contextSnapshot ?? patch.contextSnapshot,
      blockers: current.blockers ?? patch.blockers,
      ifThenStatements: [
        ...(current.ifThenStatements ?? []),
        ...(patch.ifThenStatements ?? [])
      ],
      degradedModePlans: [
        ...(current.degradedModePlans ?? []),
        ...(patch.degradedModePlans ?? [])
      ],
      frictionAudit: [
        ...(current.frictionAudit ?? []),
        ...(patch.frictionAudit ?? [])
      ],
      stressTests: [
        ...(current.stressTests ?? []),
        ...(patch.stressTests ?? [])
      ]
    };
  }, {});

  if (!merged.ifThenStatements?.length) {
    delete merged.ifThenStatements;
  }

  if (!merged.degradedModePlans?.length) {
    delete merged.degradedModePlans;
  }

  if (!merged.frictionAudit?.length) {
    delete merged.frictionAudit;
  }

  if (!merged.stressTests?.length) {
    delete merged.stressTests;
  }

  return merged;
}

function nonEmptyString(value: unknown) {
  if (typeof value !== "string") {
    return undefined;
  }

  const normalized = value.trim();
  return normalized.length ? normalized : undefined;
}

function buildFirstAction(response: string) {
  return response
    .replace(/^I will\s+/i, "")
    .replace(/^to\s+/i, "")
    .trim()
    .slice(0, 160);
}

function extractIfThenFromText(text: string) {
  const compact = text.replace(/\s+/g, " ").trim();
  if (!compact) {
    return null;
  }

  const explicit = compact.match(/\bif\s+(.{6,180}?)\s*,?\s*then\s+(.{6,220}?)(?:[.!?]|$)/i);
  if (explicit) {
    return {
      cue: explicit[1].trim(),
      response: explicit[2].trim()
    };
  }

  const when = compact.match(
    /\bwhen\s+(.{6,180}?)(?:,|\s+then)\s+(?:i will|i'll)\s+(.{6,220}?)(?:[.!?]|$)/i
  );
  if (when) {
    return {
      cue: `When ${when[1].trim()}`,
      response: `I will ${when[2].trim()}`
    };
  }

  return null;
}

function extractFrictionAuditFromText(text: string) {
  const items = text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => /^[-*]\s+/.test(line))
    .map((line) => line.replace(/^[-*]\s+/, ""))
    .map((line) => {
      const parts = line.split(/:\s+(.+)/).filter(Boolean);
      const obstacle = nonEmptyString(parts[0]);
      const mitigation = nonEmptyString(parts[1]);

      if (!obstacle || !mitigation) {
        return null;
      }

      return {
        id: uniqueId("friction"),
        obstacle,
        mitigation
      };
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  return items.length ? items : undefined;
}

function cleanInlineFormatting(text: string) {
  return text
    .replace(/\*\*/g, "")
    .replace(/__/g, "")
    .replace(/`/g, "")
    .trim();
}

function extractLabeledSections(text: string) {
  const sections = new Map<string, string>();
  const normalized = text.replace(/\r/g, "");
  const pattern =
    /(?:^|\n{2,})(?:[-*]\s+)?(?:\*\*)?([A-Za-z][A-Za-z /-]{1,40}?):(?:\*\*)?\s*([\s\S]*?)(?=(?:\n{2,}(?:[-*]\s+)?(?:\*\*)?[A-Za-z][A-Za-z /-]{1,40}?:)|$)/g;

  for (const match of normalized.matchAll(pattern)) {
    const label = cleanInlineFormatting(match[1] ?? "").toLowerCase();
    const body = cleanInlineFormatting(match[2] ?? "");

    if (label && body) {
      sections.set(label, body);
    }
  }

  return sections;
}

function sentenceStart(text: string) {
  const normalized = cleanInlineFormatting(text);
  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}

function inferBedRuleIfThen(rule: string, environmentSetup?: string) {
  const normalizedRule = cleanInlineFormatting(rule);
  if (!normalizedRule) {
    return null;
  }

  const response = /before you get into bed/i.test(normalizedRule)
    ? "I will dock my phone before I get into bed and leave it there until I am physically standing in the morning."
    : sentenceStart(normalizedRule);

  return {
    id: uniqueId("ifthen"),
    cue: "Before I get into bed at night",
    response,
    firstAction: "Dock my phone before getting into bed.",
    environmentSetup:
      environmentSetup ||
      "Keep the phone's docking spot visible and within easy reach of the bed boundary."
  };
}

function inferCoreMechanicIfThen(coreMechanic: string, environmentSetup?: string) {
  const normalized = cleanInlineFormatting(coreMechanic);
  if (!normalized) {
    return null;
  }

  if (/walking away\s*=\s*return it/i.test(normalized) || /walking away/i.test(normalized)) {
    return {
      id: uniqueId("ifthen"),
      cue: "When I finish intentional phone use at one of its homes",
      response: "I will return the phone to its home before I walk away.",
      firstAction: "Place the phone back on the dock or in the pouch.",
      environmentSetup: environmentSetup || normalized
    };
  }

  return {
    id: uniqueId("ifthen"),
    cue: "When I want to use my phone intentionally at home",
    response: sentenceStart(normalized),
    firstAction: "Bring the phone back to its home before using it.",
    environmentSetup: environmentSetup || normalized
  };
}

function inferDegradedModePlan(text: string) {
  const normalized = cleanInlineFormatting(text);
  if (!normalized) {
    return null;
  }

  return {
    id: uniqueId("degraded"),
    title: /bag|travel|portable|cafe/i.test(normalized)
      ? "Portable phone home"
      : "Degraded mode",
    trigger: /bag|travel|portable|cafe/i.test(normalized)
      ? "When I am away from the default home setup"
      : "When the usual setup is unavailable or capacity is lower",
    minimumAction: normalized
  };
}

function inferStressTests(text: string) {
  const normalized = cleanInlineFormatting(text);
  if (!normalized) {
    return undefined;
  }

  const lines = normalized
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const tests = lines
    .map((line) => {
      const pair = line.match(/^(.{6,120}?)\s*(?:->|=>|:)\s*(.{6,220})$/);
      if (pair) {
        return {
          id: uniqueId("stress"),
          scenario: sentenceStart(pair[1]),
          response: sentenceStart(pair[2])
        };
      }

      const when = line.match(/\bwhen\s+(.{6,140}?)\s*,?\s*(?:i will|i'll)\s+(.{6,220})/i);
      if (when) {
        return {
          id: uniqueId("stress"),
          scenario: `When ${when[1].trim()}`,
          response: `I will ${when[2].trim()}`
        };
      }

      return null;
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  return tests.length ? tests : undefined;
}

function mentionsConfirmableProposal(text: string) {
  return (
    /\b(drafted|proposed|packaged|outlined|suggested)\b[\s\S]{0,160}\b(confirm|review|approve)\b/i.test(
      text
    ) ||
    /\bfor you to confirm\b/i.test(text) ||
    /\bsuggested plan update\b/i.test(text)
  );
}

export function inferReviewablePlanPatchFromContent(
  assistantContent: string,
  latestUserContent?: string | null
) {
  if (!mentionsConfirmableProposal(assistantContent)) {
    return null;
  }

  const patch: PlanPatch = {};
  const sections = extractLabeledSections(assistantContent);
  const identityAnchor = sections.get("identity anchor");
  const coreMechanic = sections.get("core mechanic");
  const bedRule = sections.get("bed rule");
  const degradedMode = sections.get("degraded mode");
  const stressTests = sections.get("stress test") ?? sections.get("stress tests");

  if (identityAnchor) {
    patch.identityAnchor = identityAnchor;
  }

  if (coreMechanic) {
    patch.contextSnapshot = coreMechanic;
  }

  if (/\bif-then\b|\bimplementation\b/i.test(assistantContent)) {
    const inferredIfThen =
      extractIfThenFromText(latestUserContent ?? "") ??
      extractIfThenFromText(assistantContent);

    if (inferredIfThen) {
      patch.ifThenStatements = [
        {
          id: uniqueId("ifthen"),
          cue: inferredIfThen.cue,
          response: inferredIfThen.response,
          firstAction: buildFirstAction(inferredIfThen.response),
          environmentSetup:
            "Put the needed object or environmental support in place before the cue happens."
        }
      ];
    }
  }

  if (!patch.ifThenStatements?.length) {
    const inferredStatements = [bedRule ? inferBedRuleIfThen(bedRule, coreMechanic) : null]
      .concat(coreMechanic ? inferCoreMechanicIfThen(coreMechanic, coreMechanic) : null)
      .filter((item): item is NonNullable<typeof item> => Boolean(item));

    if (inferredStatements.length) {
      patch.ifThenStatements = inferredStatements;
    }
  }

  if (!patch.degradedModePlans?.length && degradedMode) {
    const inferredDegradedMode = inferDegradedModePlan(degradedMode);

    if (inferredDegradedMode) {
      patch.degradedModePlans = [inferredDegradedMode];
    }
  }

  if (!patch.stressTests?.length && stressTests) {
    patch.stressTests = inferStressTests(stressTests);
  }

  if (/\bfriction audit\b/i.test(assistantContent)) {
    const frictionAudit = extractFrictionAuditFromText(assistantContent);

    if (frictionAudit?.length) {
      patch.frictionAudit = frictionAudit;
    }
  }

  return getReviewablePlanPatch(patch);
}
