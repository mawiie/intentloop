"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/shared/button";

type GoalDangerZoneProps = {
  goalId: string;
  title: string;
};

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

export function GoalDangerZone({ goalId, title }: GoalDangerZoneProps) {
  const router = useRouter();
  const [isConfirming, setIsConfirming] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function archiveGoal() {
    setIsArchiving(true);
    setFeedback(null);

    try {
      const response = await fetch(`/api/goals/${goalId}`, {
        method: "DELETE"
      });
      const payload = await readJsonSafely(response);

      if (!response.ok) {
        throw new Error(payload.error ?? "Unable to archive this goal.");
      }

      router.push("/workspace");
      router.refresh();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Unable to archive this goal.");
      setIsArchiving(false);
    }
  }

  return (
    <div className="section-block stack danger-zone">
      <div>
        <span className="eyebrow">Delete or remove</span>
        <h3 style={{ marginTop: 4 }}>Archive goal and plan</h3>
        <p className="muted">
          This is the v1 delete action. It removes "{title}" from your active
          workspace and frees an active goal slot. The data stays available for export
          and audit history.
        </p>
      </div>

      {feedback ? <div className="notice">{feedback}</div> : null}

      {isConfirming ? (
        <div className="inline-actions">
          <Button disabled={isArchiving} onClick={archiveGoal} type="button">
            {isArchiving ? "Archiving..." : "Archive now"}
          </Button>
          <Button
            disabled={isArchiving}
            onClick={() => setIsConfirming(false)}
            type="button"
            variant="ghost"
          >
            Keep it active
          </Button>
        </div>
      ) : (
        <Button onClick={() => setIsConfirming(true)} type="button" variant="ghost">
          Delete/archive goal
        </Button>
      )}
    </div>
  );
}
