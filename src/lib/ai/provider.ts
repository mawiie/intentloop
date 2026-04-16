import type {
  AIConversationContext,
  AIConversationTurn,
  AIResearchResult,
  ConversationMessage,
  ConversationMode,
  Goal,
  ModerationResult
} from "@/lib/types/domain";

export interface AIProvider {
  runConversation(
    mode: ConversationMode,
    context: AIConversationContext,
    messages: ConversationMessage[]
  ): Promise<AIConversationTurn>;
  runResearch(goal: Goal, context: Pick<AIConversationContext, "profile">): Promise<AIResearchResult>;
  moderate(input: string, locale: string): Promise<ModerationResult>;
}
