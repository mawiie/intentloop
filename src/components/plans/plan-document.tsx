"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { ImplementationPlan } from "@/lib/types/domain";
import { Button } from "@/components/shared/button";
import { Input, Textarea } from "@/components/shared/field";

type PlanDocumentProps = {
  goalId: string;
  plan: ImplementationPlan | null;
};

function toLines(items: string[]) {
  return items.join("\n");
}

function parsePairLines(value: string, slots: string[]) {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      const values = line.split("|").map((item) => item.trim());
      return Object.fromEntries(slots.map((slot, slotIndex) => [slot, values[slotIndex] ?? ""]));
    })
    .map((item, index) => ({
      id: `item_${Date.now()}_${index}`,
      ...item
    }));
}

export function PlanDocument({ goalId, plan }: PlanDocumentProps) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [draft, setDraft] = useState(() => ({
    goalStatement: plan?.goalStatement ?? "",
    identityAnchor: plan?.identityAnchor ?? "",
    contextSnapshot: plan?.contextSnapshot ?? "",
    blockers: toLines(plan?.blockers ?? []),
    ifThenStatements: (plan?.ifThenStatements ?? [])
      .map(
        (item) =>
          `${item.cue} | ${item.response} | ${item.firstAction} | ${item.environmentSetup}`
      )
      .join("\n"),
    degradedModePlans: (plan?.degradedModePlans ?? [])
      .map((item) => `${item.title} | ${item.trigger} | ${item.minimumAction}`)
      .join("\n"),
    frictionAudit: (plan?.frictionAudit ?? [])
      .map((item) => `${item.obstacle} | ${item.mitigation}`)
      .join("\n"),
    stressTests: (plan?.stressTests ?? [])
      .map((item) => `${item.scenario} | ${item.response}`)
      .join("\n"),
    revisionNotes: toLines(plan?.revisionNotes ?? []),
    promptTiming: toLines(plan?.promptDesign?.timingRules ?? []),
    promptContent: plan?.promptDesign?.contentTemplate ?? "",
    promptRecipient: plan?.promptDesign?.testRecipient ?? ""
  }));

  const specificityTone = useMemo(() => {
    if (!plan) {
      return "No plan yet.";
    }
    if (plan.specificityScore >= 75) {
      return "Your plan is concrete enough to test in real life.";
    }
    if (plan.specificityScore >= 45) {
      return "The plan has shape. Tighten the cue and first action next.";
    }
    return "Still early. Aim for one observable cue and one visible first step.";
  }, [plan]);

  function save() {
    startTransition(async () => {
      try {
        setError(null);
        const response = await fetch(`/api/goals/${goalId}/plan`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            goalStatement: draft.goalStatement,
            identityAnchor: draft.identityAnchor,
            contextSnapshot: draft.contextSnapshot,
            blockers: draft.blockers.split("\n").map((item) => item.trim()).filter(Boolean),
            ifThenStatements: parsePairLines(draft.ifThenStatements, [
              "cue",
              "response",
              "firstAction",
              "environmentSetup"
            ]),
            degradedModePlans: parsePairLines(draft.degradedModePlans, [
              "title",
              "trigger",
              "minimumAction"
            ]),
            frictionAudit: parsePairLines(draft.frictionAudit, [
              "obstacle",
              "mitigation"
            ]),
            stressTests: parsePairLines(draft.stressTests, ["scenario", "response"]),
            revisionNotes: draft.revisionNotes
              .split("\n")
              .map((item) => item.trim())
              .filter(Boolean),
            promptDesign: draft.promptContent
              ? {
                  timingRules: draft.promptTiming
                    .split("\n")
                    .map((item) => item.trim())
                    .filter(Boolean),
                  contentTemplate: draft.promptContent,
                  channels: ["in_app", "email"],
                  escalationPreference: "soft_follow_up",
                  testRecipient: draft.promptRecipient || undefined
                }
              : null
          })
        });

        const payload = await response.json();
        if (!response.ok) {
          throw new Error(payload.error ?? "Unable to save plan.");
        }

        setEditing(false);
        router.refresh();
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Unable to save plan.");
      }
    });
  }

  if (!plan && !editing) {
    return (
      <div className="plan-card stack">
        <div>
          <h3 style={{ marginTop: 0 }}>Implementation plan</h3>
          <p className="muted">
            Ready to build your plan? Let’s start with what matters to you.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="stack">
      <div className="plan-card stack">
        <div className="section-header" style={{ marginBottom: 0 }}>
          <div>
            <h3 style={{ margin: 0 }}>Implementation plan</h3>
            <p className="muted" style={{ marginBottom: 0 }}>
              {specificityTone}
            </p>
          </div>
          <div className="inline-actions">
            <div className="kpi" aria-label="Plan specificity score">
              <span className="subtle">Specificity</span>
              <strong>{plan?.specificityScore ?? 0}</strong>
            </div>
            <Button variant={editing ? "secondary" : "primary"} onClick={() => setEditing((value) => !value)} type="button">
              {editing ? "Close editor" : "Edit plan"}
            </Button>
          </div>
        </div>

        {editing ? (
          <div className="stack">
            <div className="field">
              <label htmlFor="goal-statement">Goal statement</label>
              <Input
                id="goal-statement"
                value={draft.goalStatement}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, goalStatement: event.target.value }))
                }
              />
            </div>
            <div className="field">
              <label htmlFor="identity-anchor">Identity anchor</label>
              <Input
                id="identity-anchor"
                value={draft.identityAnchor}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, identityAnchor: event.target.value }))
                }
              />
            </div>
            <div className="field">
              <label htmlFor="context-snapshot">Context snapshot</label>
              <Textarea
                id="context-snapshot"
                value={draft.contextSnapshot}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, contextSnapshot: event.target.value }))
                }
              />
            </div>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="blockers">Blockers (one per line)</label>
                <Textarea
                  id="blockers"
                  value={draft.blockers}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, blockers: event.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="revision-notes">Revision notes (one per line)</label>
                <Textarea
                  id="revision-notes"
                  value={draft.revisionNotes}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      revisionNotes: event.target.value
                    }))
                  }
                />
              </div>
            </div>
            <div className="field">
              <label htmlFor="if-then">If-then lines</label>
              <Textarea
                id="if-then"
                placeholder="Cue | Response | First action | Setup"
                value={draft.ifThenStatements}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    ifThenStatements: event.target.value
                  }))
                }
              />
            </div>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="degraded-mode">Degraded mode lines</label>
                <Textarea
                  id="degraded-mode"
                  placeholder="Title | Trigger | Minimum action"
                  value={draft.degradedModePlans}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      degradedModePlans: event.target.value
                    }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="friction-audit">Friction audit lines</label>
                <Textarea
                  id="friction-audit"
                  placeholder="Obstacle | Mitigation"
                  value={draft.frictionAudit}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      frictionAudit: event.target.value
                    }))
                  }
                />
              </div>
            </div>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="stress-tests">Stress test lines</label>
                <Textarea
                  id="stress-tests"
                  placeholder="Scenario | Response"
                  value={draft.stressTests}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      stressTests: event.target.value
                    }))
                  }
                />
              </div>
              <div className="stack">
                <div className="field">
                  <label htmlFor="prompt-timing">Prompt timing rules</label>
                  <Textarea
                    id="prompt-timing"
                    value={draft.promptTiming}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        promptTiming: event.target.value
                      }))
                    }
                  />
                </div>
                <div className="field">
                  <label htmlFor="prompt-content">Prompt content</label>
                  <Input
                    id="prompt-content"
                    value={draft.promptContent}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        promptContent: event.target.value
                      }))
                    }
                  />
                </div>
                <div className="field">
                  <label htmlFor="prompt-recipient">Prompt test email</label>
                  <Input
                    id="prompt-recipient"
                    placeholder="name@example.com"
                    value={draft.promptRecipient}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        promptRecipient: event.target.value
                      }))
                    }
                  />
                </div>
              </div>
            </div>

            {error ? <div className="notice">{error}</div> : null}

            <div className="inline-actions">
              <Button disabled={isPending} onClick={save} type="button">
                {isPending ? "Saving..." : "Save plan"}
              </Button>
            </div>
          </div>
        ) : (
          <div className="stack">
            <div className="identity-anchor">
              {plan?.identityAnchor || "Identity anchor will stay visible here."}
            </div>

            <details className="plan-section" open>
              <summary className="plan-summary" aria-label="Goal section expanded">
                <span>
                  <h4>Goal</h4>
                  <span className="summary-text">
                    {plan?.goalStatement ? "Statement saved" : "Still in progress"}
                  </span>
                </span>
                <span className="chevron">›</span>
              </summary>
              <div className="plan-section-body">
                <div className="plan-item">{plan?.goalStatement || "Still in progress."}</div>
                <div className="plan-item">
                  {plan?.contextSnapshot || "Context will appear as onboarding gets specific."}
                </div>
              </div>
            </details>

            <details className="plan-section">
              <summary className="plan-summary" aria-label="If-then statements section">
                <span>
                  <h4>If-then statements</h4>
                  <span className="summary-text">
                    {(plan?.ifThenStatements ?? []).length} saved
                  </span>
                </span>
                <span className="chevron">›</span>
              </summary>
              <div className="plan-section-body">
                <ul className="plan-list">
                  {(plan?.ifThenStatements ?? []).length ? (
                    plan?.ifThenStatements.map((item) => (
                      <li key={item.id} className="if-then-card">
                        <strong>If</strong> {item.cue}
                        <br />
                        <strong>Then</strong> {item.response}
                        <br />
                        <span className="subtle">First action: {item.firstAction}</span>
                        <br />
                        <span className="subtle">Setup: {item.environmentSetup}</span>
                      </li>
                    ))
                  ) : (
                    <li className="plan-item">No if-then statements yet.</li>
                  )}
                </ul>
              </div>
            </details>

            <details className="plan-section">
              <summary className="plan-summary" aria-label="Degraded mode section">
                <span>
                  <h4>Degraded mode</h4>
                  <span className="summary-text">
                    {(plan?.degradedModePlans ?? []).length} fallback saved
                  </span>
                </span>
                <span className="chevron">›</span>
              </summary>
              <div className="plan-section-body">
                <ul className="plan-list">
                  {(plan?.degradedModePlans ?? []).length ? (
                    plan?.degradedModePlans.map((item) => (
                      <li key={item.id} className="plan-item">
                        <strong>{item.title}</strong>
                        <br />
                        {item.trigger}
                        <br />
                        <span className="subtle">{item.minimumAction}</span>
                      </li>
                    ))
                  ) : (
                    <li className="plan-item">No degraded-mode fallback yet.</li>
                  )}
                </ul>
              </div>
            </details>

            <details className="plan-section">
              <summary className="plan-summary" aria-label="COM-B and friction section">
                <span>
                  <h4>COM-B and friction</h4>
                  <span className="summary-text">
                    {(plan?.frictionAudit ?? []).length} friction notes
                  </span>
                </span>
                <span className="chevron">›</span>
              </summary>
              <div className="plan-section-body">
                {plan?.combAssessment ? (
                  <div className="plan-item">
                    <strong>Capability:</strong> {plan.combAssessment.capability}
                    <br />
                    <strong>Opportunity:</strong> {plan.combAssessment.opportunity}
                    <br />
                    <strong>Motivation:</strong> {plan.combAssessment.motivation}
                    <br />
                    <span className="subtle">
                      {plan.combAssessment.contingencyPlan}
                    </span>
                  </div>
                ) : (
                  <div className="plan-item">COM-B audit not complete yet.</div>
                )}
                <ul className="plan-list">
                  {(plan?.frictionAudit ?? []).map((item) => (
                    <li key={item.id} className="plan-item">
                      <strong>{item.obstacle}</strong>
                      <br />
                      <span className="subtle">{item.mitigation}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </details>

            <details className="plan-section">
              <summary className="plan-summary" aria-label="Stress tests and prompts section">
                <span>
                  <h4>Stress tests and prompts</h4>
                  <span className="summary-text">
                    {(plan?.stressTests ?? []).length} scenarios
                  </span>
                </span>
                <span className="chevron">›</span>
              </summary>
              <div className="plan-section-body">
                <ul className="plan-list">
                  {(plan?.stressTests ?? []).length ? (
                    plan?.stressTests.map((item) => (
                      <li key={item.id} className="plan-item">
                        <strong>{item.scenario}</strong>
                        <br />
                        <span className="subtle">{item.response}</span>
                      </li>
                    ))
                  ) : (
                    <li className="plan-item">No stress tests yet.</li>
                  )}
                </ul>
                <div className="plan-item">
                  {plan?.promptDesign ? (
                    <>
                      <strong>{plan.promptDesign.contentTemplate}</strong>
                      <br />
                      <span className="subtle">
                        {plan.promptDesign.timingRules.join(" • ")}
                      </span>
                    </>
                  ) : (
                    "Prompt design not set yet."
                  )}
                </div>
              </div>
            </details>
          </div>
        )}
      </div>
    </div>
  );
}
