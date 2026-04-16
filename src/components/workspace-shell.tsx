import type { ReactNode } from "react";
import Link from "next/link";
import { APP_NAME } from "@/lib/constants";
import { BrandIcon } from "@/components/brand-icon";
import type { GoalRecord, UserProfile } from "@/lib/types/domain";

type WorkspaceShellProps = {
  user: UserProfile;
  goals: GoalRecord[];
  activeGoalId?: string;
  children: ReactNode;
};

export function WorkspaceShell({
  user,
  goals,
  activeGoalId,
  children
}: WorkspaceShellProps) {
  return (
    <div className="workspace-layout workspace-shell">
      <header className="app-topbar">
        <div className="section-header" style={{ marginBottom: 0 }}>
          <div className="brand-lockup">
            <span className="brand-mark">
              <BrandIcon />
            </span>
            <div>
              <strong>{APP_NAME}</strong>
              <div className="subtle">{user.email}</div>
            </div>
          </div>
          <Link className="pill" href="/workspace">
            Home
          </Link>
        </div>

        {goals.length ? (
          <nav className="goal-switcher" aria-label="Goal switcher">
            <span className="goal-switcher-label">Goals</span>
            <div className="goal-switcher-list">
              {goals.map((record) => (
                <Link
                  key={record.goal.id}
                  aria-current={record.goal.id === activeGoalId ? "page" : undefined}
                  className={`goal-pill ${record.goal.id === activeGoalId ? "active" : ""}`}
                  href={`/workspace/goals/${record.goal.id}`}
                >
                  <span className="goal-pill-meta">
                    {record.goal.id === activeGoalId ? "Current" : "Goal"}
                  </span>
                  <span className="goal-pill-title">{record.goal.title}</span>
                </Link>
              ))}
            </div>
          </nav>
        ) : null}
      </header>

      <main className="workspace-panel">{children}</main>
    </div>
  );
}
