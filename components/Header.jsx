import Link from "next/link";
import { MobileMenuButton, MobileMenuPanel, MobileMenuProvider } from "@/components/MobileMenu";

const NAV_LINKS = [
  { href: "/gallery", label: "Gallery" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

// Responsive stiller: styles/responsive/*.css (header__*)
export default function Header() {
  return (
    <MobileMenuProvider>
      <header className="header fixed inset-x-0 top-0 z-50 bg-background px-10">
        {/* Mobil menü açıkken alt çizgi gizlenir (Figma) */}
        <div className="header__row flex h-20.75 items-center justify-between border-b-2 border-line has-aria-expanded:border-transparent">
          <Link
            href="/"
            aria-label="Our Blooms"
            className="header__logo font-logo text-brand leading-none tracking-[-0.03em] text-logo"
          >
            <span className="header__logo-full">Our Blooms®</span>
            <span className="header__logo-short hidden">O.B.</span>
          </Link>

          <nav aria-label="Main" className="header__nav">
            <ul className="flex gap-10 text-[0.9375rem] leading-none font-semibold text-logo uppercase">
              {NAV_LINKS.map(({ href, label }) => (
                <li key={href}>
                  <Link href={href}>{label}</Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Mobil menü butonu (hamburger / X) */}
          <MobileMenuButton />
        </div>

        {/* Mobil menü paneli: açıkken header satırının altında */}
        <MobileMenuPanel links={NAV_LINKS} />
      </header>
    </MobileMenuProvider>
  );
}
