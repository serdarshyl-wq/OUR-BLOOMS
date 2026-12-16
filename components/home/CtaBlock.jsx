import Link from "next/link";

/**
 * Üst etiket + başlık + "About us" butonu.
 * Who We Are ve Work With Us bölümleri bu bloğu kullanır; tek fark dikey padding.
 * titleClassName: başlık kutusuna ek sınıf (örn. Gallery'de dar başlık genişliği).
 * Figma: frame 1200 Fill, gap 40, padding 174 yatay; içerik 740 genişlik, gap 20.
 */
export default function CtaBlock({ eyebrow, title, className = "", titleClassName = "" }) {
  return (
    <section
      className={`cta flex w-full flex-col items-center gap-10 px-[174px] ${className}`}
    >
      <div className="cta__inner flex w-[740px] flex-col items-center gap-5 text-center">
        <p className="cta__eyebrow text-eyebrow font-bold tracking-[0.01em] text-caption uppercase">
          {eyebrow}
        </p>
        <h2 className={`cta__title text-h2 font-bold tracking-[-0.025em] text-heading ${titleClassName}`}>
          {title}
        </h2>
      </div>

      {/* Figma: Button bileşeni, 110x34, padding 12 / 8-6, gap 10, radius 4, Accent 5 */}
      <Link
        href="/about"
        className="cta__button flex items-center gap-2.5 rounded-[4px] bg-button px-3 pt-2 pb-1.5 text-btn font-semibold tracking-[-0.02em] text-logo uppercase"
      >
        <span
          aria-hidden="true"
          className="size-1 -translate-y-[1.5px] rounded-full bg-current"
        />
        About us
      </Link>
    </section>
  );
}
