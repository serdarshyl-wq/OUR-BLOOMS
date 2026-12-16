import Link from "next/link";

const NAV_LINKS = [
  { href: "/gallery", label: "Gallery" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export default function Header() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 bg-background px-10">
      <div className="flex h-[83px] items-center justify-between border-b-2 border-line">
        <Link
          href="/"
          className="font-logo text-[30px] leading-none tracking-[-0.03em] text-logo"
        >
          Our Blooms®
        </Link>

        <nav aria-label="Main">
          <ul className="flex gap-10 text-[15px] leading-none font-semibold text-logo uppercase">
            {NAV_LINKS.map(({ href, label }) => (
              <li key={href}>
                <Link href={href}>{label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
