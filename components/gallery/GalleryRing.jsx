import Image from "next/image";
import { ARRANGEMENTS, seasonalImageSizes } from "@/components/gallery/SeasonalArrangements";

/*
  Galeri halkası: Seasonal Arrangements'ın 9 görseli, ilk ekranda bir çembere dizilir; ortada GALLERY yazar.
  Sadece CSS (3D transform): sayfa açılır açılmaz ilk çizimde hazırdır. JS kapalıyken gösterilmez
  (pending:, globals.css), sayfanın statik görünümü (başlık + ızgara) aynen kalır.

  Kartlar her ekran genişliğinde ızgaradaki kartla aynı boyuttadır (--ring-col x --ring-img-h, ızgaranın
  sütun hesabı; container: bu katman = sayfa genişliği). Halkadaki küçülme perspektifle yapılır: halka
  ekranda --ring-t genişliğinde görünecek kadar geriye itilir (kamera uzaklığı her zaman yarıçapın 2.4 katı,
  yani perspektif etkisi her ekranda aynı).
  --ring-m: yarıçap (kart genişliği cinsinden), --ring-pitch: yukarıdan bakış açısı,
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
  Kameradan bakınca arka yüzü görünen kartlar (açı 65°'ten büyük: cos(açı) < yarıçap / kamera uzaklığı = 1 / 2.4)
  kendi dikey ekseninde çevrilir: arkadaki görseller de ters değil, düz görünür (SS'deki gibi).
*/
const FRONT = "transform-[rotateY(var(--ring-a))_translateZ(var(--ring-r))]";
const BACK = "transform-[rotateY(var(--ring-a))_translateZ(var(--ring-r))_rotateY(180deg)]";
const isBack = (i) => Math.cos((i * 40 * Math.PI) / 180) < 1 / 2.4;

export default function GalleryRing() {
  return (
    <div
      aria-hidden="true"
      className="gallery-ring pointer-events-none absolute inset-x-0 top-0 hidden h-svh @container pending:block [--ring-col:calc((min(100cqw-5rem,max(93.75rem,100cqw-26.25rem))-13.125rem)/3)] [--ring-img-h:max(19.895625rem,var(--ring-col)*318.33/430)] [--ring-m:2.2] [--ring-r:calc(var(--ring-col)*var(--ring-m))] [--ring-t:min(74cqw,(100svh-5.1875rem)*1.3)] [--ring-pitch:-22deg] [--ring-shift:0.115] [--ring-text:0.05]"
    >
      {/* Header'ın altında kalan alan; yanlara taşan kartlar kesilir (yatay kaydırma oluşmaz) */}
      <div className="gallery-ring__stage absolute inset-x-0 top-20.75 bottom-0 overflow-clip">
        {/*
          Halkanın kendisi (ön sıra aşağıda, arka sıra yukarıda) alanda dikeyde ortalanır: halka merkezi
          alanın ortasından biraz yukarıda kalır.
        */}
        <div className="absolute inset-0 -translate-y-[calc(var(--ring-t)*var(--ring-shift))] perspective-[calc(var(--ring-t)*1.2)]">
          {/* Halkaya hafif yukarıdan bakılır ve halka hafif yatıktır (sağ taraf yukarıda) */}
          <div className="absolute inset-0 transform-3d transform-[translateZ(calc(var(--ring-t)*1.2-var(--ring-r)*2.4))_rotateZ(-4deg)_rotateX(var(--ring-pitch))]">
            {ARRANGEMENTS.map(({ title, src }, i) => (
              <div
                key={title}
                className={`gallery-ring__card absolute inset-0 m-auto h-(--ring-img-h) w-(--ring-col) overflow-hidden rounded-[1.875rem] ${ANGLES[i]} ${isBack(i) ? BACK : FRONT}`}
              >
                <Image src={src} alt="" fill sizes={seasonalImageSizes(i)} loading="eager" className="object-cover" />
              </div>
            ))}
          </div>

          {/* Sayfa başlığıyla aynı stil ve boyut; ön ve arka sıra arasındaki boşluğun ortasında */}
          <div className="absolute inset-0 flex translate-y-[calc(var(--ring-t)*var(--ring-text))] items-center justify-center">
            <p className="text-h1 font-bold tracking-[-0.02em] text-heading uppercase">Gallery</p>
          </div>
        </div>
      </div>
    </div>
  );
}
