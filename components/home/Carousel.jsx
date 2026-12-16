import Image from "next/image";

const SLIDES = [
  { src: "/imgs/gallery11.webp", alt: "Pink peonies" },
  { src: "/imgs/gallery12.webp", alt: "White tulip in bloom" },
  { src: "/imgs/gallery2.webp", alt: "Bouquet of pink roses", position: "object-[50%_33%]" },
  { src: "/imgs/gallery13.webp", alt: "White tulips with green leaves" },
  { src: "/imgs/gallery14.webp", alt: "White peonies" },
];

export default function Carousel() {
  return (
    // Kartlar ortalanır; taşan kısım iki yandan kırpılır (Figma: clip content)
    <section className="carousel flex w-full justify-center gap-5 overflow-hidden pr-[50px] pb-[75px] pl-10">
      {SLIDES.map(({ src, alt, position = "object-center" }) => (
        <div
          key={src}
          className="carousel__card relative size-[300px] shrink-0 overflow-hidden rounded-[30px]"
        >
          <Image src={src} alt={alt} fill sizes="(max-width: 767px) 200px, 300px" className={`object-cover ${position}`} />
        </div>
      ))}
    </section>
  );
}
