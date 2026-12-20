import Image from "next/image";
import { ARRANGEMENTS, seasonalImageSizes } from "@/components/gallery/SeasonalArrangements";

/*
  Galeri halkası: Seasonal Arrangements'ın 9 görseli, ilk ekranda bir çembere dizilir; ortada GALLERY yazar.
  Halka sonsuz 360° döner. Sadece CSS (3D transform + CSS animasyonu, compositor'de çalışır): sayfa açılır
  açılmaz ilk çizimde hazırdır ve döner. JS kapalıyken gösterilmez (js:, globals.css), sayfanın statik görünümü
  (başlık + ızgara) aynen kalır. Scroll'da kartlar halkadan ızgaradaki yerlerine uçar (GalleryMotion).

  Halka katmanı kendi izinde sticky'dir: iz boyunca ekranda sabit kalır (CSS'te ilk sabitleme aralığı kadar;
  GalleryMotion izi son kart yerine oturana kadar uzatır), sonra sayfayla kayar. Katman sayfa içeriğinin altındadır
  (-z-10, main isolate): halkadaki kartlar hep yerine oturmuş kartların düzleminin arkasında kalır, oturan kart da
  halka kartlarının önünde görünür.

  Kartlar her ekran genişliğinde ızgaradaki kartla aynı boyuttadır (--ring-col x --ring-img-h, ızgaranın
  sütun hesabı; container: bu katman = sayfa genişliği). Halkadaki küçülme perspektifle yapılır: halka
  ekranda --ring-t genişliğinde görünecek kadar geriye itilir (kamera uzaklığı her zaman yarıçapın 2.4 katı,
  yani perspektif etkisi her ekranda aynı).
  --ring-m: yarıçap (kart genişliği cinsinden), --ring-pitch: yukarıdan bakış açısı, --ring-tilt: yatıklık,
  --ring-shift: halkayı alanda dikeyde ortalamak için yukarı kaydırma, --ring-text: yazıyı ön ve arka sıra
  arasındaki boşluğun ortasına indirme (ikisi de --ring-t'nin oranı).

  Responsive stiller: styles/responsive/*.css (gallery-ring*)
*/

// Kart açıları: 9 kart 40° arayla; ilk kart önde ortada, sıradakiler sağa doğru dizilir
const ANGLES = [
  "[--ring-a:0deg]",
  "[--ring-a:40deg]",
  "[--ring-a:80deg]",
  "[--ring-a:120deg]",
  "[--ring-a:160deg]",
  "[--ring-a:200deg]",
  "[--ring-a:240deg]",
  "[--ring-a:280deg]",
  "[--ring-a:320deg]",
];

/*
  Her kartın iki yüzü var (ikisinde de aynı görsel, arka yüz kendi ekseninde 180° çevrik). Tarayıcı her karede
  kameraya dönük yüzü gösterir, diğerini gizler (backface-hidden): halka dönerken arkaya geçen görseller de ters
  değil, düz görünür (SS'deki gibi). Yüz değişimi kart kameraya tam yan durduğu anda olur, görünmez.
*/
const FACE = "absolute inset-0 overflow-hidden rounded-[1.875rem] backface-hidden";

export default function GalleryRing() {
  return (
    <div
      aria-hidden="true"
      className="gallery-ring__track pointer-events-none absolute inset-x-0 top-0 -z-10 hidden h-[calc(100svh+var(--gallery-pin))] js:block"
    >
      <div className="gallery-ring sticky top-0 h-svh @container [--ring-col:calc((min(100cqw-5rem,max(93.75rem,100cqw-26.25rem))-13.125rem)/3)] [--ring-img-h:max(19.895625rem,var(--ring-col)*318.33/430)] [--ring-m:2.2] [--ring-r:calc(var(--ring-col)*var(--ring-m))] [--ring-t:min(74cqw,(100svh-5.1875rem)*1.3)] [--ring-pitch:-22deg] [--ring-tilt:-4deg] [--ring-shift:0.115] [--ring-text:0.05]">
        {/* Header'ın altında kalan alan; yanlara taşan kartlar kesilir (yatay kaydırma oluşmaz) */}
        <div className="gallery-ring__stage absolute inset-x-0 top-20.75 bottom-0 overflow-clip">
          {/*
            Halkanın kendisi (ön sıra aşağıda, arka sıra yukarıda) alanda dikeyde ortalanır: halka merkezi
            alanın ortasından biraz yukarıda kalır.
          */}
          <div className="gallery-ring__frame absolute inset-0 -translate-y-[calc(var(--ring-t)*var(--ring-shift))] perspective-[calc(var(--ring-t)*1.2)]">
            {/* Halkaya hafif yukarıdan bakılır ve halka hafif yatıktır (sağ taraf yukarıda) */}
            <div className="gallery-ring__tilt absolute inset-0 transform-3d transform-[translateZ(calc(var(--ring-t)*1.2-var(--ring-r)*2.4))_rotateZ(var(--ring-tilt))_rotateX(var(--ring-pitch))]">
              {/* Halka kendi dikey ekseni etrafında sonsuz döner (animate-ring-spin, globals.css); GALLERY sabit kalır */}
              <div className="gallery-ring__spin absolute inset-0 animate-ring-spin transform-3d">
                {ARRANGEMENTS.map(({ title, src }, i) => (
                  <div
                    key={title}
                    className={`gallery-ring__card absolute inset-0 m-auto h-(--ring-img-h) w-(--ring-col) transform-3d transform-[rotateY(var(--ring-a))_translateZ(var(--ring-r))] ${ANGLES[i]}`}
                  >
                    <div className={FACE}>
                      <Image
                        src={src}
                        alt=""
                        fill
                        sizes={seasonalImageSizes(i)}
                        loading="eager"
                        className="object-cover"
                      />
                    </div>
                    <div className={`${FACE} rotate-y-180`}>
                      <Image
                        src={src}
                        alt=""
                        fill
                        sizes={seasonalImageSizes(i)}
                        loading="eager"
                        className="object-cover"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Sayfa başlığıyla aynı stil ve boyut; ön ve arka sıra arasındaki boşluğun ortasında */}
            <div className="absolute inset-0 flex translate-y-[calc(var(--ring-t)*var(--ring-text))] items-center justify-center">
              <p className="gallery-ring__title text-h1 font-bold tracking-[-0.02em] text-heading uppercase">Gallery</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
