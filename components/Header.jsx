import TransitionLink from "@/components/TransitionLink";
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
        {/*
          Alt çizgi (2px): intro geçişinde ortadan iki yana açılabilmesi için iki yarım eleman
          (border yerine; alt boşluk pb-0.5 ile korunur). Her yarımın dolgusu kendi kutusunda kayarak
          girer. Mobil menü açıkken gizlenir (Figma).
        */}
        <div className="header__row group relative flex h-20.75 items-center justify-between pb-0.5">
          <span aria-hidden="true" className="header__line absolute bottom-0 left-0 h-0.5 w-1/2 overflow-hidden">
            <span className="header__line-fill header__line-fill--left block size-full bg-line group-has-aria-expanded:bg-transparent" />
          </span>
          <span aria-hidden="true" className="header__line absolute right-0 bottom-0 h-0.5 w-1/2 overflow-hidden">
            <span className="header__line-fill header__line-fill--right block size-full bg-line group-has-aria-expanded:bg-transparent" />
          </span>
          <TransitionLink
            href="/"
            aria-label="Our Blooms"
            className="header__logo font-logo text-brand leading-none tracking-[-0.03em] text-logo"
          >
            <span className="header__logo-full">Our Blooms®</span>
            <span className="header__logo-short hidden">O.B.</span>
          </TransitionLink>

          <nav aria-label="Main" className="header__nav">
            <ul className="flex gap-10 text-[0.9375rem] leading-none font-semibold text-logo uppercase">
              {NAV_LINKS.map(({ href, label }) => (
                <li key={href}>
                  <TransitionLink href={href}>{label}</TransitionLink>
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
