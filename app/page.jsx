import Hero from "@/components/home/Hero";
import WhoWeAre from "@/components/home/WhoWeAre";
import Carousel from "@/components/home/Carousel";

export default function Home() {
  return (
    <main className="px-10">
      <Hero />
      <WhoWeAre />
      <Carousel />
    </main>
  );
}
