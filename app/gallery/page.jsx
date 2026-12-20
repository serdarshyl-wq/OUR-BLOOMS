import GalleryMotion from "@/components/gallery/GalleryMotion";
import GalleryRing from "@/components/gallery/GalleryRing";
import SeasonalArrangements from "@/components/gallery/SeasonalArrangements";
import Services from "@/components/gallery/Services";
import WorkWithUs from "@/components/gallery/WorkWithUs";

export const metadata = {
  title: "Gallery | Our Blooms",
};

/*
  Responsive stiller: styles/responsive/*.css (gallery__*)
  İlk ekranda galeri halkası gösterilir; scroll'da halka statik görünüme döner (GalleryMotion). Başlık ve Seasonal
  ızgarası bu sırada gizlidir. data-entrance="pending" (pending:) giriş öncesi durumdur, GalleryMotion devralır;
  js: sınıfları JS açıkken kalıcı yapıdır (globals.css). JS kapalıyken ikisi de uygulanmaz: statik görünüm aynen kalır.
  --gallery-pin: başlık ve ızgaranın ilk scroll aralığında yerinde durduğu mesafe (ızgaranın ilk satırındaki kart
  sayısına göre; mobil ve dikey tablette responsive dosyalarda).
*/
export default function Gallery() {
  return (
    <main data-entrance="pending" className="gallery relative isolate px-10 pt-31.5 [--gallery-pin:100svh]">
      <GalleryMotion />
      <GalleryRing />

      {/*
        Sabitleme: içerik (başlık + ızgara) --gallery-pin boyunca yerinde durur (sticky, üstü 126px'te: kendi
        yerinde), sonra sayfayla kayar. Alttaki boşluk bu mesafeyi sağlar.
      */}
      <div className="gallery__pin">
        <div className="gallery__pinned js:sticky js:top-31.5">
          {/* Figma: Heading 1, 50/55 (kutu üstü 126px); geniş ekranda 1500px kutuda ortalı */}
          <h1 className="gallery__title mx-auto max-w-375 text-h1 font-bold tracking-[-0.02em] text-heading uppercase pending:opacity-0">
            Gallery
          </h1>

          <div className="gallery__seasonal mt-[4.979375rem]">
            <SeasonalArrangements />
          </div>
        </div>
        {/* Tam piksele yuvarlanır: sabitlemeden sonraki içerik statik görünümdeki piksel hizasında kalır */}
        <div
          aria-hidden="true"
          className="gallery__pin-space hidden h-(--gallery-pin) js:block supports-[height:round(1px,1px)]:h-[round(var(--gallery-pin),1px)]"
        />
      </div>

      {/* Seasonal ile Services arası 100px */}
      <div className="gallery__services mt-25">
        <Services />
      </div>

      <WorkWithUs />
    </main>
  );
}
