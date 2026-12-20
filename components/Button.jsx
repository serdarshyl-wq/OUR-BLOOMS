import TransitionLink from "@/components/TransitionLink";

/**
 * Figma: Button bileşeni. Yükseklik 34, padding 12 yatay / 8 üst / 6 alt, gap 10,
 * radius 4, dolgu Accent 5 (#FFC800), yazı Link (#2C2825).
 * className: semantik sınıf (responsive dosyaları için) ve yerleşim sınıfları.
 *
 * Giriş animasyonu için katmanlı kurulur (statik görünüm tek parça buton ile aynı):
 * dolgu ayrı katman (ortadan büyür), yazı kendi kutusunda (kutunun altından gelir).
 * Animasyon: CtaMotion (ana sayfa), AboutMotion (About).
 * pending: sınıfları sadece data-entrance="pending" taşıyan sayfada (About) giriş öncesi durumu verir.
 */
export default function Button({ href, children, className = "" }) {
  return (
    <TransitionLink
      href={href}
      className={`button relative flex items-center rounded-sm px-3 pt-2 pb-1.5 text-btn font-semibold tracking-[-0.02em] text-logo uppercase ${className}`}
    >
      <span aria-hidden="true" className="button__fill absolute inset-0 rounded-sm bg-button pending:scale-0" />
      <span className="button__label relative overflow-y-clip">
        <span className="button__label-inner flex items-center gap-2.5 pending:translate-y-full">
          <span aria-hidden="true" className="size-1 translate-y-[-0.09375rem] rounded-full bg-current" />
          {children}
        </span>
      </span>
    </TransitionLink>
  );
}
