"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Goal, ResearchContext } from "@/lib/types/domain";
import { Button } from "@/components/shared/button";

type ResearchState = "idle" | "preparing" | "queued" | "complete";

export function ResearchStatusCard({
  goal,
  research
}: {
  goal: Goal;
  research: ResearchContext | null;
}) {
  const router = useRouter();
  const [feedback, setFeedback] = useState<string | null>(null);
  const [researchState, setResearchState] = useState<ResearchState>(
    research ? "complete" : "idle"
  );

  useEffect(() => {
    if (researchState !== "queued") {
      return;
    }

    const intervalId = window.setInterval(() => {
      router.refresh();
    }, 3000);

    const timeoutId = window.setTimeout(() => {
      window.clearInterval(intervalId);
      setFeedback(
        "Research is still queued. If this stays here, Inngest is not processing jobs in this environment."
      );
    }, 45000);

    return () => {
      window.clearInterval(intervalId);
      window.clearTimeout(timeoutId);
    };
  }, [researchState, router]);

  async function readJsonSafely(response: Response) {
    const text = await response.text();

    if (!text) {
      return {};
    }

    try {
      return JSON.parse(text) as Record<string, string>;
    } catch {
      return {
        error: text.slice(0, 240)
      };
    }
  }

  async function triggerResearch() {
    setResearchState("preparing");
    setFeedback("Preparing research context. This should take a few seconds to a minute.");

    try {
      const response = await fetch(`/api/goals/${goal.id}/research`, {
        method: "POST"
      });
      const payload = await readJsonSafely(response);
      if (!response.ok) {
        setResearchState("idle");
        setFeedback(
          payload.error ??
            "We hit a snag preparing the planning session. Your data is safe. Try again?"
        );
        return;
      }

      if (payload.status === "queued") {
        setResearchState("queued");
        setFeedback("Research queued in the background. I’ll check for the finished context.");
      } else {
        setResearchState("complete");
        setFeedback("Research prepared. Chat now opens with an identity-first planning question.");
      }

      router.refresh();
    } catch {
      setResearchState("idle");
      setFeedback(
        "We hit a snag preparing the planning session. Your data is safe. Try again?"
      );
    }
  }

  const buttonLabel =
    researchState === "preparing"
      ? "Preparing..."
      : researchState === "queued"
        ? "Checking..."
        : "Prepare planning session";

  return (
    <div className="section-block stack">
      <div className="section-header" style={{ marginBottom: 0 }}>
        <div>
          <h3 style={{ margin: 0 }}>Background research</h3>
          <p className="muted" style={{ marginBottom: 0 }}>
            Internal only. It sharpens the next questions instead of turning the user into a researcher.
          </p>
        </div>
        {goal.status !== "plan_building" && goal.status !== "planned" ? (
          <Button
            disabled={researchState === "preparing" || researchState === "queued"}
            onClick={triggerResearch}
            type="button"
          >
            {buttonLabel}
          </Button>
        ) : null}
      </div>

      {feedback ? <div className="notice">{feedback}</div> : null}

      {research ? (
        <div className="stack">
          <div className="plan-item">{research.summary}</div>
          <ul className="plan-list">
            {research.followUpQuestions.map((question) => (
              <li key={question} className="plan-item">
                {question}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="plan-item">
          No research context stored yet. Trigger it after onboarding is concrete enough.
        </div>
      )}
    </div>
  );
}
