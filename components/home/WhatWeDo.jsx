import Image from "next/image";

const SERVICES = [
  {
    title: "Floral Installations",
    text: "Living art for homes, businesses, and events.",
    image: { src: "/imgs/home-img1.webp", alt: "Florist building a hanging floral installation", height: "h-[145px]" },
  },
  {
    title: "Native Plant Arrangements",
    text: "Whether it’s a private retreat or a public space, we craft floral experiences that bloom beyond expectations.",
    image: { src: "/imgs/gallery7.webp", alt: "Native flower arrangement in a dark vase", height: "h-[145px]" },
  },
  {
    title: "Custom Floral Concepts",
    text: "Your vision, our blooms. We build arrangements that are both personal and exquisitely simple. Whether it’s a private retreat or a public space, we craft floral experiences that bloom beyond expectations.",
    image: { src: "/imgs/gallery15.webp", alt: "Bouquet of pink tulips", height: "h-[140px]" },
  },
];

export default function WhatWeDo() {
  return (
    <ol className="flex w-full flex-col gap-10 px-10 py-25">
      {SERVICES.map(({ title, text, image }, i) => (
        <li key={title} className="flex flex-col items-center gap-20">
          <span
            aria-hidden="true"
            className="text-[50px] leading-[55px] font-bold tracking-[-0.02em] text-heading"
          >
            {i + 1}
          </span>

          <div className={`relative ${image.height} w-[146px] overflow-hidden rounded-[30px]`}>
            <Image
              src={image.src}
              alt={image.alt}
              fill
              sizes="146px"
              className="object-cover"
            />
          </div>

          <div className="flex w-full flex-col items-center gap-[30px] text-center">
            <h3 className="text-[50px] leading-[55px] font-bold tracking-[-0.02em] text-heading uppercase">
              {title}
            </h3>
            <p className="w-[540px] text-[16px] leading-[22px] font-normal tracking-[-0.025em] text-logo">
              {text}
            </p>
          </div>

          <div aria-hidden="true" className="h-px w-full bg-divider" />
        </li>
      ))}
    </ol>
  );
}
