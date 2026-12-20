import GalleryRing from "@/components/gallery/GalleryRing";
import SeasonalArrangements from "@/components/gallery/SeasonalArrangements";
import Services from "@/components/gallery/Services";
import WorkWithUs from "@/components/gallery/WorkWithUs";

export const metadata = {
  title: "Gallery | Our Blooms",
};

/*
  Responsive stiller: styles/responsive/*.css (gallery__*)
  data-entrance="pending": ilk ekranda galeri halkası gösterilir; başlık ve Seasonal ızgarası bu sırada
  gizlidir (pending: sınıfları, globals.css). JS kapalıyken uygulanmaz: statik görünüm aynen kalır.
*/
export default function Gallery() {
  return (
    <main data-entrance="pending" className="gallery relative px-10 pt-31.5">
      <GalleryRing />

      {/* Figma: Heading 1, 50/55 (kutu üstü 126px); geniş ekranda 1500px kutuda ortalı */}
      <h1 className="gallery__title mx-auto max-w-375 text-h1 font-bold tracking-[-0.02em] text-heading uppercase pending:opacity-0">
        Gallery
      </h1>

      <div className="gallery__seasonal mt-[4.979375rem] pending:opacity-0">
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
