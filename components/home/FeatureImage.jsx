import Image from "next/image";
import FeatureImageMotion from "./FeatureImageMotion";
import MotionOnly from "@/components/MotionOnly";

/*
  Görsel kutusu (feature-image__media) görselin kendi oranındadır (2:3), kutunun tam genişliğinde
  ve dikeyde ortalıdır: kadraj eskisiyle (object-cover, ortalı) aynıdır, görselin kutu dışında
  kalan üst ve alt kısmı parallax için pay olur.
  - height: 150cqw (genişlik × 3/2), top: 50% - 75cqw
*/
export default function FeatureImage() {
  return (
    <div className="feature-image relative h-[46.9775rem] w-full overflow-hidden rounded-[1.875rem] @container">
      <div className="feature-image__media absolute top-[calc(50%-75cqw)] left-0 h-[150cqw] w-full">
        <Image
          src="/imgs/gallery16.webp"
          alt="Purple hyacinth flowers"
          fill
          unoptimized // orijinal çözünürlük, Next.js yeniden sıkıştırmaz
          className="object-cover"
        />
      </div>
      <MotionOnly>
        <FeatureImageMotion />
      </MotionOnly>
    </div>
  );
}
