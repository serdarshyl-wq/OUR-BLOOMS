import Hero from "@/components/home/Hero";
import WhoWeAre from "@/components/home/WhoWeAre";
import Carousel from "@/components/home/Carousel";
import WhatWeDo from "@/components/home/WhatWeDo";
import FeatureImage from "@/components/home/FeatureImage";

export default function Home() {
  return (
    <main className="px-10">
      <Hero />
      <WhoWeAre />
      <Carousel />
      <WhatWeDo />
      <FeatureImage />
    </main>
  );
}
