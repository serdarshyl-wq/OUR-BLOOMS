import Image from "next/image";
import FooterPetals from "./FooterPetals";
import FooterPollen from "./FooterPollen";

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
        <FooterPetals />
        {/* Alttan koyulaşan zeytin tonlu katman (referanstan ölçüldü) */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(to_bottom,rgb(56_52_4/0)_0%,rgb(56_52_4/0.4)_33%,rgb(56_52_4/0.69)_66%,rgb(56_52_4/0.88)_100%)]"
        />

        {/* Rüzgarda akan polenler: kartın üst %60'ı (yazı alanına girmez) */}
        <FooterPollen />

        <p className="relative mr-[0.03em] font-logo text-[7.314375rem] leading-[0.92] tracking-[-0.03em]">
          OB.
        </p>

        <div className="footer__row relative flex w-full items-center justify-between text-footer font-medium tracking-[-0.01em]">
          <p>Miami, FL</p>
          <p>Contact</p>
        </div>
      </div>
    </footer>
  );
}
