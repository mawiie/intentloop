import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="footer">
      <div className="stack">
        <span>IntentLoop is a behavioral support product, not medical care.</span>
        <div className="inline-actions">
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/disclaimer">Disclaimer</Link>
        </div>
      </div>
    </footer>
  );
}
