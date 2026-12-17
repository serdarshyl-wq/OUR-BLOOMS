import Image from "next/image";
import HeroMotion from "./HeroMotion";
import { STAR_SIZE, STAR_PATH, STAR_CIRCLE_PATH } from "./heroStar";

export default function Hero() {
  return (
    <section className="hero relative flex w-full flex-col gap-11 px-10 pt-37.5">
      {/* Başlık: kutu genişliğini tam doldurur, container query ile ölçeklenir */}
      <div className="@container w-full">
        {/*
          Toplam genişlik = "Our Blooms" (5.328em) + 12px gap + ® (0.4645em)
          → font-size = (100cqi - 12px) / 5.7925
        */}
        <h1 className="hero__title flex items-start gap-3 font-logo text-[calc((100cqi-0.75rem)/5.7925)] leading-[0.784] tracking-[-0.064em] text-logo">
          <span className="relative top-[0.021em] whitespace-nowrap">Our Blooms</span>
          <span className="hero__reg text-[0.597em] leading-[0.6725] tracking-normal">
            ®
          </span>
        </h1>
      </div>

      {/* Fotoğraf çerçevesi */}
      <div className="hero__frame relative h-142.5 w-full overflow-hidden rounded-[1.875rem]">
        {/*
          Intro geçişi: dış katman alttan yukarı kayarken iç katman ters yönde kayar;
          böylece içerik yerinde durur ve çerçeve alttan açılır.
        */}
        <div className="hero__reveal absolute inset-0 overflow-hidden">
          <div className="hero__reveal-inner absolute inset-0 @container-size">
            {/*
              Parallax için kutu görselin tamamını taşır (2400x4264), görünen kısım şu kurulumla aynıdır:
              çerçeveden %10 yukarı taşan, %120 yüksek kutuda object-cover + object-position 50% 26%.
              Görsel = max(genişliğe göre, 1.2 x çerçeve yüksekliğine göre); yatayda ortalı,
              dikeyde -%10 + 0.26 x (1.2 x çerçeve - görsel yüksekliği). Altında kalan pay parallax'ta kayar.
            */}
            <div className="hero__media absolute top-[calc(-10cqh+0.26*(120cqh-max(177.6667cqw,120cqh)))] left-[calc((100cqw-max(100cqw,67.5422cqh))/2)] h-[max(177.6667cqw,120cqh)] w-[max(100cqw,67.5422cqh)]">
              <Image
                src="/imgs/home-hero.webp"
                alt="Pink peony in a silver bottle"
                fill
                preload
                fetchPriority="high"
                unoptimized // orijinal çözünürlük (2400x4264 webp), Next.js yeniden sıkıştırmaz
                className="object-cover"
              />
            </div>

            {/* Rozet */}
            <div className="hero__badge absolute bottom-2.5 left-2.5 flex size-[13.33125rem] items-center justify-center">
              <svg
                aria-hidden="true"
                viewBox={`0 0 ${STAR_SIZE} ${STAR_SIZE}`}
                className="hero__star absolute size-[11.769375rem] fill-button drop-shadow-[0_0.0625rem_0.125rem_rgba(0,0,0,0.25)]"
              >
                {/* Statik görünüm (girişte daireden tırtıklı yıldıza dönüşür) */}
                <path className="hero__star-shape" d={STAR_PATH} />

                {/* Giriş: önce ince daire çizgisi tepeden saat yönünde kendini çizer */}
                <path
                  className="hero__star-line fill-none stroke-button stroke-2 opacity-0"
                  d={STAR_CIRCLE_PATH}
                  pathLength="1"
                  strokeDasharray="1"
                  strokeDashoffset="1"
                />
              </svg>

              {/*
                Yazı kutusu dikeyde taşanı gizler: girişte yazı kutunun altından gelir.
                Yatayda kırpmaz (teklif satırı kutudan biraz geniş, olduğu gibi taşar).
              */}
              <p className="hero__badge-text relative w-[8.16125rem] overflow-y-clip text-center text-foreground">
                <span className="hero__badge-inner flex flex-col items-center gap-[0.52625rem]">
                  <span className="hero__badge-new text-badge-new leading-[1.26] font-bold">NEW</span>
                  <span className="hero__badge-offer text-badge-offer font-medium tracking-[-0.01em] whitespace-nowrap">
                    10% Off Your
                    <br />
                    First Order
                  </span>
                  <span className="text-[0.75rem] leading-[1.26] font-bold">
                    SPECIAL
                  </span>
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>

      <HeroMotion />
    </section>
  );
}
