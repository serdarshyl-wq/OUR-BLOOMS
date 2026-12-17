import Intro from "@/components/home/Intro";
import Hero from "@/components/home/Hero";
import WhoWeAre from "@/components/home/WhoWeAre";
import Carousel from "@/components/home/Carousel";
import WhatWeDo from "@/components/home/WhatWeDo";
import FeatureImage from "@/components/home/FeatureImage";
import WorkWithUs from "@/components/home/WorkWithUs";

export default function Home() {
  return (
    <>
      <Intro />
      <main className="px-10">
        <Hero />
        <WhoWeAre />
        <Carousel />
        <WhatWeDo />
        <FeatureImage />
        <WorkWithUs />
      </main>
    </>
  );
}
