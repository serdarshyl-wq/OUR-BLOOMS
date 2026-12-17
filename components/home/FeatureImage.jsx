import Image from "next/image";

export default function FeatureImage() {
  return (
    <div className="feature-image relative h-[46.9775rem] w-full overflow-hidden rounded-[1.875rem]">
      <Image
        src="/imgs/gallery16.webp"
        alt="Purple hyacinth flowers"
        fill
        unoptimized // orijinal çözünürlük, Next.js yeniden sıkıştırmaz
        className="object-cover"
      />
    </div>
  );
}
