"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/shared/button";
import { Input } from "@/components/shared/field";
import { cn } from "@/lib/utils";

type CreateGoalFormProps = {
  compact?: boolean;
  description?: string;
  title?: string;
};

export function CreateGoalForm({
  compact = false,
  description = "Keep the title concrete enough that you would recognize it in the middle of a real week.",
  title: heading = "Start one goal"
}: CreateGoalFormProps) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function submit() {
    startTransition(async () => {
      const response = await fetch("/api/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title })
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error ?? "Unable to create goal.");
        return;
      }

      setTitle("");
      router.push(`/workspace/goals/${payload.goal.id}`);
      router.refresh();
    });
  }

  return (
    <div className={cn("section-block stack create-goal-form", compact && "compact-create-goal")}>
      <div>
        <h3 style={{ marginTop: 0 }}>{heading}</h3>
        <p className="muted">{description}</p>
      </div>
      <div className="field">
        <label htmlFor="goal-title">Goal title</label>
        <Input
          id="goal-title"
          placeholder="Exercise three times each week"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
      </div>
      {error ? <div className="notice">{error}</div> : null}
      <div className="inline-actions">
        <Button disabled={!title.trim() || isPending} onClick={submit} type="button">
          {isPending ? "Creating..." : "Create goal"}
        </Button>
      </div>
    </div>
  );
}
