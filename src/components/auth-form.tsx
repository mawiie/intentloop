"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/shared/button";
import { Input } from "@/components/shared/field";
import { clientEnv } from "@/lib/client-env";

export function AuthForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function submit() {
    startTransition(async () => {
      const response = await fetch("/api/auth/magic-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email || "demo@intentloop.local"
        })
      });

      const payload = await response.json();
      if (!response.ok) {
        setFeedback(payload.error ?? "Unable to start sign-in.");
        return;
      }

      if (payload.redirectTo) {
        router.push(payload.redirectTo);
        router.refresh();
        return;
      }

      setFeedback(
        payload.mode === "demo"
          ? "Demo workspace ready."
          : "Check your inbox for the sign-in link."
      );
    });
  }

  return (
    <div className="section-block stack">
      <div>
        <h2 className="workspace-title">Enter the workspace</h2>
        <p className="muted">
          Magic link first. No password garden. {clientEnv.demoMode === "on" ? "Demo mode is also available until Supabase is configured." : ""}
        </p>
      </div>
      <div className="field">
        <label htmlFor="auth-email">Email</label>
        <Input
          id="auth-email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </div>
      {feedback ? <div className="notice">{feedback}</div> : null}
      <div className="inline-actions">
        <Button disabled={isPending || (!email && clientEnv.demoMode !== "on")} onClick={submit} type="button">
          {isPending ? "Starting..." : clientEnv.demoMode === "on" ? "Enter workspace" : "Send magic link"}
        </Button>
      </div>
    </div>
  );
}
