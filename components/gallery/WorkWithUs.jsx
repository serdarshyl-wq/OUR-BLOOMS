import CtaBlock from "@/components/home/CtaBlock";

// Ana sayfadaki blokla aynı içerik. Gallery Figma değerleri:
// frame 1200 Fill x 590 Hug, padding 40 yatay / 150 dikey, gap 40; içerik 400 genişlik, gap 20
export default function WorkWithUs() {
  return (
    <CtaBlock
      eyebrow="Work with us"
      title="Discover how we can add a touch of natural beauty to your next event."
      className="cta--gallery-work py-37.5"
      paddingX="px-10"
      innerWidth="w-100"
      eyebrowSize="text-[0.875rem] leading-5"
      reveal
    />
  );
}
