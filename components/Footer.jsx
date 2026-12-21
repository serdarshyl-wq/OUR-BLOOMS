import Image from "next/image";
import FooterPetals from "./FooterPetals";
import FooterPollen from "./FooterPollen";
import FooterTextMotion from "./FooterTextMotion";
import MotionOnly from "./MotionOnly";

// "Our Blooms." harfleri: [harf, fazla mı] — fazla harfler "OB." dışındakilerdir
const LOGO = [
  ["O", false],
  ["u", true],
  ["r", true],
  [" ", true],
  ["B", false],
  ["l", true],
  ["o", true],
  ["o", true],
  ["m", true],
  ["s", true],
  [".", false],
];

export default function Footer() {
  return (
    <footer className="footer w-full px-20 pb-20">
      <div className="footer__card relative flex h-[60vh] w-full flex-col items-center justify-end gap-4.75 overflow-hidden rounded-[1.875rem] px-7.5 pb-5.25 text-white">
        <Image
          src="/imgs/footer.webp"
          alt=""
          fill
          unoptimized // orijinal çözünürlük, Next.js yeniden sıkıştırmaz
          className="object-cover object-[50%_40%]"
        />
        {/* Rüzgarda kıpırdayan yapraklar: aynı fotoğraf, aynı kadraj (WebGL; ilk kareye kadar görünmez) */}
        <MotionOnly fullEffects>
          <FooterPetals />
        </MotionOnly>
        {/* Alttan koyulaşan zeytin tonlu katman (referanstan ölçüldü) */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(to_bottom,rgb(56_52_4/0)_0%,rgb(56_52_4/0.4)_33%,rgb(56_52_4/0.69)_66%,rgb(56_52_4/0.88)_100%)]"
        />

        {/* Rüzgarda akan polenler: kartın üst %60'ı (yazı alanına girmez) */}
        <MotionOnly fullEffects>
          <FooterPollen />
        </MotionOnly>

        {/*
          Logo harflere bölünür: animasyonda fazla harfler "OB."nin arasında açılıp "Our Blooms." olur, sonra kapanıp "OB." kalır.
          Fazla harfler statik halde gizlidir (hidden): görünen metin "OB." ile aynıdır.
          footer__logo-char: animasyonda harfin maskesi (yatayda kırpar); footer__logo-glyph: harfin kendisi.
        */}
        <p className="footer__logo relative mr-[0.03em] font-logo text-[7.314375rem] leading-[0.92] tracking-[-0.03em] whitespace-nowrap">
          {LOGO.map(([char, extra], index) => (
            <span key={index} className="footer__logo-char whitespace-pre" hidden={extra}>
              <span className="footer__logo-glyph">{char}</span>
            </span>
          ))}
        </p>

        {/* footer__rise: yazı girişte kendi kutusunun altından gelir (kutu dikeyde kırpar) */}
        <div className="footer__row relative flex w-full items-center justify-between text-footer font-medium tracking-[-0.01em]">
          <p className="footer__rise overflow-y-clip">
            <span className="footer__rise-inner block">Miami, FL</span>
          </p>
          <p className="footer__rise overflow-y-clip">
            <span className="footer__rise-inner block">Contact</span>
          </p>
        </div>

        <MotionOnly>
          <FooterTextMotion />
        </MotionOnly>
      </div>
    </footer>
  );
}
