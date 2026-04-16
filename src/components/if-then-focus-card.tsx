import Link from "next/link";
import type { IfThenStatement, ImplementationPlan } from "@/lib/types/domain";

type IfThenFocusCardProps = {
  goalId: string;
  plan: ImplementationPlan | null;
};

export function IfThenFocusCard({ goalId, plan }: IfThenFocusCardProps) {
  const statement = plan?.ifThenStatements[0];
  const hasCreatedIfThen = Boolean(statement && !isPlaceholderIfThen(statement));

  return (
    <section className="if-then-focus" aria-label="Primary if-then implementation plan">
      <div>
        <span className="eyebrow">Main takeaway</span>
        <h2>{hasCreatedIfThen ? "Your if-then plan" : "If-then not created yet"}</h2>
      </div>

      {hasCreatedIfThen && statement ? (
        <div className="if-then-focus-grid">
          <div className="if-then-focus-cell">
            <span>If</span>
            <strong>{statement.cue}</strong>
          </div>
          <div className="if-then-focus-cell then">
            <span>Then</span>
            <strong>{statement.response}</strong>
          </div>
          <div className="if-then-focus-detail">
            <span className="subtle">First action</span>
            <p>{statement.firstAction}</p>
          </div>
          <div className="if-then-focus-detail">
            <span className="subtle">Setup</span>
            <p>{statement.environmentSetup}</p>
          </div>
        </div>
      ) : (
        <div className="if-then-empty">
          <strong>Your if-then plan is still in the oven.</strong>
          <p className="muted">
            Once chat has helped shape a cue and response you can actually use, you will be able to
            save it here as your plan.
          </p>
        </div>
      )}

      <div className="inline-actions">
        <Link className="button button-primary" href={`/workspace/goals/${goalId}?tab=chat`}>
          {hasCreatedIfThen ? "Refine in Chat" : "Create if-then in Chat"}
        </Link>
        <Link className="button button-secondary" href={`/workspace/goals/${goalId}?tab=plan`}>
          Open full plan
        </Link>
        {plan ? (
          <div className="kpi compact" aria-label="Plan specificity score">
            <span className="subtle">Specificity</span>
            <strong>{plan.specificityScore}</strong>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function isPlaceholderIfThen(statement: IfThenStatement) {
  const combined = [
    statement.cue,
    statement.response,
    statement.firstAction,
    statement.environmentSetup
  ].join(" ");

  return [
    /help me create/i,
    /implementation[s]? plan/i,
    /smallest visible action/i,
    /put the needed materials where the cue will happen/i,
    /target situation starting/i,
    /smallest visible step toward/i
  ].some((pattern) => pattern.test(combined));
}
