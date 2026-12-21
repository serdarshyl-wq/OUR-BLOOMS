"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { isIntroRunning, onIntroHeroReveal } from "./introState";

gsap.registerPlugin(ScrollTrigger);

// Yazı reveal'ı: harfler bu opaklıktan tam opaklığa, scroll'a bağlı soldan sağa
const TEXT_START_OPACITY = 0.4;
const CHAR_STAGGER = 0.1; // her harf kendi süresinin (1) onda biri arayla başlar: ~10 harflik yumuşak geçiş

// Buton girişi (ekrana girince bir kez)
const GROW_DURATION = 0.6; // buton (dolgu) ortadan büyüyerek gelir
const LABEL_AT = 0.3; // yazı kendi kutusunun altından gelir
const LABEL_DURATION = 0.6;

/*
  CtaBlock hareketleri: üst etiket ve başlık harf harf, scroll'a bağlı soldan sağa belirginleşir;
  buton ekrana girince ortadan büyüyerek gelir, yazı kendi kutusunun altından gelir.
  Bölümü bulmak için görünmez bir işaret elemanı bırakır (bölümün içindedir).
*/
export default function CtaMotion() {
  const markerRef = useRef(null);
  const contextRef = useRef(null);
  const buttonTimelineRef = useRef(null);

  // Başlangıç durumları ilk çizimden önce kurulur
  useLayoutEffect(() => {
    const section = markerRef.current.parentElement;
    const inner = section.querySelector(".cta__inner");
    const chars = section.querySelectorAll(".cta__char");
    const button = section.querySelector(".button");
    const fill = button.querySelector(".button__fill");
    const label = button.querySelector(".button__label-inner");

    const ctx = gsap.context(() => {
      // Yazılar: 0.4 opaklıkta başlar, bölüm kaydıkça harfler sırayla (soldan sağa) tam opaklığa çıkar
      gsap.fromTo(
        chars,
        { opacity: TEXT_START_OPACITY },
        {
          opacity: 1,
          duration: 1,
          ease: "none",
          stagger: CHAR_STAGGER,
          scrollTrigger: {
            trigger: inner,
            start: "top 80%",
            end: "bottom 45%",
            scrub: true,
          },
        },
      );

      // Buton giriş öncesi: dolgu ortada sıfır boyutta, yazı kutusunun altında
      gsap.set(fill, { scale: 0 });
      gsap.set(label, { yPercent: 100 });

      buttonTimelineRef.current = gsap
        .timeline({ paused: true })
        .to(fill, { scale: 1, duration: GROW_DURATION, ease: "power3.out" }, 0)
        .to(label, { yPercent: 0, duration: LABEL_DURATION, ease: "power3.out" }, LABEL_AT)
        .set([fill, label], { clearProps: "transform" });
    });
    contextRef.current = ctx;

    return () => {
      ctx.revert();
      chars.forEach((char) => char.style.removeProperty("opacity"));
      contextRef.current = null;
      buttonTimelineRef.current = null;
    };
  }, []);

  // Buton girişi ekrana girince oynar; intro sürüyorsa intro'nun geçişi başlayana kadar beklenir
  useEffect(() => {
    const ctx = contextRef.current;
    const button = markerRef.current.parentElement.querySelector(".button");
    const start = () =>
      ctx.add(() => {
        ScrollTrigger.create({
          trigger: button,
          start: "top 90%",
          once: true,
          onEnter: () => buttonTimelineRef.current?.play(),
        });
      });
    if (isIntroRunning()) return onIntroHeroReveal(start);
    start();
  }, []);

  return <span ref={markerRef} hidden />;
}
