import Image from "next/image";

const ARRANGEMENTS = [
  { title: "Dawn Bloom", price: "$55/Bunch", src: "/imgs/gallery4.webp", alt: "Sunflowers with dried flowers" },
  { title: "Solstice Stems", price: "$30/Bunch", src: "/imgs/gallery3.webp", alt: "Lilies and carnations in a white vase" },
  { title: "Whisper Greens", price: "$120/Bunch", src: "/imgs/gallery.webp", alt: "Tulips in a glass vase" },
  { title: "Clarity Petals", price: "$55/Bunch", src: "/imgs/gallery2.webp", alt: "Bouquet of pink roses" },
  { title: "River Stone", price: "$30/Bunch", src: "/imgs/gallery11.webp", alt: "Pink peonies in a glass vase" },
  { title: "Moonlit Meadow", price: "$120/Bunch", src: "/imgs/gallery3.webp", alt: "Lilies and carnations in a white vase" },
  { title: "Ember Leaf", price: "$55/Bunch", src: "/imgs/gallery13.webp", alt: "White tulips" },
  { title: "Skyline Bloom", price: "$75/Bunch", src: "/imgs/gallery1.webp", alt: "Red peony in a glass bottle" },
  { title: "Still Waters", price: "$250/Bunch", src: "/imgs/gallery15.webp", alt: "Pink tulips wrapped in paper" },
];

// Responsive stiller: styles/responsive/*.css (seasonal__*)
export default function SeasonalArrangements() {
  // Genişlik: 1920px'e kadar en fazla 1500px (Figma). Daha geniş ekranda sağ boşluk
  // 1920'deki gibi sabit kalır: viewport kenarından 380px = main padding'i (40) düşünce 340px.
  return (
    <section
      aria-labelledby="seasonal-title"
      className="seasonal flex w-full max-w-[max(1500px,calc(100%-340px))] items-start"
    >
      {/* Sol etiket sütunu (Figma: Caption 1, 170px) */}
      <h2
        id="seasonal-title"
        className="seasonal__label w-[170px] shrink-0 text-eyebrow font-bold tracking-[0.01em] text-caption uppercase"
      >
        Seasonal{" "}
        {/* Mobilde tek satır: br gizlenir */}
        <br className="seasonal__label-break" />
        Arrangements
      </h2>

      {/* Etiket + ızgara en fazla 1500px, sola yaslı (Figma). 3 sütun ızgara: 1280'de 330px kart, 20px sütun / 60px satır boşluğu */}
      <ul className="seasonal__grid grid flex-1 grid-cols-3 gap-x-5 gap-y-15">
        {ARRANGEMENTS.map(({ title, price, src, alt }, i) => (
          <li key={title} className="seasonal__card flex flex-col gap-[15px]">
            <div className="seasonal__card-head flex items-center gap-1.5 leading-[25px]">
              <h3 className="seasonal__card-title text-[18px] font-bold text-logo uppercase">
                {title}
              </h3>
              <p className="seasonal__card-price text-price font-bold tracking-[-0.02em] text-body-2">
                {price}
              </p>
            </div>

            {/*
              Yükseklik: 430px karta kadar 318.33 sabit (Figma, sadece yatay büyür);
              kart 430'u geçince (1920+) 430/318.33 oranıyla eni ve boyu birlikte büyür.
            */}
            <div className="seasonal__image relative aspect-[430/318.33] min-h-[318.33px] w-full overflow-hidden rounded-[30px]">
              <Image
                src={src}
                alt={alt}
                fill
                // Yatay tablette tam genişlik 3 sütun; dikey tablette 2 sütun, son kart tam genişlik
                sizes={`(min-width: 1920px) calc((100vw - 630px) / 3), (min-width: 1280px) 430px, (min-width: 1024px) calc((100vw - 80px) / 3), (min-width: 768px) ${
                  i === ARRANGEMENTS.length - 1 ? "calc(100vw - 40px)" : "calc((100vw - 60px) / 2)"
                }, calc(100vw - 32px)`}
                className="object-cover"
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
