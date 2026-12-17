import { Fragment } from "react";
import Button from "@/components/Button";
import CtaMotion from "@/components/home/CtaMotion";

/*
  Yazıyı harflere böler (scroll'a bağlı soldan sağa reveal için). Boşluklar düz metin kalır:
  satır kırılımı ve görünüm bölünmemiş metinle aynıdır.
*/
function RevealText({ text }) {
  return text.split(" ").map((word, wordIndex) => (
    <Fragment key={wordIndex}>
      {wordIndex > 0 && " "}
      {[...word].map((char, charIndex) => (
        <span key={charIndex} className="cta__char">
          {char}
        </span>
      ))}
    </Fragment>
  ));
}

/**
 * Üst etiket + başlık + "About us" butonu.
 * Ana sayfa Who We Are / Work With Us ve Gallery Work With Us bu bloğu kullanır.
 * Figma: frame 1200 Fill, gap 40; içerik gap 20.
 * paddingX / innerWidth varsayılanı ana sayfa: 174 yatay padding, 740 içerik.
 * Gallery Work With Us: 40 yatay padding, 400 içerik. Dikey padding className ile verilir.
 * eyebrowSize: üst etiket boyutu. Varsayılan clamp token'ı (12/16 → 14/20); Gallery her cihazda 14/20.
 * reveal: yazıların scroll'a bağlı reveal'ı ve butonun giriş animasyonu (CtaMotion).
 */
export default function CtaBlock({
  eyebrow,
  title,
  className = "",
  paddingX = "px-43.5",
  innerWidth = "w-185",
  eyebrowSize = "text-eyebrow",
  reveal = false,
}) {
  return (
    <section
      className={`cta flex w-full flex-col items-center gap-10 ${paddingX} ${className}`}
    >
      <div className={`cta__inner flex ${innerWidth} flex-col items-center gap-5 text-center`}>
        <p className={`cta__eyebrow ${eyebrowSize} font-bold tracking-[0.01em] text-caption uppercase`}>
          {reveal ? <RevealText text={eyebrow} /> : eyebrow}
        </p>
        <h2 className="cta__title text-h2 font-bold tracking-tight text-heading">
          {reveal ? <RevealText text={title} /> : title}
        </h2>
      </div>

      {/* Figma: Button bileşeni, 110x34 */}
      <Button href="/about" className="cta__button">
        About us
      </Button>

      {reveal && <CtaMotion />}
    </section>
  );
}
