import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { Card } from "@/components/shared/card";

const principles = [
  "Find the cue.",
  "Choose the first action.",
  "Keep a low-capacity fallback."
];

const flow = [
  {
    title: "Onboarding",
    copy: "Clarify the goal, why it matters, and what life actually looks like around it."
  },
  {
    title: "Research",
    copy: "IntentLoop gathers evidence-backed planning signals in the background."
  },
  {
    title: "Plan building",
    copy: "Turn vague hopes into specific cues, first actions, degraded mode, and prompt design."
  }
];

export default function HomePage() {
  return (
    <div className="page-shell">
      <SiteHeader />

      <section className="hero appear">
        <div className="hero-copy stack">
          <span className="eyebrow">Behavior change for the ADHD mind</span>
          <h1>A quiet place to make one plan.</h1>
          <p>
            IntentLoop helps adults with ADHD turn a real intention into a specific if-then plan. One question at a time. No streaks, badges, or pressure.
          </p>
          <div className="inline-actions">
            <a className="button button-primary" href="/auth">
              Start planning
            </a>
            <a className="button button-secondary" href="/faq">
              See how it works
            </a>
          </div>
        </div>

        <div className="hero-panel stack appear" style={{ animationDelay: "80ms" }}>
          <div className="kpi">
            <span className="subtle">Primary promise</span>
            <strong>Know what to do next in 3 seconds.</strong>
          </div>
          {principles.map((principle) => (
            <Card key={principle}>
              <strong>{principle}</strong>
            </Card>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-header">
          <div>
            <span className="eyebrow">Core loop</span>
            <h2 className="section-title">The web app focuses on the planning loop first.</h2>
          </div>
          <p className="section-copy" style={{ maxWidth: 420 }}>
            V1 centers the behavior-design work: onboarding, research, plan creation, plan editing, revision chat, and prompt preview.
          </p>
        </div>
        <div className="grid-3">
          {flow.map((item) => (
            <Card key={item.title}>
              <h3>{item.title}</h3>
              <p className="muted">{item.copy}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="grid-2">
          <Card>
            <span className="eyebrow">Why it feels different</span>
            <h3>Guided conversation builds the artifact.</h3>
            <p className="muted">
              The chat does not sit beside the plan. It assembles the plan section by section so the user always has an editable source of truth one tap away.
            </p>
          </Card>
          <Card>
            <span className="eyebrow">Safety</span>
            <h3>Plain boundaries, not clinical theater.</h3>
            <p className="muted">
              IntentLoop includes crisis handoff, no medication advice, and plain-language privacy controls. It is a behavioral support tool, not medical care.
            </p>
          </Card>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
