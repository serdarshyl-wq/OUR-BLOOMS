import Image from "next/image";
import ServicesMotion from "./ServicesMotion";

const SERVICES = [
  {
    title: "Floral Installations",
    text: "We create clean, contemporary designs that elevate any environment, from intimate gatherings to grand events.",
    src: "/imgs/gallery8.webp",
    alt: "Florist arranging a pink bouquet on a wooden table",
  },
  {
    title: "Native Plant Arrangements",
    text: "Our selection of locally sourced flora brings natural resilience and effortless elegance to your home.",
    src: "/imgs/gallery7.webp",
    alt: "Native flower arrangement in a dark vase",
  },
  {
    title: "Custom Floral Concepts",
    text: "Your vision, our blooms. We build arrangements that are both personal and exquisitely simple.",
    src: "/imgs/gallery15.webp",
    alt: "Bouquet of pink tulips",
  },
];

// Responsive stiller: styles/responsive/*.css (services__*)
// Genişlik: Seasonal ile aynı kural. 1920px'e kadar en fazla 1500px; daha geniş ekranda
// sağ boşluk 1920'deki gibi sabit (viewport kenarından 380px = main padding'i düşünce 340px).
export default function Services() {
  return (
    <section
      aria-labelledby="services-title"
      className="services flex w-full max-w-[max(93.75rem,calc(100%-21.25rem))] items-start pt-25 motion-safe:pending:invisible"
    >
      {/* Sol etiket sütunu (liste 243.78px'ten başlar) */}
      <h2
        id="services-title"
        className="services__label w-[12.73625rem] shrink-0 overflow-y-clip text-eyebrow font-bold tracking-[0.01em] text-logo uppercase"
      >
        <span className="services__rise block">Services</span>
      </h2>

      {/*
        Liste: satırlar arası 40px; satır yüksekliği görsele göre (30 + görsel + 30).
        Metin sütunu en fazla 500px, kalan genişliği görsel alır; görsel 488.11/421 oranını korur
        (1280'de 488.11 x 421, 1876'da 776 x 669). Uzun açıklama sütun genişliğinde alt satıra geçer.
        Ayırıcı: 2px #ACACAC, satırın üst kenarına ortalı (Figma stroke: Center)
      */}
      <ul className="services__list flex flex-1 flex-col gap-10">
        {SERVICES.map(({ title, text, src, alt }) => (
          <li key={title} className="services__item relative flex gap-5 py-7.5">
            {/* İki maske aynı hızla açılır, tek parça çizginin kalınlığı değişmez. */}
            <div aria-hidden="true" className="services__line absolute inset-x-0 -top-px h-0.5 overflow-hidden">
              <div className="services__line-mask size-full overflow-hidden">
                <div className="services__line-fill size-full bg-line" />
              </div>
            </div>

            <div className="services__text flex max-w-125 flex-1 flex-col gap-6">
              <h3 className="services__title overflow-y-clip text-h1 font-bold tracking-[-0.02em] text-heading uppercase">
                <span className="services__rise block">{title}</span>
              </h3>
              <p className="services__body overflow-y-clip text-body font-normal tracking-tight text-logo">
                <span className="services__rise block">{text}</span>
              </p>
            </div>

            <div className="services__image relative aspect-[488.11/421] flex-1 overflow-hidden rounded-[1.875rem]">
              {/* Maske kart boyutunda kalır. Yalnızca içindeki görsel paralaks için taşar. */}
              <div className="services__mask absolute inset-0 overflow-hidden">
                <div className="services__photo absolute inset-0">
                  <div className="services__media absolute inset-0 gallery-motion:inset-y-[var(--services-bleed,-13%)]">
                    <Image src={src} alt={alt} fill unoptimized className="object-cover" />
                  </div>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <ServicesMotion />
    </section>
  );
}
