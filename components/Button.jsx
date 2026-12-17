import Link from "next/link";

/**
 * Figma: Button bileşeni. Yükseklik 34, padding 12 yatay / 8 üst / 6 alt, gap 10,
 * radius 4, dolgu Accent 5 (#FFC800), yazı Link (#2C2825).
 * className: semantik sınıf (responsive dosyaları için) ve yerleşim sınıfları.
 */
export default function Button({ href, children, className = "" }) {
  return (
    <Link
      href={href}
      className={`button flex items-center gap-2.5 rounded-sm bg-button px-3 pt-2 pb-1.5 text-btn font-semibold tracking-[-0.02em] text-logo uppercase ${className}`}
    >
      <span aria-hidden="true" className="size-1 translate-y-[-0.09375rem] rounded-full bg-current" />
      {children}
    </Link>
  );
}
