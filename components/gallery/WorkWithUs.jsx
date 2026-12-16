import CtaBlock from "@/components/home/CtaBlock";

// Ana sayfadaki blokla aynı; Gallery referansında farkları:
// dikey padding 150px ve başlık 4 satıra kırılacak dar kutuda (382–436px arası, 420 seçildi)
export default function WorkWithUs() {
  return (
    <CtaBlock
      eyebrow="Work with us"
      title="Discover how we can add a touch of natural beauty to your next event."
      className="cta--gallery-work py-37.5"
      titleClassName="cta__title--narrow w-[420px]"
    />
  );
}
