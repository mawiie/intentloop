"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/shared/button";
import { Input } from "@/components/shared/field";

type GoalDetailsCardProps = {
  goalId: string;
  title: string;
};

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

export function GoalDetailsCard({ goalId, title }: GoalDetailsCardProps) {
  const router = useRouter();
  const [nextTitle, setNextTitle] = useState(title);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function saveTitle() {
    const trimmedTitle = nextTitle.trim();

    if (!trimmedTitle || trimmedTitle === title || isSaving) {
      return;
    }

    setIsSaving(true);
    setFeedback(null);

    try {
      const response = await fetch(`/api/goals/${goalId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: trimmedTitle })
      });
      const payload = await readJsonSafely(response);

      if (!response.ok) {
        throw new Error(payload.error ?? "Unable to rename this goal.");
      }

      setFeedback("Goal renamed.");
      router.refresh();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Unable to rename this goal.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="section-block stack">
      <div>
        <h3 style={{ marginTop: 0 }}>Edit goal</h3>
        <p className="muted">
          Rename the goal shown in the workspace and goal switcher. This does not rewrite
          your plan details.
        </p>
      </div>

      <div className="field">
        <label htmlFor="goal-rename">Goal name</label>
        <Input
          id="goal-rename"
          value={nextTitle}
          onChange={(event) => setNextTitle(event.target.value)}
        />
      </div>

      {feedback ? <div className="notice">{feedback}</div> : null}

      <div className="inline-actions">
        <Button
          disabled={!nextTitle.trim() || nextTitle.trim() === title || isSaving}
          onClick={saveTitle}
          type="button"
        >
          {isSaving ? "Saving..." : "Save goal name"}
        </Button>
        <Button
          disabled={isSaving || nextTitle === title}
          onClick={() => {
            setNextTitle(title);
            setFeedback(null);
          }}
          type="button"
          variant="ghost"
        >
          Reset
        </Button>
      </div>
    </div>
  );
}
