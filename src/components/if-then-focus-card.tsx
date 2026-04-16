"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { IfThenStatement, ImplementationPlan } from "@/lib/types/domain";

type IfThenFocusCardProps = {
  goalId: string;
  plan: ImplementationPlan | null;
};

const autoRotateMs = 10000;

export function IfThenFocusCard({ goalId, plan }: IfThenFocusCardProps) {
  const statements = useMemo(
    () => (plan?.ifThenStatements ?? []).filter((statement) => !isPlaceholderIfThen(statement)),
    [plan]
  );
  const hasCreatedIfThen = statements.length > 0;
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (activeIndex > statements.length - 1) {
      setActiveIndex(0);
    }
  }, [activeIndex, statements.length]);

  useEffect(() => {
    if (statements.length < 2) {
      return;
    }

    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % statements.length);
    }, autoRotateMs);

    return () => window.clearInterval(timer);
  }, [statements.length]);

  const statement = statements[activeIndex];
  const canRotate = statements.length > 1;

  function goToPrevious() {
    setActiveIndex((current) => (current - 1 + statements.length) % statements.length);
  }

  function goToNext() {
    setActiveIndex((current) => (current + 1) % statements.length);
  }

  return (
    <section className="if-then-focus" aria-label="Primary if-then implementation plan">
      <div className="if-then-focus-header">
        <div>
          <span className="eyebrow">Main takeaway</span>
          <h2>{hasCreatedIfThen ? "Your if-then plan" : "If-then not created yet"}</h2>
        </div>
        {canRotate ? (
          <div className="if-then-carousel-controls" aria-label="If-then carousel controls">
            <button
              aria-label="Show previous if-then"
              className="if-then-carousel-button"
              onClick={goToPrevious}
              type="button"
            >
              ‹
            </button>
            <div className="if-then-carousel-status">
              {statements.map((item, index) => (
                <button
                  key={item.id}
                  aria-label={`Show if-then ${index + 1}`}
                  aria-pressed={index === activeIndex}
                  className={`if-then-carousel-dot ${index === activeIndex ? "active" : ""}`}
                  onClick={() => setActiveIndex(index)}
                  type="button"
                />
              ))}
            </div>
            <button
              aria-label="Show next if-then"
              className="if-then-carousel-button"
              onClick={goToNext}
              type="button"
            >
              ›
            </button>
          </div>
        ) : null}
      </div>

      {hasCreatedIfThen && statement ? (
        <div key={statement.id} className="if-then-focus-grid appear">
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
