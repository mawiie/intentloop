import Link from "next/link";
import { requireUserProfile } from "@/lib/auth";
import { listGoalRecords } from "@/lib/services/goals";
import { MAX_ACTIVE_GOALS } from "@/lib/constants";
import { WorkspaceShell } from "@/components/workspace-shell";
import { CreateGoalForm } from "@/components/create-goal-form";
import { AccountActions } from "@/components/account-actions";
import { Card } from "@/components/shared/card";
import { StatusPill } from "@/components/shared/status-pill";

export default async function WorkspacePage() {
  const user = await requireUserProfile();
  const goals = await listGoalRecords(user.id);
  const mostRelevant = goals[0];
  const otherGoals = goals.slice(1);
  const primaryIfThen = mostRelevant?.plan?.ifThenStatements[0];
  const canCreateGoal = goals.length < MAX_ACTIVE_GOALS;

  return (
    <div className="page-shell">
      <WorkspaceShell user={user} goals={goals}>
        <div className="workspace-content workspace-home">
          {mostRelevant ? (
            <section className="home-resume-card">
              <div className="home-resume-copy">
                <div className="resume-kicker-row">
                  <span className="eyebrow">Current goal</span>
                  <StatusPill status={mostRelevant.goal.status} />
                </div>
                <div>
                  <h1 className="workspace-title">{mostRelevant.goal.title}</h1>
                  <p className="muted">
                    {mostRelevant.goal.goalText ||
                      "The goal shape is still being clarified through onboarding."}
                  </p>
                </div>

                <div className="resume-ifthen-panel">
                  <span className="subtle">Main takeaway</span>
                  {primaryIfThen ? (
                    <div className="mini-ifthen-grid">
                      <div>
                        <span>IF</span>
                        <strong>{primaryIfThen.cue}</strong>
                      </div>
                      <div>
                        <span>THEN</span>
                        <strong>{primaryIfThen.response}</strong>
                      </div>
                    </div>
                  ) : (
                    <p>No locked if-then yet. Open the goal to build the first concrete plan.</p>
                  )}
                </div>

                <div className="inline-actions">
                  <Link className="button button-primary" href={`/workspace/goals/${mostRelevant.goal.id}`}>
                    {primaryIfThen ? "Open if-then" : "Build if-then"}
                  </Link>
                  <Link
                    className="button button-secondary"
                    href={`/workspace/goals/${mostRelevant.goal.id}?tab=chat`}
                  >
                    Work with chat
                  </Link>
                </div>
              </div>
            </section>
          ) : (
            <section className="home-resume-card empty-home-card">
              <div className="home-resume-copy">
                <span className="eyebrow">Workspace</span>
                <div>
                  <h1 className="workspace-title">Start with one implementation intention.</h1>
                  <p className="muted">Keep the first goal narrow.</p>
                </div>
              </div>
            </section>
          )}

          {otherGoals.length ? (
            <section className="other-goals-strip" aria-label="Other active goals">
              <span className="subtle">Other goal</span>
              {otherGoals.map((record) => (
                <Link
                  key={record.goal.id}
                  className="other-goal-link"
                  href={`/workspace/goals/${record.goal.id}`}
                >
                  <span>{record.goal.title}</span>
                  <span>Open</span>
                </Link>
              ))}
            </section>
          ) : null}

          <div className="home-secondary-grid">
            {canCreateGoal ? (
              <CreateGoalForm
                compact
                title={mostRelevant ? "Start another goal" : "Create your first goal"}
                description={`IntentLoop v1 keeps focus by allowing ${MAX_ACTIVE_GOALS} active goals at a time.`}
              />
            ) : (
              <Card className="quiet-card">
                <span className="eyebrow">Goal limit</span>
                <h3>Two active goals are already open.</h3>
                <p className="muted">
                  Archive one in Settings before starting another. This keeps the workspace from
                  becoming a task list.
                </p>
              </Card>
            )}

            <Card className="quiet-card">
              <span className="eyebrow">What to expect</span>
              <h3>A concrete plan to achieve your goals.</h3>
              <p className="muted">
                Onboarding is about 10 to 15 minutes. Plan building is about 15 to 25, and you remain in the driver's seat, pausing and starting whenever you want.
              </p>
            </Card>
          </div>

          <details className="home-account-details">
            <summary>Account and privacy controls</summary>
            <AccountActions />
          </details>
        </div>
      </WorkspaceShell>
    </div>
  );
}
