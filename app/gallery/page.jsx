import SeasonalArrangements from "@/components/gallery/SeasonalArrangements";
import Services from "@/components/gallery/Services";
import WorkWithUs from "@/components/gallery/WorkWithUs";

export const metadata = {
  title: "Gallery | Our Blooms",
};

// Responsive stiller: styles/responsive/*.css (gallery__*)
export default function Gallery() {
  return (
    <main className="gallery px-10 pt-31.5">
      {/* Figma: Heading 1, 50/55 (kutu üstü 126px); geniş ekranda 1500px kutuda ortalı */}
      <h1 className="gallery__title mx-auto max-w-[1500px] text-h1 font-bold tracking-[-0.02em] text-heading uppercase">
        Gallery
      </h1>

      <div className="gallery__seasonal mt-[79.67px]">
        <SeasonalArrangements />
      </div>

      {/* Seasonal ile Services arası 100px */}
      <div className="gallery__services mt-25">
        <Services />
      </div>

      <WorkWithUs />
    </main>
  );
}
