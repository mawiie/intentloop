import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";

export default function DisclaimerPage() {
  return (
    <div className="page-shell">
      <SiteHeader />
      <section className="section-block stack" style={{ marginTop: 28 }}>
        <h1 className="workspace-title">Disclaimer</h1>
        <p className="muted">
          IntentLoop is a behavioral support product. It does not diagnose, treat, or provide medical advice, and it is not a substitute for a licensed clinician, therapist, or crisis service.
        </p>
        <p className="muted">
          If you may be in crisis or at risk of self-harm, contact emergency services or a crisis helpline immediately.
        </p>
      </section>
      <SiteFooter />
    </div>
  );
}
