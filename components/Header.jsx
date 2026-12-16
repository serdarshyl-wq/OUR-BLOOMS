import Link from "next/link";

const NAV_LINKS = [
  { href: "/gallery", label: "Gallery" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

// Responsive stiller: styles/responsive/*.css (header__*)
export default function Header() {
  return (
    <header className="header fixed inset-x-0 top-0 z-50 bg-background px-10">
      <div className="header__row flex h-[83px] items-center justify-between border-b-2 border-line">
        <Link
          href="/"
          aria-label="Our Blooms"
          className="header__logo font-logo text-brand leading-none tracking-[-0.03em] text-logo"
        >
          <span className="header__logo-full">Our Blooms®</span>
          <span className="header__logo-short hidden">O.B.</span>
        </Link>

        <nav aria-label="Main" className="header__nav">
          <ul className="flex gap-10 text-[15px] leading-none font-semibold text-logo uppercase">
            {NAV_LINKS.map(({ href, label }) => (
              <li key={href}>
                <Link href={href}>{label}</Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Mobil menü ikonu (referans: 24x17, 2px çizgiler) */}
        <button
          type="button"
          aria-label="Open menu"
          className="header__menu-btn hidden size-8 items-center justify-center text-foreground"
        >
          <svg aria-hidden="true" viewBox="0 0 24 17" className="h-[17px] w-6 fill-current">
            <rect y="0" width="24" height="2" />
            <rect y="7.5" width="24" height="2" />
            <rect y="15" width="24" height="2" />
          </svg>
        </button>
      </div>
    </header>
  );
}
