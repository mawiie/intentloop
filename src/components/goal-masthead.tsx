"use client";

import { useState } from "react";
import Link from "next/link";
import { buildIdentityJourneyLine } from "@/lib/planning-starter";
import type { GoalStatus } from "@/lib/types/domain";
import { GoalLifecycleBar } from "@/components/goal-lifecycle-bar";
import { StatusPill } from "@/components/shared/status-pill";

type GoalMastheadProps = {
  goalId: string;
  identityAnchor?: string | null;
  status: GoalStatus;
  title: string;
};

export function GoalMasthead({
  goalId,
  identityAnchor,
  status,
  title
}: GoalMastheadProps) {
  const [isOpen, setIsOpen] = useState(false);
  const progressId = `goal-progress-${goalId}`;
  const identityJourneyLine = buildIdentityJourneyLine(identityAnchor);

  return (
    <section
      className={`goal-masthead ${isOpen ? "is-open" : "is-collapsed"}`}
      aria-label="Current goal"
    >
      <div className="goal-masthead-summary">
        <div className="goal-masthead-copy">
          <div className="goal-masthead-titleline">
            <span className="eyebrow">Current goal</span>
            <h1 className="workspace-title">{title}</h1>
          </div>

          {identityJourneyLine ? (
            <div className="goal-identity-anchor" aria-label="Identity anchor">
              <span className="subtle">Who you are becoming</span>
              <strong>{identityJourneyLine}</strong>
            </div>
          ) : null}
        </div>

        <div className="goal-masthead-actions">
          <StatusPill status={status} />
          <button
            aria-controls={progressId}
            aria-expanded={isOpen}
            className="masthead-toggle"
            onClick={() => setIsOpen((current) => !current)}
            type="button"
          >
            <span>{isOpen ? "Hide progress" : "Show progress"}</span>
            <span className="masthead-toggle-arrow" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="goal-masthead-body" hidden={!isOpen} id={progressId}>
        <Link className="subtle" href={`/workspace/goals/${goalId}?tab=settings`}>
          Edit or delete this goal in Settings
        </Link>
        <GoalLifecycleBar status={status} />
      </div>
    </section>
  );
}
