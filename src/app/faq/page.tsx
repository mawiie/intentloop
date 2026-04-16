import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { Card } from "@/components/shared/card";

const faqs = [
  {
    question: "What does the web app include in v1?",
    answer:
      "Landing pages, magic-link auth, onboarding chat, silent research, plan building, editable plan documents, revision chat, freeform support, prompt preview, and privacy controls."
  },
  {
    question: "What is deferred?",
    answer:
      "Recurring prompts, trend dashboards, browser push, and the full execution loop are intentionally phase 2."
  },
  {
    question: "Why no streaks?",
    answer:
      "The product is built for fluctuating executive function. It emphasizes patterns, revision, and specificity instead of red-green judgment."
  }
];

export default function FaqPage() {
  return (
    <div className="page-shell">
      <SiteHeader />
      <section className="section" style={{ marginTop: 28 }}>
        <div className="section-header">
          <div>
            <span className="eyebrow">FAQ</span>
            <h1 className="section-title">What this version does, and what it does not.</h1>
          </div>
        </div>
        <div className="stack">
          {faqs.map((item) => (
            <Card key={item.question}>
              <h3>{item.question}</h3>
              <p className="muted">{item.answer}</p>
            </Card>
          ))}
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
