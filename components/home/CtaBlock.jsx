import Button from "@/components/Button";

/**
 * Üst etiket + başlık + "About us" butonu.
 * Ana sayfa Who We Are / Work With Us ve Gallery Work With Us bu bloğu kullanır.
 * Figma: frame 1200 Fill, gap 40; içerik gap 20.
 * paddingX / innerWidth varsayılanı ana sayfa: 174 yatay padding, 740 içerik.
 * Gallery Work With Us: 40 yatay padding, 400 içerik. Dikey padding className ile verilir.
 * eyebrowSize: üst etiket boyutu. Varsayılan clamp token'ı (12/16 → 14/20); Gallery her cihazda 14/20.
 */
export default function CtaBlock({
  eyebrow,
  title,
  className = "",
  paddingX = "px-[174px]",
  innerWidth = "w-[740px]",
  eyebrowSize = "text-eyebrow",
}) {
  return (
    <section
      className={`cta flex w-full flex-col items-center gap-10 ${paddingX} ${className}`}
    >
      <div className={`cta__inner flex ${innerWidth} flex-col items-center gap-5 text-center`}>
        <p className={`cta__eyebrow ${eyebrowSize} font-bold tracking-[0.01em] text-caption uppercase`}>
          {eyebrow}
        </p>
        <h2 className="cta__title text-h2 font-bold tracking-[-0.025em] text-heading">
          {title}
        </h2>
      </div>

      {/* Figma: Button bileşeni, 110x34 */}
      <Button href="/about" className="cta__button">
        About us
      </Button>
    </section>
  );
}
