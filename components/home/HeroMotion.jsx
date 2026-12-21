"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { isIntroRunning, onIntroHeroReveal } from "./introState";
import { isPageCovered, onPageReveal } from "../pageTransitionState";
import { STAR_PATH, STAR_CIRCLE_PATH, starMorphPath } from "./heroStar";

gsap.registerPlugin(ScrollTrigger);

/*
  Parallax: sayfa kaydıkça görsel çerçevesinin içinde yukarı kayar.
  Kayma, sayfanın kaydığı mesafenin bu oranı kadardır; görselin çerçeve altında kalan payını aşmaz
  (mobilde görsel yüksekliğe göre oturduğu için pay çerçevenin %10'u kadardır).
*/
const PARALLAX_SPEED = 0.3;

// Scroll'da yıldızın dönüşü: hero'nun başından rozet ekrandan çıkana kadar toplam açı
const STAR_SPIN = 90;

// Rozet girişi
const RISE_FROM = 120; // düz daire çerçevenin alt kenarının altından gelir (kendi boyunun %120'si aşağıdan)
const RISE_DURATION = 0.9;
const SHAPE_AT = 0.7; // daire yerine otururken kenarından tırtıklar oluşur
const SHAPE_DURATION = 0.6;
const TEXT_AT = 1; // yazı, tırtıklar oluşurken kutusunun altından gelir
const TEXT_DURATION = 0.8;

/*
  Hero hareketleri: görsel parallax, rozet girişi ve scroll'da rozetin dönüşü.
  Scroll'a bağlı hareketler sadece hero ekrandayken çalışır: görsel çerçeve, rozet ise kendisi
  ekranın üstünden çıkınca durur (scrub aralığı dışında hiçbir şey çizilmez).
*/
export default function HeroMotion() {
  const entranceRef = useRef(null);

  // Başlangıç durumları ilk çizimden önce kurulur (site içi geçişte rozet bir kare tam görünmesin)
  useLayoutEffect(() => {
    const hero = document.querySelector(".hero");
    const frame = hero.querySelector(".hero__frame");
    const media = hero.querySelector(".hero__media");
    const badge = hero.querySelector(".hero__badge");
    const star = hero.querySelector(".hero__star");
    const shape = hero.querySelector(".hero__star-shape");
    const badgeInner = hero.querySelector(".hero__badge-inner");

    const ctx = gsap.context(() => {
      // Parallax: görsel sayfadan hızlı, çerçevesinin içinde yukarı kayar
      gsap.to(media, {
        y: () => {
          const scrollDistance = frame.getBoundingClientRect().bottom + window.scrollY; // çerçeve ekranın üstünden çıkana kadar
          const room = media.offsetTop + media.offsetHeight - frame.offsetHeight; // görselin çerçeve altında kalan payı
          return -Math.min(scrollDistance * PARALLAX_SPEED, room);
        },
        ease: "none",
        scrollTrigger: {
          trigger: frame,
          start: 0,
          end: "bottom top",
          scrub: true,
          invalidateOnRefresh: true,
        },
      });

      // Yıldız scroll'a bağlı döner: aşağı kaydırınca saat yönünde, yukarı kaydırınca tersine
      gsap.to(star, {
        rotation: STAR_SPIN,
        ease: "none",
        scrollTrigger: {
          trigger: badge,
          start: 0,
          end: "bottom top",
          scrub: true,
        },
      });

      // Giriş öncesi: yıldız düz daire halinde, çerçevenin alt kenarının altında (çerçeve kırpar); yazı kutusunun altında
      gsap.set(shape, { attr: { d: STAR_CIRCLE_PATH } });
      gsap.set(star, { yPercent: RISE_FROM });
      gsap.set(badgeInner, { yPercent: 100 });

      /*
        Giriş:
        1. Düz tam daire alttan yukarı kayarak yerine gelir
        2. Yerine otururken kenarından tırtıklar çıkarak yıldız oluşur
        3. Yazı kutusunun altından gelir
      */
      const morph = { progress: 0 };
      const renderMorph = () => shape.setAttribute("d", starMorphPath(morph.progress));

      entranceRef.current = gsap
        .timeline({ paused: true })
        .to(star, { yPercent: 0, duration: RISE_DURATION, ease: "power3.out" }, 0)
        .to(morph, { progress: 1, duration: SHAPE_DURATION, ease: "power3.out", onUpdate: renderMorph }, SHAPE_AT)
        .set(shape, { attr: { d: STAR_PATH } }, SHAPE_AT + SHAPE_DURATION) // statik yıldızın birebir çizimi
        .to(badgeInner, { yPercent: 0, duration: TEXT_DURATION, ease: "power3.out" }, TEXT_AT)
        .set(badgeInner, { clearProps: "transform" });
    });

    return () => {
      ctx.revert();
      // Intro da aynı görseli ölçekler. İki efekt hangi sırayla kapanırsa
      // kapansın statik kadraj ve rozetin açısı geri gelsin.
      gsap.set([media, star], { clearProps: "transform,transformOrigin" });
      entranceRef.current = null;
      shape.setAttribute("d", STAR_PATH);
    };
  }, []);

  // Intro oynuyorsa rozet girişi intro'nun işaretiyle (görsel açılırken), sayfa geçişiyle gelindiyse
  // perde açılırken başlar; yoksa hemen
  useEffect(() => {
    const play = () => entranceRef.current?.play();
    if (isIntroRunning()) return onIntroHeroReveal(play);
    if (isPageCovered()) return onPageReveal(play);
    play();
  }, []);

  return null;
}
