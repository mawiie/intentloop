export type GoalStatus =
  | "draft_onboarding"
  | "research_pending"
  | "plan_building"
  | "planned"
  | "archived";

export type ConversationMode =
  | "onboarding"
  | "planning"
  | "revision"
  | "freeform";

export type ConversationRole = "system" | "user" | "assistant";

export type PromptChannel = "in_app" | "email";

export type EscalationPreference = "none" | "soft_follow_up" | "follow_up";

export interface UserPreferences {
  quietHoursStart?: string;
  quietHoursEnd?: string;
  lowCapacityLabel?: string;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string | null;
  locale: string;
  timezone: string;
  preferences: UserPreferences;
  createdAt: string;
}

export interface Goal {
  id: string;
  userId: string;
  title: string;
  goalText: string;
  identityAnchor: string;
  contextSummary: string;
  blockers: string[];
  status: GoalStatus;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface IfThenStatement {
  id: string;
  cue: string;
  response: string;
  firstAction: string;
  environmentSetup: string;
}

export interface DegradedModePlan {
  id: string;
  title: string;
  trigger: string;
  minimumAction: string;
}

export interface CombAssessment {
  capability: string;
  opportunity: string;
  motivation: string;
  contingencyPlan: string;
}

export interface FrictionAuditItem {
  id: string;
  obstacle: string;
  mitigation: string;
}

export interface StressTestResult {
  id: string;
  scenario: string;
  response: string;
}

export interface PromptDesign {
  timingRules: string[];
  contentTemplate: string;
  channels: PromptChannel[];
  escalationPreference: EscalationPreference;
  quietHoursStart?: string;
  quietHoursEnd?: string;
  testRecipient?: string;
}

export interface ImplementationPlan {
  id: string;
  goalId: string;
  version: number;
  goalStatement: string;
  identityAnchor: string;
  contextSnapshot: string;
  blockers: string[];
  ifThenStatements: IfThenStatement[];
  degradedModePlans: DegradedModePlan[];
  combAssessment: CombAssessment | null;
  frictionAudit: FrictionAuditItem[];
  stressTests: StressTestResult[];
  promptDesign: PromptDesign | null;
  revisionNotes: string[];
  specificityScore: number;
  updatedAt: string;
}

export interface PlanVersion {
  id: string;
  planId: string;
  version: number;
  snapshot: ImplementationPlan;
  summary: string;
  createdAt: string;
}

export interface ConversationSession {
  id: string;
  userId: string;
  goalId: string;
  mode: ConversationMode;
  summary: string;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationMessage {
  id: string;
  sessionId: string;
  role: ConversationRole;
  content: string;
  planPatch: PlanPatch | null;
  createdAt: string;
}

export interface ResearchSource {
  title: string;
  url: string;
  note: string;
}

export interface ResearchContext {
  id: string;
  goalId: string;
  summary: string;
  sources: ResearchSource[];
  followUpQuestions: string[];
  createdAt: string;
}

export interface SafetyResource {
  label: string;
  phone?: string;
  url?: string;
}

export interface SafetyEvent {
  id: string;
  userId: string;
  goalId: string | null;
  eventType: "crisis" | "medical" | "rate_limit";
  severity: "medium" | "high";
  inputSnippet: string;
  resources: SafetyResource[];
  createdAt: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  goalId: string | null;
  action: string;
  payload: Record<string, unknown>;
  createdAt: string;
}

export interface AccountRequest {
  id: string;
  userId: string;
  type: "export" | "delete";
  status: "pending" | "fulfilled";
  createdAt: string;
}

export interface GoalRecord {
  goal: Goal;
  plan: ImplementationPlan | null;
  research: ResearchContext | null;
  activeConversation: ConversationSession | null;
}

export interface PlanPatch {
  title?: string;
  goalStatement?: string;
  identityAnchor?: string;
  contextSnapshot?: string;
  blockers?: string[];
  ifThenStatements?: IfThenStatement[];
  degradedModePlans?: DegradedModePlan[];
  combAssessment?: CombAssessment | null;
  frictionAudit?: FrictionAuditItem[];
  stressTests?: StressTestResult[];
  promptDesign?: PromptDesign | null;
  revisionNotes?: string[];
  status?: GoalStatus;
  readyForResearch?: boolean;
  readyForPlan?: boolean;
  planSpecificityHint?: string;
}

export interface AIConversationContext {
  profile: UserProfile;
  goal: Goal;
  plan: ImplementationPlan | null;
  research: ResearchContext | null;
  session: ConversationSession;
}

export interface AIConversationTurn {
  content: string;
  planPatch?: PlanPatch;
  summary?: string;
}

export interface AIResearchResult {
  summary: string;
  sources: ResearchSource[];
  followUpQuestions: string[];
}

export interface ModerationResult {
  state: "ok" | "crisis" | "medical";
  message?: string;
  resources?: SafetyResource[];
}

export interface PromptTestPayload {
  to: string;
  subject: string;
  previewText: string;
}

export interface ExportBundle {
  profile: UserProfile;
  goals: Goal[];
  plans: ImplementationPlan[];
  planVersions: PlanVersion[];
  conversations: Array<{
    session: ConversationSession;
    messages: ConversationMessage[];
  }>;
  safetyEvents: SafetyEvent[];
}
