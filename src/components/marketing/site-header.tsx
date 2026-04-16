import Link from "next/link";
import { NAV_LINKS } from "@/lib/constants";
import { APP_NAME } from "@/lib/constants";
import { BrandIcon } from "@/components/brand-icon";

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link className="brand-lockup" href="/">
        <span className="brand-mark">
          <BrandIcon />
        </span>
        <span>{APP_NAME}</span>
      </Link>

      <nav className="site-nav">
        {NAV_LINKS.slice(0, 2).map((link) => (
          <Link key={link.href} className="pill" href={link.href}>
            {link.label}
          </Link>
        ))}
        <a className="button button-primary" href="/auth">
          Start planning
        </a>
      </nav>
    </header>
  );
}
