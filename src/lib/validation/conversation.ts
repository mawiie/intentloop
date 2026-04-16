import { z } from "zod";

export const sendConversationSchema = z.object({
  mode: z.enum(["onboarding", "planning", "revision", "freeform"]),
  message: z.string().min(1).max(4000),
  sessionId: z.string().optional()
});

export const createGoalSchema = z.object({
  title: z.string().min(3).max(120)
});

export const updateGoalSchema = z.object({
  title: z.string().min(3).max(120)
});

export const updatePlanSchema = z.object({
  goalStatement: z.string().min(1),
  identityAnchor: z.string().min(1),
  contextSnapshot: z.string().min(1),
  blockers: z.array(z.string().min(1)).default([]),
  revisionNotes: z.array(z.string().min(1)).default([])
});

export const promptTestSchema = z.object({
  to: z.string().email(),
  subject: z.string().min(3).max(120),
  previewText: z.string().min(1).max(300)
});
