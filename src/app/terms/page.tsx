import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";

export default function TermsPage() {
  return (
    <div className="page-shell">
      <SiteHeader />
      <section className="section-block stack" style={{ marginTop: 28 }}>
        <h1 className="workspace-title">Terms</h1>
        <p className="muted">
          Use IntentLoop only if you are 18 or older and understand that it provides structured planning support, not clinical care. Do not rely on the service for crisis response or medication decisions.
        </p>
        <p className="muted">
          You remain responsible for how you apply any plan created in the app. IntentLoop aims to preserve autonomy by asking questions instead of prescribing actions.
        </p>
      </section>
      <SiteFooter />
    </div>
  );
}
