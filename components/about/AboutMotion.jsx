"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { isPageCovered, onPageReveal } from "../pageTransitionState";

gsap.registerPlugin(ScrollTrigger);

// Girişler: her eleman, üstü ekranın bu oranına gelince bir kez oynar
const START = 0.9;
// İlk ekranda görünenler (başlık, portre, isim) sayfa sırasıyla, bu arayla açılır (sn)
const FIRST_STAGGER = 0.12;
/*
  Sayfa geçişiyle gelindiyse perde alttan üste açılır ve sayfanın üstü (başlık) en son açılır. Girişler, açılış
  haberinden (onPageReveal) bu kadar sonra, perde ekrandan çıkmışken başlar: başlığın yükselişi perdenin
  altında kalmaz, temiz sayfada baştan sona görünür (sn).
*/
const REVEAL_WAIT = 0.5;

const RISE_DURATION = 0.8; // başlık, isim ve unvan kendi kutularının altından gelir
const MASK_DURATION = 1.1; // portre alttan üste açılır (sert kenarlı maske; görsel yerinde durur)
const GROW_DURATION = 0.8; // görseller ortalarından büyüyerek gelir (ana sayfa Carousel ile aynı)

// Buton girişi (ana sayfa CtaMotion ile aynı): dolgu ortadan büyür, yazı kendi kutusunun altından gelir
const BUTTON_GROW_DURATION = 0.6;
const BUTTON_LABEL_AT = 0.3;
const BUTTON_LABEL_DURATION = 0.6;

/*
  Parallax: görseller kutularının içinde, sayfanın kaydığı mesafenin bu oranı kadar yukarı kayar
  (ana sayfa Carousel ile aynı hafiflikte). Kutu ekranın ortasındayken kayma sıfırdır (kadraj statik
  görünümle aynı). Kayma, görselin kutu dışında kalan payını aşmaz: pay az olan ekranlarda hız düşer.
*/
const PARALLAX_SPEED = 0.075;

// Yazı reveal'ı (ana sayfa Who We Are ile aynı): harfler bu opaklıktan tam opaklığa, scroll'a bağlı soldan sağa
const TEXT_START_OPACITY = 0.4;
const CHAR_STAGGER = 0.1;

/*
  Elemanın sayfadaki yerleşim konumu (dönüşümden bağımsız): görseller girişte ölçeklendiği için
  getBoundingClientRect yerine offsetTop zinciri kullanılır.
*/
function layoutTop(element) {
  let top = 0;
  for (let node = element; node; node = node.offsetParent) top += node.offsetTop;
  return top;
}

/*
  About sayfası hareketleri:
  - Başlık, isim ve unvan kendi kutularının altından gelir; portre alttan üste açılır.
  - Büyük cümle ve paragraflar harf harf, scroll'a bağlı soldan sağa belirginleşir.
  - Görseller ortalarından büyüyerek gelir, içlerinde hafif parallax ile kayar.
  - Buton ana sayfadaki gibi gelir: dolgu ortadan büyür, yazı kendi kutusunun altından gelir.
  Sayfa geçişiyle gelindiyse girişler perde ekrandan çıkınca başlar; doğrudan açılışta ilk ekrandakiler
  (yazı blokları dahil) statik kalır.
  Sayfayı bulmak için görünmez bir işaret elemanı bırakır (main'in içindedir).
*/
export default function AboutMotion() {
  const markerRef = useRef(null);
  const contextRef = useRef(null);
  const entriesRef = useRef([]);

  // Başlangıç durumları ilk çizimden önce kurulur
  useLayoutEffect(() => {
    const page = markerRef.current.parentElement;
    // Sayfa geçişiyle mi gelindi (perde örtüyor), yoksa doğrudan açılış mı
    const covered = isPageCovered();
    const revealedChars = [];

    const ctx = gsap.context(() => {
      /*
        Yazı reveal'ı: her blok kendi aralığında (üstü ekranın %80'inden altı %45'ine gelene kadar) harfler sırayla
        TEXT_START_OPACITY'den tam opaklığa çıkar (her harf 1 birim sürer, CHAR_STAGGER arayla başlar; ana sayfa
        Who We Are ile aynı görünüm). Harf başına tween kurulmaz: opaklıklar tek bir ScrollTrigger'ın ilerlemesinden
        hesaplanır. Böylece kurulumda stil okunmaz (yüzlerce harfte okuma/yazma sırası sayfa geçişinde takılma
        yapıyordu) ve her karede sadece değişen harfler yazılır.
        Doğrudan açılışta ilk satırı ekranda olan blok statik kalır: sunucudan gelen sayfa onu tam opak çizdi,
        JS yüklenince sönmesi sıçrama olurdu.
      */
      page.querySelectorAll(".story__heading, .story__text").forEach((block) => {
        const chars = [...block.querySelectorAll(".story__char")];
        if (!covered && chars[0].getBoundingClientRect().top < window.innerHeight) return;

        const length = 1 + (chars.length - 1) * CHAR_STAGGER;
        const shown = chars.map(() => null);
        const render = (progress) => {
          const time = progress * length;
          chars.forEach((char, index) => {
            const local = Math.min(1, Math.max(0, time - index * CHAR_STAGGER));
            if (local === shown[index]) return;
            shown[index] = local;
            char.style.opacity = TEXT_START_OPACITY + (1 - TEXT_START_OPACITY) * local;
          });
        };
        const trigger = ScrollTrigger.create({
          trigger: block,
          start: "top 80%",
          end: "bottom 45%",
          onUpdate: (self) => render(self.progress),
          onRefresh: (self) => render(self.progress),
        });
        render(trigger.progress);
        revealedChars.push(...chars);
      });

      // Parallax: kutu ekrana girerken +amplitude, ekrandan çıkarken -amplitude
      page.querySelectorAll(".story__gallery-item, .story__wide").forEach((box) => {
        const media = box.querySelector(".story__media");
        const amplitude = () => {
          const wanted = (PARALLAX_SPEED * (window.innerHeight + box.offsetHeight)) / 2;
          const room = Math.min(-media.offsetTop, media.offsetTop + media.offsetHeight - box.offsetHeight);
          return Math.max(0, Math.min(wanted, room));
        };
        gsap.fromTo(
          media,
          { y: () => amplitude() },
          {
            y: () => -amplitude(),
            ease: "none",
            scrollTrigger: {
              start: () => layoutTop(box) - window.innerHeight, // kutunun üstü ekranın altında
              end: () => layoutTop(box) + box.offsetHeight, // kutunun altı ekranın üstünde
              scrub: true,
              invalidateOnRefresh: true,
            },
          },
        );
      });

      /*
        Doğrudan açılışta (sayfa geçişi yok) ilk ekrandakiler statik kalır: sunucudan gelen sayfa onları zaten
        görünür çizdi, JS yüklenince gizlenip yeniden gelmeleri sıçrama olurdu. Sayfa geçişiyle gelindiyse
        perde örttüğü için hepsi girişle gelir.
      */
      const staticLine = covered ? -Infinity : window.scrollY + window.innerHeight * START;

      // Giriş öncesi durum ve oynatılacak zaman çizelgesi
      const createEntry = (element) => {
        const timeline = gsap.timeline({ paused: true });

        if (element.classList.contains("story__button")) {
          // Dolgu ortada sıfır boyutta, yazı kutusunun altında
          const fill = element.querySelector(".button__fill");
          const label = element.querySelector(".button__label-inner");
          gsap.set(fill, { scale: 0 });
          gsap.set(label, { yPercent: 100 });
          timeline
            .to(fill, { scale: 1, duration: BUTTON_GROW_DURATION, ease: "power3.out" }, 0)
            .to(label, { yPercent: 0, duration: BUTTON_LABEL_DURATION, ease: "power3.out" }, BUTTON_LABEL_AT)
            .set([fill, label], { clearProps: "transform" });
        } else if (element.classList.contains("about__rise")) {
          // Yazı kutusunun altında
          const inner = element.querySelector(".about__rise-inner");
          gsap.set(inner, { yPercent: 100 });
          timeline
            .to(inner, { yPercent: 0, duration: RISE_DURATION, ease: "power3.out" })
            .set(inner, { clearProps: "transform" });
        } else if (element.classList.contains("story__portrait")) {
          // Maske görselin altında; görsel maskenin tersine kayarak yerinde durur (kenar düz bir çizgi olarak yükselir)
          const mask = element.querySelector(".story__portrait-mask");
          const media = element.querySelector(".story__portrait-media");
          gsap.set(mask, { yPercent: 100 });
          gsap.set(media, { yPercent: -100 });
          timeline
            .to([mask, media], { yPercent: 0, duration: MASK_DURATION, ease: "power3.out" })
            .set([mask, media], { clearProps: "transform" });
        } else {
          // Görsel kutusu ortada sıfır boyutta
          gsap.set(element, { scale: 0 });
          timeline
            .to(element, { scale: 1, duration: GROW_DURATION, ease: "power3.out" })
            .set(element, { clearProps: "transform" });
        }

        return { element, timeline };
      };

      // Girişler (sayfa sırasıyla)
      entriesRef.current = [
        ...page.querySelectorAll(
          ".about__rise, .story__portrait, .story__gallery-item, .story__wide, .story__button",
        ),
      ]
        .filter((element) => layoutTop(element) > staticLine)
        .map(createEntry);
    });
    contextRef.current = ctx;

    return () => {
      ctx.revert();
      revealedChars.forEach((char) => char.style.removeProperty("opacity"));
      contextRef.current = null;
      entriesRef.current = [];
    };
  }, []);

  /*
    Girişler perde ekrandan çıkınca (sayfa geçişiyle gelindiyse) ya da hemen başlar:
    ekranda (veya üstünde) olanlar sayfa sırasıyla arka arkaya açılır, diğerleri ekrana girince açılır.
  */
  useEffect(() => {
    const ctx = contextRef.current;
    const start = () =>
      ctx.add(() => {
        const line = window.scrollY + window.innerHeight * START;
        let order = 0;
        entriesRef.current.forEach(({ element, timeline }) => {
          if (layoutTop(element) <= line) {
            gsap.delayedCall(order++ * FIRST_STAGGER, () => timeline.play());
            return;
          }
          ScrollTrigger.create({
            start: () => layoutTop(element) - window.innerHeight * START,
            once: true,
            onEnter: () => timeline.play(),
          });
        });
      });
    if (isPageCovered()) return onPageReveal(() => ctx.add(() => gsap.delayedCall(REVEAL_WAIT, start)));
    start();
  }, []);

  return <span ref={markerRef} hidden />;
}
