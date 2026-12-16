import Image from "next/image";

export default function FeatureImage() {
  return (
    <div className="relative h-[751.64px] w-full overflow-hidden rounded-[30px]">
      <Image
        src="/imgs/gallery16.webp"
        alt="Purple hyacinth flowers"
        fill
        sizes="(min-width: 1280px) 1200px, calc(100vw - 80px)"
        className="object-cover"
      />
    </div>
  );
}
