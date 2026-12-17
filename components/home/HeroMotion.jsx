"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { isIntroRunning, onIntroHeroReveal } from "./introState";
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
const LINE_DURATION = 0.8; // ince daire çizgisi tepeden saat yönünde kendini çizer
const SHAPE_AT = 0.75; // çizgi kapanırken daire dolar ve tırtıklar oluşur
const SHAPE_DURATION = 0.6;
const FILL_DURATION = 0.3; // dolgu belirir, çizgi dolgunun içinde kaybolur
const TEXT_AT = 1; // yazı, yıldız dolarken kutusunun altından gelir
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
    const line = hero.querySelector(".hero__star-line");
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

      // Giriş öncesi: yıldız daire halinde ve gizli, yazı kutusunun altında
      gsap.set(shape, { opacity: 0, attr: { d: STAR_CIRCLE_PATH } });
      gsap.set(badgeInner, { yPercent: 100 });

      /*
        Giriş:
        1. İnce daire çizgisi tepeden saat yönünde kendini çizer
        2. Daire dolar, kenarından tırtıklar çıkarak yıldız oluşur (çizgi de aynı şekli alıp dolguda kaybolur)
        3. Yazı kutusunun altından gelir
      */
      const morph = { progress: 0 };
      const renderMorph = () => {
        const d = starMorphPath(morph.progress);
        shape.setAttribute("d", d);
        line.setAttribute("d", d);
      };

      entranceRef.current = gsap
        .timeline({ paused: true })
        .set(line, { opacity: 1, immediateRender: false }, 0)
        .to(line, { attr: { "stroke-dashoffset": 0 }, duration: LINE_DURATION, ease: "power2.inOut" }, 0)
        .to(shape, { opacity: 1, duration: FILL_DURATION, ease: "power1.out" }, SHAPE_AT)
        .to(line, { opacity: 0, duration: FILL_DURATION, ease: "power1.in" }, SHAPE_AT)
        .to(morph, { progress: 1, duration: SHAPE_DURATION, ease: "power3.out", onUpdate: renderMorph }, SHAPE_AT)
        .set(shape, { attr: { d: STAR_PATH } }, SHAPE_AT + SHAPE_DURATION) // statik yıldızın birebir çizimi
        .to(badgeInner, { yPercent: 0, duration: TEXT_DURATION, ease: "power3.out" }, TEXT_AT)
        .set(badgeInner, { clearProps: "transform" });
    });

    return () => {
      ctx.revert();
      entranceRef.current = null;
      shape.setAttribute("d", STAR_PATH);
      line.setAttribute("d", STAR_CIRCLE_PATH);
    };
  }, []);

  // Intro oynuyorsa rozet girişi intro'nun işaretiyle (görsel açılırken) başlar, yoksa hemen
  useEffect(() => {
    const play = () => entranceRef.current?.play();
    if (isIntroRunning()) return onIntroHeroReveal(play);
    play();
  }, []);

  return null;
}
