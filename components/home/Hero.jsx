import Image from "next/image";

// 16 tırtıllı yıldız (iç oran 0.87), 188.31 çap
const STAR_PATH =
  "M86.16 6.91Q94.16 0 102.15 6.91Q110.14 13.81 120.16 10.49Q130.19 7.17 134.93 16.61Q139.66 26.05 150.2 26.81Q160.73 27.58 161.5 38.11Q162.26 48.65 171.7 53.38Q181.14 58.12 177.82 68.15Q174.5 78.17 181.4 86.16Q188.31 94.16 181.4 102.15Q174.5 110.14 177.82 120.16Q181.14 130.19 171.7 134.93Q162.26 139.66 161.5 150.2Q160.73 160.73 150.2 161.5Q139.66 162.26 134.93 171.7Q130.19 181.14 120.16 177.82Q110.14 174.5 102.15 181.4Q94.16 188.31 86.16 181.4Q78.17 174.5 68.15 177.82Q58.12 181.14 53.38 171.7Q48.65 162.26 38.11 161.5Q27.58 160.73 26.81 150.2Q26.05 139.66 16.61 134.93Q7.17 130.19 10.49 120.16Q13.81 110.14 6.91 102.15Q0 94.16 6.91 86.16Q13.81 78.17 10.49 68.15Q7.17 58.12 16.61 53.38Q26.05 48.65 26.81 38.11Q27.58 27.58 38.11 26.81Q48.65 26.05 53.38 16.61Q58.12 7.17 68.15 10.49Q78.17 13.81 86.16 6.91Z";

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
                viewBox="0 0 188.31 188.31"
                className="hero__star absolute size-[11.769375rem] fill-button drop-shadow-[0_0.0625rem_0.125rem_rgba(0,0,0,0.25)]"
              >
                <path d={STAR_PATH} />
              </svg>
              <p className="hero__badge-text relative flex w-[8.16125rem] flex-col items-center gap-[0.52625rem] text-center text-foreground">
                <span className="hero__badge-new text-badge-new leading-[1.26] font-bold">NEW</span>
                <span className="hero__badge-offer text-badge-offer font-medium tracking-[-0.01em] whitespace-nowrap">
                  10% Off Your
                  <br />
                  First Order
                </span>
                <span className="text-[0.75rem] leading-[1.26] font-bold">
                  SPECIAL
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
