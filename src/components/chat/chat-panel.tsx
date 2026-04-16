"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { buildPlanningStarterPrompt } from "@/lib/planning-starter";
import type {
  ConversationMessage,
  ConversationMode,
  GoalStatus,
  PlanPatch
} from "@/lib/types/domain";
import { Button } from "@/components/shared/button";
import { Textarea } from "@/components/shared/field";

type ChatPanelProps = {
  goalId: string;
  goalStatus: GoalStatus;
  identityAnchor?: string | null;
  followUpQuestions?: string[];
  initialMessages: ConversationMessage[];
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

function userTurnCount(messages: ConversationMessage[]) {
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

function proposalLabel(patch: PlanPatch) {
  if (patch.ifThenStatements?.length) {
    return patch.ifThenStatements.length > 1 ? "Update if-then plans" : "Update if-then plan";
  }

  if (patch.degradedModePlans?.length) {
    return "Add low-capacity fallback";
  }

  if (patch.frictionAudit?.length) {
    return "Add friction audit";
  }

  if (patch.stressTests?.length) {
    return "Add stress test";
  }

  if (patch.promptDesign) {
    return "Add prompt draft";
  }

  return "Update plan artifact";
}

function proposalPreview(patch: PlanPatch) {
  const ifThen = patch.ifThenStatements?.[0];
  if (ifThen) {
    return `If ${ifThen.cue}, then ${ifThen.response}`;
  }

  const degraded = patch.degradedModePlans?.[0];
  if (degraded) {
    return `${degraded.title}: ${degraded.minimumAction}`;
  }

  const friction = patch.frictionAudit?.[0];
  if (friction) {
    return `${friction.obstacle} -> ${friction.mitigation}`;
  }

  const stress = patch.stressTests?.[0];
  if (stress) {
    return `${stress.scenario} -> ${stress.response}`;
  }

  if (patch.promptDesign) {
    return patch.promptDesign.contentTemplate;
  }

  return patch.goalStatement ?? patch.contextSnapshot ?? "Apply this proposed update.";
}

function latestAssistantPatch(messages: ConversationMessage[]) {
  return [...messages]
    .reverse()
    .find((message) => message.role === "assistant" && message.planPatch)?.planPatch;
}

export function ChatPanel({
  goalId,
  goalStatus,
  identityAnchor,
  followUpQuestions,
  initialMessages
}: ChatPanelProps) {
  const router = useRouter();
  const [messages, setMessages] = useState(initialMessages);
  const [value, setValue] = useState("");
  const mode = modeForStatus(goalStatus);
  const [error, setError] = useState<string | null>(null);
  const [checkpointNotice, setCheckpointNotice] = useState<string | null>(null);
  const [checkpointDismissed, setCheckpointDismissed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [applyingProposalId, setApplyingProposalId] = useState<string | null>(null);
  const [appliedProposalIds, setAppliedProposalIds] = useState<string[]>([]);

  const helperCopy = useMemo(() => modeMeta[mode].helper, [mode]);
  const planningTurns = userTurnCount(messages);
  const latestPatch = latestAssistantPatch(messages);
  const shouldOfferBreak =
    mode === "planning" &&
    goalStatus !== "planned" &&
    planningTurns >= planningBreakTurnThreshold &&
    !checkpointDismissed;

  async function submit() {
    const message = value.trim();
    if (!message || isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setCheckpointNotice(null);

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

      setMessages((current) => [
        ...current,
        {
          id: `optimistic_user_${Date.now()}`,
          sessionId: payload.session.id,
          role: "user",
          content: message,
          planPatch: null,
          createdAt: new Date().toISOString()
        },
        {
          id: `optimistic_assistant_${Date.now()}`,
          sessionId: payload.session.id,
          role: "assistant",
          content: payload.assistantMessage,
          planPatch: payload.planPatch ?? null,
          createdAt: new Date().toISOString()
        }
      ]);

      setValue("");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to send message.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function applyProposal(message: ConversationMessage) {
    if (!message.planPatch || applyingProposalId) {
      return;
    }

    setApplyingProposalId(message.id);
    setError(null);
    setCheckpointNotice(null);

    try {
      const response = await fetch(`/api/goals/${goalId}/plan/apply-patch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patch: message.planPatch,
          sourceMessageId: message.id
        })
      });
      const payload = await readJsonSafely(response);

      if (!response.ok) {
        throw new Error(payload.error ?? "Unable to update the plan.");
      }

      setAppliedProposalIds((current) => [...current, message.id]);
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

        {shouldOfferBreak ? (
          <div className="pause-nudge">
            <span className="subtle">
              Pause point: {latestPatch ? "apply the latest proposal, or keep going." : "ask for a saveable plan update when ready."}
            </span>
            <div className="inline-actions">
              {latestPatch ? null : (
                <Button
                  disabled={isSubmitting}
                  onClick={() => setValue("Can you package the current if-then as a plan update I can confirm?")}
                  type="button"
                  variant="ghost"
                >
                  Ask for update
                </Button>
              )}
              <Button
                disabled={isSubmitting}
                onClick={() => setCheckpointDismissed(true)}
                type="button"
                variant="ghost"
              >
                Keep going
              </Button>
            </div>
          </div>
        ) : null}

        {checkpointNotice ? <div className="notice">{checkpointNotice}</div> : null}
      </div>

      <div className="chat-stream" aria-live="polite">
        {messages.length ? (
          messages.map((message) => {
            const hasProposal = message.role === "assistant" && message.planPatch;
            const isApplied = appliedProposalIds.includes(message.id);

            return (
              <div key={message.id} className="message-group">
                <div
                  className={`message ${message.role}`}
                  aria-label={message.role === "assistant" ? "IntentLoop message" : "Your message"}
                >
                  {message.content}
                </div>
                {hasProposal ? (
                  <div className="proposal-card">
                    <div>
                      <span className="eyebrow">Suggested plan update</span>
                      <h4>{proposalLabel(message.planPatch!)}</h4>
                      <p>{proposalPreview(message.planPatch!)}</p>
                    </div>
                    <div className="inline-actions">
                      <Button
                        disabled={isApplied || applyingProposalId === message.id}
                        onClick={() => applyProposal(message)}
                        type="button"
                        variant="secondary"
                      >
                        {isApplied
                          ? "Updated"
                          : applyingProposalId === message.id
                            ? "Updating..."
                            : "Update plan"}
                      </Button>
                      <span className="subtle">
                        Review first. Nothing changes until you confirm.
                      </span>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })
        ) : (
          <div className="message assistant">
            {mode === "planning"
              ? buildPlanningStarterPrompt(identityAnchor, followUpQuestions ?? [])
              : "Tell me a little about what you want to make easier to follow through on."}
          </div>
        )}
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
          />
        </div>

        {error ? <div className="notice">{error}</div> : null}

        <div className="inline-actions">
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
              ? "The assistant is drafting a plan update proposal."
              : "One detail is enough. Your work is saved as you go."}
          </span>
        </div>
      </div>
    </div>
  );
}
