import TransitionLink from "@/components/TransitionLink";

// GSAP giriş katmanlarına dokunmadan dolgu ve yazıyı aynı ritimde kaydır.
const SWEEP = "motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-[cubic-bezier(0.65,0,0.2,1)]";

function ButtonBloom() {
  return (
    <span className="relative size-1 -translate-y-[0.09375rem]">
      <svg
        viewBox="-6 -6 12 12"
        className="absolute -inset-1 size-3 -rotate-60 scale-50 fill-current motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out group-hover/button:rotate-0 group-hover/button:scale-100 group-focus-visible/button:rotate-0 group-focus-visible/button:scale-100"
      >
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <ellipse key={angle} cy="-3" rx="1.8" ry="2.7" transform={`rotate(${angle})`} />
        ))}
        <circle r="1.2" className="fill-logo" />
      </svg>
    </span>
  );
}

/**
 * Figma: Button bileşeni. Yükseklik 34, padding 12 yatay / 8 üst / 6 alt, gap 10,
 * radius 4, dolgu Accent 5 (#FFC800), yazı Link (#2C2825).
 * className: semantik sınıf (responsive dosyaları için) ve yerleşim sınıfları.
 *
 * Giriş animasyonu için katmanlı kurulur (statik görünüm tek parça buton ile aynı):
 * dolgu ayrı katman (ortadan büyür), yazı kendi kutusunda (kutunun altından gelir).
 * Animasyon: CtaMotion (ana sayfa, Gallery), AboutMotion (About).
 * pending: sınıfları sadece data-entrance="pending" taşıyan sayfada (About) giriş öncesi durumu verir.
 */
export default function Button({ href, children, className = "" }) {
  return (
    <TransitionLink
      href={href}
      className={`button group/button relative flex items-center rounded-sm px-3 pt-2 pb-1.5 text-btn font-semibold tracking-[-0.02em] text-logo uppercase focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-logo ${className}`}
    >
      <span aria-hidden="true" className="button__fill absolute inset-0 overflow-hidden rounded-sm bg-button pending:scale-0">
        <span
          className={`absolute -inset-x-[40%] top-full h-[200%] rounded-[50%] bg-logo group-hover/button:-translate-y-[62%] group-focus-visible/button:-translate-y-[62%] ${SWEEP}`}
        />
      </span>
      <span className="button__label relative overflow-y-clip">
        <span className="button__label-inner block pending:translate-y-full">
          <span className={`relative flex items-center gap-2.5 group-hover/button:-translate-y-full group-focus-visible/button:-translate-y-full ${SWEEP}`}>
            <span aria-hidden="true" className="size-1 -translate-y-[0.09375rem] rounded-full bg-current" />
            {children}
            <span aria-hidden="true" className="absolute inset-x-0 top-full flex items-center gap-2.5 text-button">
              <ButtonBloom />
              {children}
            </span>
          </span>
        </span>
      </span>
    </TransitionLink>
  );
}
