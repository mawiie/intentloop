import { redirect } from "next/navigation";
import { getCurrentUserProfile } from "@/lib/auth";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { AuthForm } from "@/components/auth-form";

export default async function AuthPage() {
  const user = await getCurrentUserProfile();
  if (user) {
    redirect("/workspace");
  }

  return (
    <div className="page-shell">
      <SiteHeader />
      <section className="hero" style={{ marginTop: 28 }}>
        <div className="hero-copy stack">
          <span className="eyebrow">Low-friction entry</span>
          <h1>One link in. Then back to your plan.</h1>
          <p>
            The first version keeps entry light: magic link, session restore, and a workspace that opens to the current plan.
          </p>
        </div>
        <AuthForm />
      </section>
      <SiteFooter />
    </div>
  );
}
