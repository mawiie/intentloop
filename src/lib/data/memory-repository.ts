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
import { uniqueId } from "@/lib/utils";

type MemoryStore = {
  goals: Goal[];
  sessions: ConversationSession[];
  messages: ConversationMessage[];
  plans: ImplementationPlan[];
  planVersions: PlanVersion[];
  research: ResearchContext[];
  safetyEvents: SafetyEvent[];
  auditLogs: AuditLog[];
  accountRequests: AccountRequest[];
};

function getStore(): MemoryStore {
  const globalScope = globalThis as typeof globalThis & {
    __intentloopMemoryStore?: MemoryStore;
  };

  if (!globalScope.__intentloopMemoryStore) {
    globalScope.__intentloopMemoryStore = {
      goals: [],
      sessions: [],
      messages: [],
      plans: [],
      planVersions: [],
      research: [],
      safetyEvents: [],
      auditLogs: [],
      accountRequests: []
    };
  }

  return globalScope.__intentloopMemoryStore;
}

export class MemoryRepository implements AppRepository {
  async listGoals(userId: string): Promise<GoalRecord[]> {
    const store = getStore();

    return store.goals
      .filter((goal) => goal.userId === userId)
      .map((goal) => ({
        goal,
        plan: store.plans.find((plan) => plan.goalId === goal.id) ?? null,
        research: store.research.find((research) => research.goalId === goal.id) ?? null,
        activeConversation:
          [...store.sessions]
            .filter((session) => session.goalId === goal.id)
            .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0] ?? null
      }))
      .sort((a, b) => b.goal.updatedAt.localeCompare(a.goal.updatedAt));
  }

  async getGoal(userId: string, goalId: string): Promise<GoalRecord | null> {
    const goals = await this.listGoals(userId);
    return goals.find((record) => record.goal.id === goalId) ?? null;
  }

  async createGoal(user: UserProfile, title: string): Promise<Goal> {
    const store = getStore();
    const now = new Date().toISOString();
    const goal: Goal = {
      id: uniqueId("goal"),
      userId: user.id,
      title,
      goalText: "",
      identityAnchor: "",
      contextSummary: "",
      blockers: [],
      status: "draft_onboarding",
      active: true,
      createdAt: now,
      updatedAt: now
    };

    store.goals.push(goal);
    return goal;
  }

  async updateGoal(goal: Goal) {
    const store = getStore();
    const index = store.goals.findIndex((current) => current.id === goal.id);
    if (index >= 0) {
      store.goals[index] = goal;
    } else {
      store.goals.push(goal);
    }

    return goal;
  }

  async getOrCreateSession(userId: string, goalId: string, mode: ConversationMode) {
    const store = getStore();
    const existing = [...store.sessions]
      .filter(
        (session) =>
          session.userId === userId && session.goalId === goalId && session.mode === mode
      )
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];

    if (existing) {
      return existing;
    }

    const now = new Date().toISOString();
    const session: ConversationSession = {
      id: uniqueId("session"),
      userId,
      goalId,
      mode,
      summary: "",
      createdAt: now,
      updatedAt: now
    };

    store.sessions.push(session);
    return session;
  }

  async listMessages(sessionId: string) {
    const store = getStore();
    return store.messages
      .filter((message) => message.sessionId === sessionId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  async updateSession(session: ConversationSession) {
    const store = getStore();
    const index = store.sessions.findIndex((candidate) => candidate.id === session.id);
    if (index >= 0) {
      store.sessions[index] = session;
    } else {
      store.sessions.push(session);
    }

    return session;
  }

  async appendMessages(messages: ConversationMessage[]) {
    const store = getStore();
    store.messages.push(...messages);

    for (const message of messages) {
      const session = store.sessions.find((candidate) => candidate.id === message.sessionId);
      if (session) {
        session.updatedAt = message.createdAt;
      }
    }
  }

  async savePlan(plan: ImplementationPlan) {
    const store = getStore();
    const index = store.plans.findIndex((candidate) => candidate.goalId === plan.goalId);
    if (index >= 0) {
      store.plans[index] = plan;
    } else {
      store.plans.push(plan);
    }

    return plan;
  }

  async listPlanVersions(planId: string) {
    const store = getStore();
    return store.planVersions
      .filter((version) => version.planId === planId)
      .sort((a, b) => b.version - a.version);
  }

  async createPlanVersion(version: PlanVersion) {
    getStore().planVersions.push(version);
  }

  async saveResearch(research: ResearchContext) {
    const store = getStore();
    const index = store.research.findIndex((candidate) => candidate.goalId === research.goalId);
    if (index >= 0) {
      store.research[index] = research;
    } else {
      store.research.push(research);
    }

    return research;
  }

  async saveSafetyEvent(event: SafetyEvent) {
    getStore().safetyEvents.push(event);
  }

  async saveAuditLog(log: AuditLog) {
    getStore().auditLogs.push(log);
  }

  async createAccountRequest(request: AccountRequest) {
    getStore().accountRequests.push(request);
    return request;
  }

  async exportBundle(userId: string): Promise<ExportBundle> {
    const store = getStore();
    const profile: UserProfile = {
      id: userId,
      email: "demo@intentloop.local",
      name: "IntentLoop Demo",
      locale: "en-US",
      timezone: "America/New_York",
      preferences: {},
      createdAt: new Date().toISOString()
    };

    const goals = store.goals.filter((goal) => goal.userId === userId);
    const planIds = store.plans
      .filter((plan) => goals.some((goal) => goal.id === plan.goalId))
      .map((plan) => plan.id);
    const sessions = store.sessions.filter((session) => session.userId === userId);

    return {
      profile,
      goals,
      plans: store.plans.filter((plan) => goals.some((goal) => goal.id === plan.goalId)),
      planVersions: store.planVersions.filter((version) => planIds.includes(version.planId)),
      conversations: sessions.map((session) => ({
        session,
        messages: store.messages.filter((message) => message.sessionId === session.id)
      })),
      safetyEvents: store.safetyEvents.filter((event) => event.userId === userId)
    };
  }
}
