import { z } from "zod";

export const ifThenSchema = z.object({
  id: z.string(),
  cue: z.string().min(1),
  response: z.string().min(1),
  firstAction: z.string().min(1),
  environmentSetup: z.string().min(1)
});

export const degradedModeSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  trigger: z.string().min(1),
  minimumAction: z.string().min(1)
});

export const combAssessmentSchema = z.object({
  capability: z.string().min(1),
  opportunity: z.string().min(1),
  motivation: z.string().min(1),
  contingencyPlan: z.string().min(1)
});

export const frictionAuditSchema = z.object({
  id: z.string(),
  obstacle: z.string().min(1),
  mitigation: z.string().min(1)
});

export const stressTestSchema = z.object({
  id: z.string(),
  scenario: z.string().min(1),
  response: z.string().min(1)
});

export const promptDesignSchema = z.object({
  timingRules: z.array(z.string().min(1)).min(1),
  contentTemplate: z.string().min(1),
  channels: z.array(z.enum(["in_app", "email"])).min(1),
  escalationPreference: z.enum(["none", "soft_follow_up", "follow_up"]),
  quietHoursStart: z.string().optional(),
  quietHoursEnd: z.string().optional(),
  testRecipient: z.string().email().optional()
});

export const planPatchSchema = z.object({
  title: z.string().optional(),
  goalStatement: z.string().optional(),
  identityAnchor: z.string().optional(),
  contextSnapshot: z.string().optional(),
  blockers: z.array(z.string().min(1)).optional(),
  ifThenStatements: z.array(ifThenSchema).optional(),
  degradedModePlans: z.array(degradedModeSchema).optional(),
  combAssessment: combAssessmentSchema.nullable().optional(),
  frictionAudit: z.array(frictionAuditSchema).optional(),
  stressTests: z.array(stressTestSchema).optional(),
  promptDesign: promptDesignSchema.nullable().optional(),
  revisionNotes: z.array(z.string().min(1)).optional(),
  status: z
    .enum([
      "draft_onboarding",
      "research_pending",
      "plan_building",
      "planned",
      "archived"
    ])
    .optional(),
  readyForResearch: z.boolean().optional(),
  readyForPlan: z.boolean().optional(),
  planSpecificityHint: z.string().optional()
});
