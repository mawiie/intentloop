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

export interface AppRepository {
  listGoals(userId: string): Promise<GoalRecord[]>;
  getGoal(userId: string, goalId: string): Promise<GoalRecord | null>;
  createGoal(user: UserProfile, title: string): Promise<Goal>;
  updateGoal(goal: Goal): Promise<Goal>;
  getOrCreateSession(
    userId: string,
    goalId: string,
    mode: ConversationMode
  ): Promise<ConversationSession>;
  updateSession(session: ConversationSession): Promise<ConversationSession>;
  listMessages(sessionId: string): Promise<ConversationMessage[]>;
  appendMessages(messages: ConversationMessage[]): Promise<void>;
  savePlan(plan: ImplementationPlan): Promise<ImplementationPlan>;
  listPlanVersions(planId: string): Promise<PlanVersion[]>;
  createPlanVersion(version: PlanVersion): Promise<void>;
  saveResearch(research: ResearchContext): Promise<ResearchContext>;
  saveSafetyEvent(event: SafetyEvent): Promise<void>;
  saveAuditLog(log: AuditLog): Promise<void>;
  createAccountRequest(request: AccountRequest): Promise<AccountRequest>;
  exportBundle(userId: string): Promise<ExportBundle>;
}
