import Image from "next/image";
import CarouselMotion from "./CarouselMotion";
import MotionOnly from "@/components/MotionOnly";

/*
  Görsel kutusu (carousel__media) görselin kendi oranındadır ve kartın %105'i genişliğindedir:
  görsel kart içinde %5 yakınlaştırılmış görünür, üstünde ve altında parallax için pay kalır.
  Kadraj, eski kadrajın (object-cover, kart kare) ortasından yakınlaştırılmış halidir; kart ekranın
  ortasındayken (parallax kayması sıfır) bu kadraj görünür.
  - height: 105% × (görsel yüksekliği / genişliği)
  - top: ortalı görsellerde -(height - 100%) / 2; gallery2'de eski %33 kadrajının ortasından yakınlaştırma
*/
const SLIDES = [
  { src: "/imgs/gallery11.webp", alt: "Pink peonies", media: "top-[-19.38%] h-[138.75%]" },
  { src: "/imgs/gallery12.webp", alt: "White tulip in bloom", media: "top-[-28.54%] h-[157.07%]" },
  { src: "/imgs/gallery2.webp", alt: "Bouquet of pink roses", media: "top-[-19.83%] h-[157.5%]" },
  { src: "/imgs/gallery13.webp", alt: "White tulips with green leaves", media: "top-[-28.75%] h-[157.5%]" },
  { src: "/imgs/gallery14.webp", alt: "White peonies", media: "top-[-28.9%] h-[157.81%]" },
];

export default function Carousel() {
  return (
    // Kartlar ortalanır; taşan kısım iki yandan kırpılır (Figma: clip content)
    <section className="carousel flex w-full justify-center gap-5 overflow-hidden pr-12.5 pb-18.75 pl-10">
      {SLIDES.map(({ src, alt, media }) => (
        <div
          key={src}
          className="carousel__card relative size-75 shrink-0 overflow-hidden rounded-[1.875rem]"
        >
          <div className={`carousel__media absolute left-[-2.5%] w-[105%] ${media}`}>
            <Image src={src} alt={alt} fill sizes="(max-width: 767px) 210px, 315px" className="object-cover" />
          </div>
        </div>
      ))}
      <MotionOnly>
        <CarouselMotion />
      </MotionOnly>
    </section>
  );
}
