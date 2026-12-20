import Image from "next/image";
import Button from "@/components/Button";
import RevealText from "@/components/RevealText";

/*
  3 görsel: görsel kutusu (story__media) kartın üstünden ve altından kart yüksekliğinin %5'i kadar taşar,
  taşan kısım parallax için pay olur. Görseller (oran 0.66–0.76) her ekranda kartlarından (0.84 ve daha geniş)
  uzundur ve %5'lik taşma görselin kart dışında kalan doğal payının içindedir (en az %5.5): görsel yine
  genişliğe göre örter, ölçeği ve konumu eskisiyle (object-cover, ortalı) aynıdır.
*/
const GALLERY = [
  { src: "/imgs/gallery11.webp", alt: "Pink peonies in a glass vase" },
  { src: "/imgs/gallery1.webp", alt: "Red peony in a glass bottle" },
  { src: "/imgs/gallery12.webp", alt: "White tulip in bloom" },
];

// Paragraflar: story__char harfleri scroll'a bağlı soldan sağa belirginleşir (ana sayfa Who We Are ile aynı)
const STORY_TEXT_1 = [
  "Lily’s journey with flowers began in the heart of Oregon, amidst the flourishing fields of her aunts' flower farm. It was there, surrounded by the abundance of nature, that she discovered her passion for floral design. From learning the names of each bloom to understanding the delicate balance of a bouquet, she absorbed the artistry of flowers like the rich Oregon soil.",
  "Bloom & Co. is the expression of that lifelong passion, a place where her love for flowers translates into beautifully curated arrangements that bring joy and elegance to your spaces.",
];
const STORY_TEXT_2 = [
  "From humble beginnings, Bloom&Co has grown into a beloved local destination, known for its artistic arrangements, personal service, and commitment to quality.",
  "Discover how we can add a touch of natural beauty to your next event.",
];

// Figma: Paragraph 2, 24/34 (140%), Text/Body 1 — mobilde 18/25 (clamp token)
const PARAGRAPH = "text-paragraph font-normal tracking-[-0.007em] text-logo";

/**
 * Figma: frame 1200 Fill, yatay; alt padding 100.
 * İçerik sütunu 1047.68 Fill (1280'de 192.32px'ten başlar), dikey, gap 70, alt padding 80.
 * Genişlik: 1500px'e kadar büyür ve ortalanır (Figma 1876 önizlemesi). 1920'den sonra iki yan
 * boşluk 1920'deki gibi sabit kalır (viewport kenarından 210px = main padding'i düşünce 170px).
 * 1920'den sonra görseller 1920'deki oranlarıyla eni ve boyu birlikte büyür (içerik sütunu
 * container olduğundan 100cqi = içerik genişliği; 1920'de 1347.68px).
 * Responsive stiller: styles/responsive/*.css (story__*)
 * Hareketler: AboutMotion (sınıf adlarıyla bulur).
 * pending: sınıfları girişlerin ilk karesidir (sayfa açılır açılmaz uygulanır, AboutMotion devralır; globals.css).
 */
export default function OurStory() {
  return (
    <section aria-labelledby="story-title" className="story mx-auto flex w-full max-w-[max(93.75rem,calc(100%-21.25rem))] items-start pb-25">
      <h2
        id="story-title"
        className="story__label w-[9.52rem] shrink-0 text-eyebrow font-bold tracking-[0.01em] text-caption uppercase"
      >
        Our story
      </h2>

      <div className="story__content @container flex flex-1 flex-col gap-17.5 pb-20">
        {/* Portre + isim (Figma: 561.01 Hug x 500, gap 20); portre 1920 sonrası 446.01/1347.68 oranında büyür */}
        <div className="story__intro flex items-start gap-5">
          <div className="story__portrait relative aspect-[446.01/500] w-[max(27.875625rem,33.095cqi)] shrink-0 overflow-hidden rounded-[1.875rem]">
            {/* Giriş maskesi: alttan üste açılır, görsel içinde yerinde durur */}
            <div className="story__portrait-mask absolute inset-0 overflow-hidden pending:translate-y-full">
              <div className="story__portrait-media absolute inset-0 pending:-translate-y-full">
                <Image
                  src="/imgs/gallery5.webp"
                  alt="Lily Smith carrying a bucket of flowers on her shoulder"
                  fill
                  unoptimized
                  className="object-cover"
                />
              </div>
            </div>
          </div>
          {/* about__rise: yazı girişte kendi kutusunun altından gelir (kutu dikeyde kırpar) */}
          <div className="story__person flex flex-col">
            <p className="about__rise overflow-y-clip text-[1.125rem] leading-6.25 font-bold text-logo uppercase">
              <span className="about__rise-inner block pending:translate-y-full">Lily Smith</span>
            </p>
            <p className="about__rise overflow-y-clip text-meta font-bold tracking-[-0.02em] text-body-2">
              <span className="about__rise-inner block pending:translate-y-full">Owner</span>
            </p>
          </div>
        </div>

        {/* Figma: Heading 2, 40/44 */}
        <p className="story__heading text-h2 font-bold tracking-tight text-heading pending:[&_span]:opacity-40">
          <RevealText
            text="Our Blooms was founded in honor of Lily Smith’s loving aunts, Teresa and Beth."
            charClassName="story__char"
          />
        </p>

        {/* 3 görsel: 400 yükseklik, gap 20, radius 30; 1920 sonrası 435.89/400 oranıyla büyür */}
        <div className="story__gallery flex gap-5">
          {GALLERY.map(({ src, alt }) => (
            <div
              key={src}
              className="story__gallery-item relative aspect-[435.89/400] min-h-100 flex-1 overflow-hidden rounded-[1.875rem] pending:scale-0"
            >
              <div className="story__media absolute inset-x-0 -inset-y-[5%]">
                <Image src={src} alt={alt} fill unoptimized className="object-cover" />
              </div>
            </div>
          ))}
        </div>

        {/* 1280'de 600px (referans), üstünde içerik genişliği (Figma önizlemesi); paragraflar arası bir boş satır (34px) */}
        <div className={`story__text flex w-full max-w-150 flex-col gap-8.5 min-[80.0625rem]:max-w-none pending:[&_span]:opacity-40 ${PARAGRAPH}`}>
          {STORY_TEXT_1.map((text) => (
            <p key={text}>
              <RevealText text={text} charClassName="story__char" />
            </p>
          ))}
        </div>

        {/*
          Geniş görsel: 400 yükseklik, radius 30, üstünde %10 siyah katman (Figma fill); 1920 sonrası 1347.68/400 oranıyla büyür.
          Görsel kare: kutusunu örten kare (kenarı kutu genişliği, kutu 400'den darsa 400 = kutu yüksekliği), ortalı;
          kadraj object-cover ile aynıdır.
        */}
        <div className="story__wide @container relative aspect-[1347.68/400] min-h-100 w-full overflow-hidden rounded-[1.875rem] pending:scale-0">
          <div className="story__media absolute top-[calc(50%-max(50cqw,12.5rem))] left-[calc(50%-max(50cqw,12.5rem))] size-[max(100cqw,25rem)]">
            <Image
              src="/imgs/gallery15.webp"
              alt="Bouquet of pink tulips"
              fill
              unoptimized
              className="object-cover"
            />
          </div>
          <div aria-hidden="true" className="absolute inset-0 bg-black-10" />
        </div>

        <div className={`story__text flex w-full max-w-150 flex-col gap-8.5 min-[80.0625rem]:max-w-none pending:[&_span]:opacity-40 ${PARAGRAPH}`}>
          {STORY_TEXT_2.map((text) => (
            <p key={text}>
              <RevealText text={text} charClassName="story__char" />
            </p>
          ))}
        </div>

        {/* Figma: Button, 206 Hug x 34 */}
        <Button href="/contact" className="story__button self-start">
          Book a consultation
        </Button>
      </div>
    </section>
  );
}
