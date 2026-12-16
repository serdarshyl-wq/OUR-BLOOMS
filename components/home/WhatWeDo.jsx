import Image from "next/image";

const SERVICES = [
  {
    title: "Floral Installations",
    text: "Living art for homes, businesses, and events.",
    image: {
      src: "/imgs/home-img1.webp",
      alt: "Florist building a hanging floral installation",
      height: "h-[145px]",
    },
  },
  {
    title: "Native Plant Arrangements",
    text: "Whether it’s a private retreat or a public space, we craft floral experiences that bloom beyond expectations.",
    image: {
      src: "/imgs/gallery7.webp",
      alt: "Native flower arrangement in a dark vase",
      height: "h-[145px]",
    },
  },
  {
    title: "Custom Floral Concepts",
    text: "Your vision, our blooms. We build arrangements that are both personal and exquisitely simple. Whether it’s a private retreat or a public space, we craft floral experiences that bloom beyond expectations.",
    image: {
      src: "/imgs/gallery15.webp",
      alt: "Bouquet of pink tulips",
      height: "h-[140px]",
    },
  },
];

// Ortak metin stilleri (Figma: Heading 1, Florist/Body)
// Responsive stiller: styles/responsive/*.css (wwd__*)
const HEADING = "wwd__heading text-[50px] leading-13.75 font-bold tracking-[-0.02em] text-heading";
const BODY = "text-[16px] leading-5.5 font-normal tracking-tight text-logo";

export default function WhatWeDo() {
  return (
    <section aria-labelledby="what-we-do-title" className="w-full">
      {/* Numaralı liste */}
      <ol className="wwd__list flex w-full flex-col gap-10 px-10 py-25">
        {SERVICES.map(({ title, text, image }, i) => (
          <li key={title} className="flex flex-col items-center gap-20">
            <span aria-hidden="true" className={HEADING}>
              {i + 1}
            </span>

            <div
              className={`relative ${image.height} w-[146px] overflow-hidden rounded-[30px]`}
            >
              <Image
                src={image.src}
                alt={image.alt}
                fill
                sizes="146px"
                className="object-cover"
              />
            </div>

            <div className="flex w-full flex-col items-center gap-7.5 text-center">
              <h3 className={`wwd__service-title ${HEADING} uppercase`}>{title}</h3>
              <p className={`wwd__text w-[540px] ${BODY}`}>{text}</p>
            </div>

            <div aria-hidden="true" className="h-px w-full bg-divider" />
          </li>
        ))}
      </ol>

      {/* Başlık bloğu (Figma sırası: listenin altında, sümbül görselinin üstünde) */}
      <div className="flex w-full flex-col gap-10 text-center">
        <h2 id="what-we-do-title" className={`${HEADING} uppercase`}>
          What we do
        </h2>
        <p className="wwd__subtitle text-[17px] leading-5.75 font-normal tracking-tight text-logo">
          We bring a touch of that simple magic into your world.
        </p>
        <div aria-hidden="true" className="h-px w-full bg-divider" />
      </div>
    </section>
  );
}
