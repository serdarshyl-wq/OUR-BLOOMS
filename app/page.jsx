import Hero from "@/components/home/Hero";
import WhoWeAre from "@/components/home/WhoWeAre";
import Carousel from "@/components/home/Carousel";
import WhatWeDo from "@/components/home/WhatWeDo";

export default function Home() {
  return (
    <main className="px-10">
      <Hero />
      <WhoWeAre />
      <Carousel />
      {/* TODO: "What we do" başlık bloğu (1731–1890 arası) buraya gelecek */}
      <div className="h-[159px]" aria-hidden="true" />
      <WhatWeDo />
    </main>
  );
}
