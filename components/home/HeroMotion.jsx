"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { isIntroRunning, onIntroHeroReveal } from "./introState";
import { STAR_CENTER } from "./heroStar";

gsap.registerPlugin(ScrollTrigger);

// Parallax: görsel çerçevenin üstünde ve altında çerçeve yüksekliğinin %10'u kadar uzun; bu kadar kayar
const PARALLAX = 0.1;

// Scroll'da yıldızın dönüşü: hero'nun başından rozet ekrandan çıkana kadar toplam açı
const STAR_SPIN = 90;

// Rozet girişi
const SWEEP_DURATION = 1.1; // yıldız tepeden saat yönünde çizilir
const SWEEP_EASE = "power2.inOut"; // simetrik: yarı sürede yarım tur
const TEXT_AT = 0.8; // yazı, yıldız büyük ölçüde çizilince kutusunun altından gelir (çizilmemiş alanda görünmez)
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
    const rightHalf = hero.querySelector(".hero__star-half--right");
    const leftHalf = hero.querySelector(".hero__star-half--left");
    const rightPlane = hero.querySelector(".hero__star-sweep--right");
    const leftPlane = hero.querySelector(".hero__star-sweep--left");
    const badgeInner = hero.querySelector(".hero__badge-inner");

    // Çizim açısı (0-360): ilk yarıda sağ yarımın, ikinci yarıda sol yarımın düzlemi döner
    const sweep = { angle: 0 };
    const renderSweep = () => {
      rightPlane.setAttribute("transform", `rotate(${Math.min(sweep.angle, 180)} ${STAR_CENTER} ${STAR_CENTER})`);
      leftPlane.setAttribute("transform", `rotate(${Math.max(sweep.angle - 180, 0)} ${STAR_CENTER} ${STAR_CENTER})`);
    };
    renderSweep();

    const ctx = gsap.context(() => {
      // Parallax: sayfa kaydıkça görsel çerçevesinin içinde daha yavaş kayar (aşağı doğru telafi eder)
      gsap.to(media, {
        y: () => frame.offsetHeight * PARALLAX,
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

      // Giriş öncesi: yıldız ve yazı gizli
      gsap.set(shape, { opacity: 0 });
      gsap.set(badgeInner, { yPercent: 100 });

      /*
        Giriş: yıldız tepeden başlayıp saat yönünde çizilir, yazı kutusunun altından gelir.
        Çizim bitince iki yarım, statik yıldızla aynı karede yer değiştirir.
      */
      entranceRef.current = gsap
        .timeline({ paused: true })
        .set(rightHalf, { opacity: 1, immediateRender: false }, 0)
        .to(sweep, { angle: 360, duration: SWEEP_DURATION, ease: SWEEP_EASE, onUpdate: renderSweep }, 0)
        .set(leftHalf, { opacity: 1, immediateRender: false }, SWEEP_DURATION / 2)
        .set(shape, { opacity: 1, immediateRender: false }, SWEEP_DURATION)
        .set([rightHalf, leftHalf], { opacity: 0, immediateRender: false }, SWEEP_DURATION)
        .to(badgeInner, { yPercent: 0, duration: TEXT_DURATION, ease: "power3.out" }, TEXT_AT)
        .set(badgeInner, { clearProps: "transform" });
    });

    return () => {
      ctx.revert();
      entranceRef.current = null;
      rightPlane.removeAttribute("transform");
      leftPlane.removeAttribute("transform");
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
