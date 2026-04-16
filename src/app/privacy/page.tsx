import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";

export default function PrivacyPage() {
  return (
    <div className="page-shell">
      <SiteHeader />
      <section className="section-block stack" style={{ marginTop: 28 }}>
        <h1 className="workspace-title">Privacy</h1>
        <p className="muted">
          IntentLoop stores goal, plan, conversation, and safety-event data to keep the planning loop coherent across sessions. Data is encrypted in transit and should be encrypted at rest by the chosen hosting platform.
        </p>
        <p className="muted">
          The app supports self-serve export and deletion requests from the workspace. Research context is used internally to improve planning questions and is not shown as prescriptive advice.
        </p>
      </section>
      <SiteFooter />
    </div>
  );
}
