"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/shared/button";

export function AccountActions() {
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function exportData() {
    startTransition(async () => {
      const response = await fetch("/api/account/export", { method: "POST" });
      if (!response.ok) {
        const payload = await response.json();
        setFeedback(payload.error ?? "Export failed.");
        return;
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "intentloop-export.json";
      link.click();
      URL.revokeObjectURL(url);
      setFeedback("Export downloaded.");
    });
  }

  function requestDelete() {
    startTransition(async () => {
      const response = await fetch("/api/account/delete", { method: "POST" });
      const payload = await response.json();
      setFeedback(payload.message ?? payload.error ?? "Delete request recorded.");
    });
  }

  return (
    <div className="section-block stack">
      <div>
        <h3 style={{ marginTop: 0 }}>Privacy controls</h3>
        <p className="muted">
          Export your data or log a deletion request without filing support tickets.
        </p>
      </div>
      {feedback ? <div className="notice">{feedback}</div> : null}
      <div className="inline-actions">
        <Button disabled={isPending} onClick={exportData} type="button" variant="secondary">
          Export data
        </Button>
        <Button disabled={isPending} onClick={requestDelete} type="button" variant="ghost">
          Request deletion
        </Button>
      </div>
    </div>
  );
}
