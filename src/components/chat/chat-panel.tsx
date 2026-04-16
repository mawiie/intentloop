"use client";

import type { KeyboardEvent } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { renderChatMarkdown } from "@/lib/chat-markdown";
import { buildPlanningStarterPrompt } from "@/lib/planning-starter";
import {
  hasReviewablePlanUpdate,
  listReviewablePlanProposals,
  type ReviewablePlanProposal
} from "@/lib/reviewable-plan-patch";
import type { ConversationMessage, ConversationMode, GoalStatus } from "@/lib/types/domain";
import { Button } from "@/components/shared/button";
import { Textarea } from "@/components/shared/field";

type ChatPanelProps = {
  goalId: string;
  goalStatus: GoalStatus;
  identityAnchor?: string | null;
  followUpQuestions?: string[];
  initialMessages: ConversationMessage[];
};

type ChatMessage = ConversationMessage & {
  pending?: boolean;
};

const planningBreakTurnThreshold = 8;

const modeMeta: Record<ConversationMode, { label: string; helper: string }> = {
  onboarding: {
    label: "Onboarding",
    helper: "Clarify the goal, why it matters, and the real context around it."
  },
  planning: {
    label: "Plan draft",
    helper: "Turn the goal into an if-then implementation, fallback, and prompt draft."
  },
  revision: {
    label: "Revision",
    helper: "Use this when the current plan needs a calmer second pass."
  },
  freeform: {
    label: "Freeform",
    helper: "Reflect without pressure and convert useful signals back into the plan."
  }
};

function modeForStatus(status: GoalStatus): ConversationMode {
  if (status === "draft_onboarding") {
    return "onboarding";
  }

  if (status === "plan_building" || status === "research_pending") {
    return "planning";
  }

  return "revision";
}

function userTurnCount(messages: ChatMessage[]) {
  return messages.filter((message) => message.role === "user").length;
}

async function readJsonSafely(response: Response) {
  const text = await response.text();

  if (!text) {
    return {};
  }

  try {
    return JSON.parse(text) as Record<string, any>;
  } catch {
    return {
      error: text.slice(0, 240)
    };
  }
}

function latestAssistantPatch(messages: ChatMessage[]) {
  return [...messages]
    .reverse()
    .find(
      (message) =>
        message.role === "assistant" && hasReviewablePlanUpdate(message.planPatch)
    )?.planPatch;
}

export function ChatPanel({
  goalId,
  goalStatus,
  identityAnchor,
  followUpQuestions,
  initialMessages
}: ChatPanelProps) {
  const router = useRouter();
  const streamRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [value, setValue] = useState("");
  const mode = modeForStatus(goalStatus);
  const [error, setError] = useState<string | null>(null);
  const [checkpointNotice, setCheckpointNotice] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [applyingProposalId, setApplyingProposalId] = useState<string | null>(null);
  const [appliedProposalIds, setAppliedProposalIds] = useState<string[]>([]);

  const helperCopy = useMemo(() => modeMeta[mode].helper, [mode]);
  const planningTurns = userTurnCount(messages);
  const latestPatch = latestAssistantPatch(messages);
  const shouldOfferBreak =
    mode === "planning" &&
    goalStatus !== "planned" &&
    planningTurns >= planningBreakTurnThreshold;

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      bottomRef.current?.scrollIntoView({
        block: "end",
        behavior: "smooth"
      });
    });

    return () => cancelAnimationFrame(frame);
  }, [messages.length]);

  function handleComposerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey) {
      return;
    }

    event.preventDefault();

    if (!value.trim() || isSubmitting) {
      return;
    }

    void submit();
  }

  async function submit() {
    const message = value.trim();
    if (!message || isSubmitting) {
      return;
    }

    const previousMessages = messages;
    const optimisticUserId = `optimistic_user_${Date.now()}`;
    const pendingAssistantId = `pending_assistant_${Date.now()}`;

    setIsSubmitting(true);
    setError(null);
    setCheckpointNotice(null);
    setMessages((current) => [
      ...current,
      {
        id: optimisticUserId,
        sessionId: current.at(-1)?.sessionId ?? `pending_${goalId}`,
        role: "user",
        content: message,
        planPatch: null,
        createdAt: new Date().toISOString()
      },
      {
        id: pendingAssistantId,
        sessionId: current.at(-1)?.sessionId ?? `pending_${goalId}`,
        role: "assistant",
        content: "",
        planPatch: null,
        createdAt: new Date().toISOString(),
        pending: true
      }
    ]);
    setValue("");

    try {
      const response = await fetch(`/api/goals/${goalId}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          message
        })
      });

      const payload = await readJsonSafely(response);
      if (!response.ok) {
        throw new Error(payload.error ?? "Something went wrong.");
      }

      setMessages(Array.isArray(payload.messages) ? (payload.messages as ChatMessage[]) : previousMessages);
      router.refresh();
    } catch (caught) {
      setMessages(previousMessages);
      setValue(message);
      setError(caught instanceof Error ? caught.message : "Unable to send message.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function applyProposal(proposal: ReviewablePlanProposal) {
    if (applyingProposalId) {
      return;
    }

    setApplyingProposalId(proposal.id);
    setError(null);
    setCheckpointNotice(null);

    try {
      const response = await fetch(`/api/goals/${goalId}/plan/apply-patch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patch: proposal.patch,
          sourceMessageId: proposal.id
        })
      });
      const payload = await readJsonSafely(response);

      if (!response.ok) {
        throw new Error(payload.error ?? "Unable to update the plan.");
      }

      setAppliedProposalIds((current) => [...current, proposal.id]);
      setCheckpointNotice("Plan artifact updated.");
      router.push(`/workspace/goals/${goalId}`);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to update the plan.");
    } finally {
      setApplyingProposalId(null);
    }
  }

  return (
    <div className="chat-frame">
      <div className="stack">
        <div className="section-header" style={{ marginBottom: 0 }}>
          <div>
            <h3 style={{ margin: 0 }}>Guided conversation</h3>
            <p className="muted" style={{ marginBottom: 0 }}>
              {helperCopy}
            </p>
          </div>
        </div>
      </div>

      <div ref={streamRef} className="chat-stream" aria-live="polite">
        {messages.length ? (
          messages.map((message) => {
            const proposals =
              message.role === "assistant"
                ? listReviewablePlanProposals(message.planPatch)
                : [];

            return (
              <div key={message.id} className="message-group">
                <div
                  className={`message ${message.role}${message.pending ? " pending" : ""}`}
                  aria-label={message.role === "assistant" ? "IntentLoop message" : "Your message"}
                >
                  {message.pending ? (
                    <div className="typing-dots" aria-label="IntentLoop is thinking">
                      <span />
                      <span />
                      <span />
                    </div>
                  ) : (
                    <div className="message-markdown">{renderChatMarkdown(message.content)}</div>
                  )}
                </div>
                {proposals.map((proposal) => {
                  const isApplied = appliedProposalIds.includes(proposal.id);

                  return (
                    <div key={proposal.id} className="proposal-card">
                      <div>
                        <span className="eyebrow">Suggested plan update</span>
                        <h4>{proposal.label}</h4>
                        <p>{proposal.preview}</p>
                      </div>
                      <div className="inline-actions">
                        <Button
                          disabled={isApplied || applyingProposalId === proposal.id}
                          onClick={() => applyProposal(proposal)}
                          type="button"
                          variant="secondary"
                        >
                          {isApplied
                            ? "Updated"
                            : applyingProposalId === proposal.id
                              ? "Updating..."
                              : "Update plan"}
                        </Button>
                        <span className="subtle">
                          Review first. Nothing changes until you confirm.
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })
        ) : (
          <div className="message assistant">
            <div className="message-markdown">
              {renderChatMarkdown(
                mode === "planning"
                  ? buildPlanningStarterPrompt(identityAnchor, followUpQuestions ?? [])
                  : "Tell me a little about what you want to make easier to follow through on."
              )}
            </div>
          </div>
        )}
        <div ref={bottomRef} aria-hidden="true" />
      </div>

      <div className="chat-composer">
        <div className="field">
          <label htmlFor="chat-input" className="subtle">
            Your message
          </label>
          <Textarea
            id="chat-input"
            placeholder="Type here..."
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={handleComposerKeyDown}
          />
        </div>

        {checkpointNotice ? <div className="notice">{checkpointNotice}</div> : null}
        {error ? <div className="notice">{error}</div> : null}

        <div className="inline-actions chat-composer-actions">
          <Button
            aria-label="Send message"
            disabled={!value.trim() || isSubmitting}
            onClick={submit}
            type="button"
          >
            {isSubmitting ? "Building..." : "Send"}
          </Button>
          <span className="subtle">
            {isSubmitting
              ? "IntentLoop is drafting a reply."
              : "Press Enter to send. Use Shift+Enter for a new line."}
          </span>
          {shouldOfferBreak ? (
            <div
              aria-label="You can take a break and come back later"
              className="break-save-trigger break-save-hint"
              role="note"
              tabIndex={0}
              title="Tired? You can take a break and come back later."
            >
              <span aria-hidden="true">||</span>
              <span className="break-save-tooltip">
                {latestPatch
                  ? "Tired? You can take a break here. Your latest suggested plan update will still be waiting when you come back."
                  : "Tired? You can pause here and come back later to keep building."}
              </span>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
