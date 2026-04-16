import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  AccountRequest,
  AuditLog,
  ConversationMessage,
  ConversationMode,
  ConversationSession,
  ExportBundle,
  Goal,
  GoalRecord,
  ImplementationPlan,
  PlanVersion,
  ResearchContext,
  SafetyEvent,
  UserProfile
} from "@/lib/types/domain";
import type { AppRepository } from "@/lib/data/repository";

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );
}

function withOptionalUuidId(id: string) {
  return isUuid(id) ? { id } : {};
}

function toGoal(row: Record<string, any>): Goal {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    goalText: row.goal_text,
    identityAnchor: row.identity_anchor,
    contextSummary: row.context_summary,
    blockers: row.blockers ?? [],
    status: row.status,
    active: row.active,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function toSession(row: Record<string, any>): ConversationSession {
  return {
    id: row.id,
    userId: row.user_id,
    goalId: row.goal_id,
    mode: row.mode as ConversationMode,
    summary: row.summary ?? "",
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function toMessage(row: Record<string, any>): ConversationMessage {
  return {
    id: row.id,
    sessionId: row.session_id,
    role: row.role,
    content: row.content,
    planPatch: row.plan_patch,
    createdAt: row.created_at
  };
}

function toPlan(row: Record<string, any>): ImplementationPlan {
  return {
    id: row.id,
    goalId: row.goal_id,
    version: row.version,
    goalStatement: row.goal_statement,
    identityAnchor: row.identity_anchor,
    contextSnapshot: row.context_snapshot,
    blockers: row.blockers ?? [],
    ifThenStatements: row.if_then_statements ?? [],
    degradedModePlans: row.degraded_mode_plans ?? [],
    combAssessment: row.comb_assessment,
    frictionAudit: row.friction_audit ?? [],
    stressTests: row.stress_tests ?? [],
    promptDesign: row.prompt_design,
    revisionNotes: row.revision_notes ?? [],
    specificityScore: row.specificity_score ?? 0,
    updatedAt: row.updated_at
  };
}

function toPlanVersion(row: Record<string, any>): PlanVersion {
  return {
    id: row.id,
    planId: row.plan_id,
    version: row.version,
    snapshot: row.snapshot,
    summary: row.summary,
    createdAt: row.created_at
  };
}

function toResearch(row: Record<string, any>): ResearchContext {
  return {
    id: row.id,
    goalId: row.goal_id,
    summary: row.summary,
    sources: row.sources ?? [],
    followUpQuestions: row.follow_up_questions ?? [],
    createdAt: row.created_at
  };
}

export class SupabaseRepository implements AppRepository {
  constructor(private readonly client: SupabaseClient) {}

  async listGoals(userId: string): Promise<GoalRecord[]> {
    const { data: goals } = await this.client
      .from("goals")
      .select("*")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false });

    if (!goals) {
      return [];
    }

    const records = await Promise.all(
      goals.map(async (goalRow) => this.getGoal(userId, goalRow.id))
    );

    return records.filter(Boolean) as GoalRecord[];
  }

  async getGoal(userId: string, goalId: string): Promise<GoalRecord | null> {
    const [{ data: goalRow }, { data: planRow }, { data: researchRow }, { data: sessionRows }] =
      await Promise.all([
        this.client.from("goals").select("*").eq("user_id", userId).eq("id", goalId).single(),
        this.client.from("implementation_plans").select("*").eq("goal_id", goalId).maybeSingle(),
        this.client.from("research_contexts").select("*").eq("goal_id", goalId).maybeSingle(),
        this.client
          .from("conversation_sessions")
          .select("*")
          .eq("goal_id", goalId)
          .order("updated_at", { ascending: false })
          .limit(1)
      ]);

    if (!goalRow) {
      return null;
    }

    return {
      goal: toGoal(goalRow),
      plan: planRow ? toPlan(planRow) : null,
      research: researchRow ? toResearch(researchRow) : null,
      activeConversation: sessionRows?.[0] ? toSession(sessionRows[0]) : null
    };
  }

  async createGoal(user: UserProfile, title: string) {
    const { data } = await this.client
      .from("goals")
      .insert({
        user_id: user.id,
        title,
        goal_text: "",
        identity_anchor: "",
        context_summary: "",
        blockers: [],
        status: "draft_onboarding",
        active: true
      })
      .select("*")
      .single();

    if (!data) {
      throw new Error("Failed to create goal.");
    }

    return toGoal(data);
  }

  async updateGoal(goal: Goal) {
    const { data } = await this.client
      .from("goals")
      .update({
        title: goal.title,
        goal_text: goal.goalText,
        identity_anchor: goal.identityAnchor,
        context_summary: goal.contextSummary,
        blockers: goal.blockers,
        status: goal.status,
        active: goal.active,
        updated_at: goal.updatedAt
      })
      .eq("id", goal.id)
      .select("*")
      .single();

    if (!data) {
      throw new Error("Failed to update goal.");
    }

    return toGoal(data);
  }

  async getOrCreateSession(userId: string, goalId: string, mode: ConversationMode) {
    const { data: existing } = await this.client
      .from("conversation_sessions")
      .select("*")
      .eq("user_id", userId)
      .eq("goal_id", goalId)
      .eq("mode", mode)
      .order("updated_at", { ascending: false })
      .limit(1);

    if (existing?.[0]) {
      return toSession(existing[0]);
    }

    const { data } = await this.client
      .from("conversation_sessions")
      .insert({
        user_id: userId,
        goal_id: goalId,
        mode,
        summary: ""
      })
      .select("*")
      .single();

    if (!data) {
      throw new Error("Failed to create conversation session.");
    }

    return toSession(data);
  }

  async listMessages(sessionId: string) {
    const { data } = await this.client
      .from("conversation_messages")
      .select("*")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true });

    return (data ?? []).map(toMessage);
  }

  async updateSession(session: ConversationSession) {
    const { data } = await this.client
      .from("conversation_sessions")
      .update({
        summary: session.summary,
        updated_at: session.updatedAt
      })
      .eq("id", session.id)
      .select("*")
      .single();

    if (!data) {
      throw new Error("Failed to update session.");
    }

    return toSession(data);
  }

  async appendMessages(messages: ConversationMessage[]) {
    await this.client.from("conversation_messages").insert(
      messages.map((message) => ({
        ...withOptionalUuidId(message.id),
        session_id: message.sessionId,
        role: message.role,
        content: message.content,
        plan_patch: message.planPatch,
        created_at: message.createdAt
      }))
    );
  }

  async savePlan(plan: ImplementationPlan) {
    const payload = {
      ...withOptionalUuidId(plan.id),
      goal_id: plan.goalId,
      version: plan.version,
      goal_statement: plan.goalStatement,
      identity_anchor: plan.identityAnchor,
      context_snapshot: plan.contextSnapshot,
      blockers: plan.blockers,
      if_then_statements: plan.ifThenStatements,
      degraded_mode_plans: plan.degradedModePlans,
      comb_assessment: plan.combAssessment,
      friction_audit: plan.frictionAudit,
      stress_tests: plan.stressTests,
      prompt_design: plan.promptDesign,
      revision_notes: plan.revisionNotes,
      specificity_score: plan.specificityScore,
      updated_at: plan.updatedAt
    };

    const { data } = await this.client
      .from("implementation_plans")
      .upsert(payload, { onConflict: "goal_id" })
      .select("*")
      .single();

    if (!data) {
      throw new Error("Failed to save plan.");
    }

    return toPlan(data);
  }

  async listPlanVersions(planId: string) {
    const { data } = await this.client
      .from("plan_versions")
      .select("*")
      .eq("plan_id", planId)
      .order("version", { ascending: false });

    return (data ?? []).map(toPlanVersion);
  }

  async createPlanVersion(version: PlanVersion) {
    await this.client.from("plan_versions").insert({
      ...withOptionalUuidId(version.id),
      plan_id: version.planId,
      version: version.version,
      snapshot: version.snapshot,
      summary: version.summary,
      created_at: version.createdAt
    });
  }

  async saveResearch(research: ResearchContext) {
    const payload = {
      ...withOptionalUuidId(research.id),
      goal_id: research.goalId,
      summary: research.summary,
      sources: research.sources,
      follow_up_questions: research.followUpQuestions,
      created_at: research.createdAt
    };

    const { data } = await this.client
      .from("research_contexts")
      .upsert(payload, { onConflict: "goal_id" })
      .select("*")
      .single();

    if (!data) {
      throw new Error("Failed to save research context.");
    }

    return toResearch(data);
  }

  async saveSafetyEvent(event: SafetyEvent) {
    await this.client.from("safety_events").insert({
      ...withOptionalUuidId(event.id),
      user_id: event.userId,
      goal_id: event.goalId,
      event_type: event.eventType,
      severity: event.severity,
      input_snippet: event.inputSnippet,
      resources: event.resources,
      created_at: event.createdAt
    });
  }

  async saveAuditLog(log: AuditLog) {
    await this.client.from("audit_logs").insert({
      ...withOptionalUuidId(log.id),
      user_id: log.userId,
      goal_id: log.goalId,
      action: log.action,
      payload: log.payload,
      created_at: log.createdAt
    });
  }

  async createAccountRequest(request: AccountRequest) {
    const { data } = await this.client
      .from("account_requests")
      .insert({
        ...withOptionalUuidId(request.id),
        user_id: request.userId,
        type: request.type,
        status: request.status,
        created_at: request.createdAt
      })
      .select("*")
      .single();

    if (!data) {
      throw new Error("Failed to create account request.");
    }

    return {
      id: data.id,
      userId: data.user_id,
      type: data.type,
      status: data.status,
      createdAt: data.created_at
    };
  }

  async exportBundle(userId: string): Promise<ExportBundle> {
    const [{ data: goals }, { data: plans }, { data: versions }, { data: sessions }, { data: messages }, { data: events }] =
      await Promise.all([
        this.client.from("goals").select("*").eq("user_id", userId),
        this.client
          .from("implementation_plans")
          .select("*, goals!inner(user_id)")
          .eq("goals.user_id", userId),
        this.client
          .from("plan_versions")
          .select("*, implementation_plans!inner(goal_id, goals!inner(user_id))")
          .eq("implementation_plans.goals.user_id", userId),
        this.client.from("conversation_sessions").select("*").eq("user_id", userId),
        this.client
          .from("conversation_messages")
          .select("*, conversation_sessions!inner(user_id)")
          .eq("conversation_sessions.user_id", userId),
        this.client.from("safety_events").select("*").eq("user_id", userId)
      ]);

    const profile = {
      id: userId,
      email: "export@supabase.user",
      name: null,
      locale: "en-US",
      timezone: "America/New_York",
      preferences: {},
      createdAt: new Date().toISOString()
    };

    return {
      profile,
      goals: (goals ?? []).map(toGoal),
      plans: (plans ?? []).map((row: any) => toPlan(row)),
      planVersions: (versions ?? []).map((row: any) => toPlanVersion(row)),
      conversations: (sessions ?? []).map((session) => ({
        session: toSession(session),
        messages: (messages ?? [])
          .filter((message: any) => message.session_id === session.id)
          .map((message: any) => toMessage(message))
      })),
      safetyEvents: (events ?? []).map((event: any) => ({
        id: event.id,
        userId: event.user_id,
        goalId: event.goal_id,
        eventType: event.event_type,
        severity: event.severity,
        inputSnippet: event.input_snippet,
        resources: event.resources ?? [],
        createdAt: event.created_at
      }))
    };
  }
}
