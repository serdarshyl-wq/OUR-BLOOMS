import Image from "next/image";
import HeroMotion from "./HeroMotion";
import { STAR_SIZE, STAR_CENTER, STAR_PATH } from "./heroStar";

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
          <div className="hero__reveal-inner absolute inset-0">
            {/* Parallax için çerçeveden uzun kuruldu */}
            <div className="hero__media absolute inset-x-0 top-[-10%] h-[120%]">
              <Image
                src="/imgs/home-hero.webp"
                alt="Pink peony in a silver bottle"
                fill
                preload
                fetchPriority="high"
                unoptimized // orijinal çözünürlük (2400x4264 webp), Next.js yeniden sıkıştırmaz
                className="object-cover object-[50%_26%]"
              />
            </div>

            {/* Rozet */}
            <div className="hero__badge absolute bottom-2.5 left-2.5 flex size-[13.33125rem] items-center justify-center">
              <svg
                aria-hidden="true"
                viewBox={`0 0 ${STAR_SIZE} ${STAR_SIZE}`}
                className="hero__star absolute size-[11.769375rem] fill-button drop-shadow-[0_0.0625rem_0.125rem_rgba(0,0,0,0.25)]"
              >
                {/*
                  Giriş: yıldız tepeden başlayıp saat yönünde süpürülerek çizilir.
                  İki yarım ayrı kırpılır: her yarımın içinde merkezden geçen bir düzlem döner
                  (sadece transform). Sol yarım sağ yarımın üstüne 1 birim taşar, birleşim çizgisi görünmez.
                */}
                <defs>
                  <clipPath id="hero-star-right">
                    <rect x={STAR_CENTER} width={STAR_CENTER} height={STAR_SIZE} />
                  </clipPath>
                  <clipPath id="hero-star-left">
                    <rect width={STAR_CENTER + 1} height={STAR_SIZE} />
                  </clipPath>
                  <clipPath id="hero-star-sweep-right">
                    <rect
                      className="hero__star-sweep hero__star-sweep--right"
                      x={-STAR_SIZE}
                      y={-STAR_SIZE}
                      width={STAR_SIZE + STAR_CENTER}
                      height={STAR_SIZE * 3}
                    />
                  </clipPath>
                  <clipPath id="hero-star-sweep-left">
                    <rect
                      className="hero__star-sweep hero__star-sweep--left"
                      x={STAR_CENTER}
                      y={-STAR_SIZE}
                      width={STAR_SIZE * 2}
                      height={STAR_SIZE * 3}
                    />
                    {/* Orta çizgi boyunca sabit şerit: sol yarım sağ yarımın üstüne hep 1 birim taşar (birleşim izi kalmaz) */}
                    <rect x={STAR_CENTER} width="1" height={STAR_SIZE} />
                  </clipPath>
                </defs>

                {/* Statik görünüm */}
                <path className="hero__star-shape" d={STAR_PATH} />

                {/* Giriş sırasında görünen iki yarım */}
                <g className="hero__star-half hero__star-half--right opacity-0" clipPath="url(#hero-star-right)">
                  <g clipPath="url(#hero-star-sweep-right)">
                    <path d={STAR_PATH} />
                  </g>
                </g>
                <g className="hero__star-half hero__star-half--left opacity-0" clipPath="url(#hero-star-left)">
                  <g clipPath="url(#hero-star-sweep-left)">
                    <path d={STAR_PATH} />
                  </g>
                </g>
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
