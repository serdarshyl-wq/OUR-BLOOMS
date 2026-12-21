import Image from "next/image";
import RevealText from "@/components/RevealText";
import WhatWeDoMotion from "./WhatWeDoMotion";
import MotionOnly from "@/components/MotionOnly";

const SERVICES = [
  {
    title: "Floral Installations",
    text: "Living art for homes, businesses, and events.",
    image: {
      src: "/imgs/home-img1.webp",
      alt: "Florist building a hanging floral installation",
      height: "h-36.25",
    },
  },
  {
    title: "Native Plant Arrangements",
    text: "Whether it’s a private retreat or a public space, we craft floral experiences that bloom beyond expectations.",
    image: {
      src: "/imgs/gallery7.webp",
      alt: "Native flower arrangement in a dark vase",
      height: "h-36.25",
    },
  },
  {
    title: "Custom Floral Concepts",
    text: "Your vision, our blooms. We build arrangements that are both personal and exquisitely simple. Whether it’s a private retreat or a public space, we craft floral experiences that bloom beyond expectations.",
    image: {
      src: "/imgs/gallery15.webp",
      alt: "Bouquet of pink tulips",
      height: "h-35",
    },
  },
];

// Ortak metin stilleri (Figma: Heading 1, Florist/Body)
// Responsive stiller: styles/responsive/*.css (wwd__*)
const HEADING = "wwd__heading text-h1 font-bold tracking-[-0.02em] text-heading";
const BODY = "text-[1rem] leading-5.5 font-normal tracking-tight text-logo";

export default function WhatWeDo() {
  return (
    <section aria-labelledby="what-we-do-title" className="w-full">
      {/* Numaralı liste */}
      <ol className="wwd__list flex w-full flex-col gap-10 px-10 py-25">
        {SERVICES.map(({ title, text, image }, i) => (
          <li key={title} className="flex flex-col items-center gap-20">
            {/* wwd__rise: yazı girişte kendi kutusunun altından gelir (kutu dikeyde kırpar) */}
            <span aria-hidden="true" className={`wwd__rise overflow-y-clip ${HEADING}`}>
              <span className="wwd__rise-inner block">{i + 1}</span>
            </span>

            <div
              className={`wwd__media relative ${image.height} w-36.5 overflow-hidden rounded-[1.875rem]`}
            >
              <Image
                src={image.src}
                alt={image.alt}
                fill
                sizes="146px"
                className="object-cover"
              />
            </div>

            <div className="wwd__text-block flex w-full flex-col items-center gap-7.5 text-center">
              <h3 className={`wwd__service-title wwd__rise overflow-y-clip ${HEADING} uppercase`}>
                <span className="wwd__rise-inner block">{title}</span>
              </h3>
              <p className={`wwd__text wwd__rise w-135 overflow-y-clip ${BODY}`}>
                <span className="wwd__rise-inner block">{text}</span>
              </p>
            </div>

            <div aria-hidden="true" className="h-px w-full bg-divider" />
          </li>
        ))}
      </ol>
      <MotionOnly>
        <WhatWeDoMotion />
      </MotionOnly>

      {/* Başlık bloğu (Figma sırası: listenin altında, sümbül görselinin üstünde) */}
      <div className="flex w-full flex-col gap-10 text-center">
        {/* wwd__char: harfler scroll'a bağlı soldan sağa belirginleşir (Who We Are ile aynı) */}
        <h2 id="what-we-do-title" className={`wwd__title ${HEADING} uppercase`}>
          <RevealText text="What we do" charClassName="wwd__char" />
        </h2>
        <p className="wwd__subtitle text-subtitle font-normal tracking-tight text-logo">
          <RevealText text="We bring a touch of that simple magic into your world." charClassName="wwd__char" />
        </p>
        <div aria-hidden="true" className="h-px w-full bg-divider" />
      </div>
    </section>
  );
}
