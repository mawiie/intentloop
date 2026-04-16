"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/shared/button";
import { Input } from "@/components/shared/field";

type PromptTestCardProps = {
  goalId: string;
  defaultRecipient?: string;
  defaultContent?: string;
};

export function PromptTestCard({
  goalId,
  defaultRecipient,
  defaultContent
}: PromptTestCardProps) {
  const [to, setTo] = useState(defaultRecipient ?? "");
  const [subject, setSubject] = useState("IntentLoop prompt preview");
  const [previewText, setPreviewText] = useState(
    defaultContent ?? "Shoes by the door. Keep the first action light."
  );
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function submit() {
    startTransition(async () => {
      const response = await fetch(`/api/goals/${goalId}/prompt-test`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to, subject, previewText })
      });
      const payload = await response.json();
      setFeedback(
        response.ok
          ? payload.message ?? `Prompt preview handled via ${payload.transport}.`
          : payload.error ?? "Unable to send prompt preview."
      );
    });
  }

  return (
    <div className="section-block stack">
      <div>
        <h3 style={{ marginTop: 0 }}>One-off prompt test</h3>
        <p className="muted">
          Test the copy before any recurring prompt engine exists.
        </p>
      </div>

      <div className="field">
        <label htmlFor="prompt-test-email">Recipient</label>
        <Input
          id="prompt-test-email"
          placeholder="name@example.com"
          value={to}
          onChange={(event) => setTo(event.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="prompt-test-subject">Subject</label>
        <Input
          id="prompt-test-subject"
          value={subject}
          onChange={(event) => setSubject(event.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="prompt-test-copy">Prompt copy</label>
        <Input
          id="prompt-test-copy"
          value={previewText}
          onChange={(event) => setPreviewText(event.target.value)}
        />
      </div>

      {feedback ? <div className="notice">{feedback}</div> : null}

      <div className="inline-actions">
        <Button disabled={isPending || !to || !previewText} onClick={submit} type="button">
          {isPending ? "Sending..." : "Send test"}
        </Button>
      </div>
    </div>
  );
}
