import Image from "next/image";
import Button from "@/components/Button";

const GALLERY = [
  { src: "/imgs/gallery11.webp", alt: "Pink peonies in a glass vase" },
  { src: "/imgs/gallery1.webp", alt: "Red peony in a glass bottle" },
  { src: "/imgs/gallery12.webp", alt: "White tulip in bloom" },
];

// Figma: Paragraph 2, 24/34 (140%), Text/Body 1
const PARAGRAPH = "text-[24px] leading-[34px] font-normal tracking-[-0.007em] text-logo";

/**
 * Figma: frame 1200 Fill, yatay; alt padding 100.
 * İçerik sütunu 1047.68 Fill (192.32px'ten başlar), dikey, gap 70, alt padding 80.
 * Responsive stiller: styles/responsive/*.css (story__*)
 */
export default function OurStory() {
  return (
    <section aria-labelledby="story-title" className="story flex w-full items-start pb-25">
      <h2
        id="story-title"
        className="story__label w-[152.32px] shrink-0 text-eyebrow font-bold tracking-[0.01em] text-caption uppercase"
      >
        Our story
      </h2>

      <div className="story__content flex flex-1 flex-col gap-[70px] pb-20">
        {/* Portre + isim (Figma: 561.01 Hug x 500, gap 20) */}
        <div className="story__intro flex items-start gap-5">
          <div className="story__portrait relative h-[500px] w-[446.01px] shrink-0 overflow-hidden rounded-[30px]">
            <Image
              src="/imgs/gallery5.webp"
              alt="Lily Smith carrying a bucket of flowers on her shoulder"
              fill
              unoptimized
              className="object-cover"
            />
          </div>
          <div className="story__person flex flex-col">
            <p className="text-[18px] leading-[25px] font-bold text-logo uppercase">Lily Smith</p>
            <p className="text-[15px] leading-[21px] font-bold tracking-[-0.02em] text-body-2">
              Owner
            </p>
          </div>
        </div>

        {/* Figma: Heading 2, 40/44 */}
        <p className="story__heading text-h2 font-bold tracking-[-0.025em] text-heading">
          Our Blooms was founded in honor of Lily Smith’s loving aunts, Teresa and Beth.
        </p>

        {/* 3 görsel: 400 yükseklik, gap 20, radius 30 */}
        <div className="story__gallery flex gap-5">
          {GALLERY.map(({ src, alt }) => (
            <div
              key={src}
              className="story__gallery-item relative h-[400px] flex-1 overflow-hidden rounded-[30px]"
            >
              <Image src={src} alt={alt} fill unoptimized className="object-cover" />
            </div>
          ))}
        </div>

        {/* Figma: 600 Fill; paragraflar arası bir boş satır (34px) */}
        <div className={`story__text flex w-[600px] flex-col gap-[34px] ${PARAGRAPH}`}>
          <p>
            Lily’s journey with flowers began in the heart of Oregon, amidst the flourishing
            fields of her aunts' flower farm. It was there, surrounded by the abundance of
            nature, that she discovered her passion for floral design. From learning the names
            of each bloom to understanding the delicate balance of a bouquet, she absorbed the
            artistry of flowers like the rich Oregon soil.
          </p>
          <p>
            Bloom &amp; Co. is the expression of that lifelong passion, a place where her love
            for flowers translates into beautifully curated arrangements that bring joy and
            elegance to your spaces.
          </p>
        </div>

        {/* Geniş görsel: 400 yükseklik, radius 30, üstünde %10 siyah katman (Figma fill) */}
        <div className="story__wide relative h-[400px] w-full overflow-hidden rounded-[30px]">
          <Image
            src="/imgs/gallery15.webp"
            alt="Bouquet of pink tulips"
            fill
            unoptimized
            className="object-cover"
          />
          <div aria-hidden="true" className="absolute inset-0 bg-black-10" />
        </div>

        <div className={`story__text flex w-[600px] flex-col gap-[34px] ${PARAGRAPH}`}>
          <p>
            From humble beginnings, Bloom&amp;Co has grown into a beloved local destination,
            known for its artistic arrangements, personal service, and commitment to quality.
          </p>
          <p>Discover how we can add a touch of natural beauty to your next event.</p>
        </div>

        {/* Figma: Button, 206 Hug x 34 */}
        <Button href="/contact" className="story__button self-start">
          Book a consultation
        </Button>
      </div>
    </section>
  );
}
