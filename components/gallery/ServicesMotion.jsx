"use client";

import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

// Mobilde görsel metnin altında. Her öğe kendi kutusu ekrana girince açılır.
function entrance(trigger) {
  return gsap.timeline({
    defaults: { duration: 0.85, ease: "power3.out" },
    // Tercih sayfanın altında değişirse ölçüm sırasında tetikleyicileri silme.
    // Tamamlanmış giriş geri kaydırmada yeniden oynamaz.
    scrollTrigger: { trigger, start: "top 90%", toggleActions: "play none none none" },
  });
}

function animateService(item) {
  const lineMask = item.querySelector(".services__line-mask");
  const lineFill = item.querySelector(".services__line-fill");
  // Maske sol kenarı %50'den 0'a, içindeki çizgi sağ kenarı %50'den %100'e taşır.
  entrance(item)
    .fromTo(lineMask, { xPercent: 50 }, { xPercent: 0 }, 0)
    .fromTo(lineFill, { xPercent: -100 }, { xPercent: 0 }, 0)
    .set([lineMask, lineFill], { clearProps: "transform" });

  const frame = item.querySelector(".services__image");
  const media = item.querySelector(".services__media");
  const mask = item.querySelector(".services__mask");
  const photo = item.querySelector(".services__photo");

  // Maske yükselirken ters hareket fotoğrafın kadrajını sabit tutar.
  entrance(frame)
    .fromTo(mask, { yPercent: 100 }, { yPercent: 0, duration: 1.1 }, 0)
    .fromTo(photo, { yPercent: -100 }, { yPercent: 0, duration: 1.1 }, 0)
    .set([mask, photo], { clearProps: "transform" });

  // İki yönde de mevcut taşma payını kullan. Yuvarlama için kenarda 1px bırak.
  const distance = () => Math.max(0, (media.offsetHeight - frame.offsetHeight) / 2 - 1);
  gsap.fromTo(
    media,
    { y: distance },
    {
      y: () => -distance(),
      ease: "none",
      scrollTrigger: {
        trigger: frame,
        start: "top bottom",
        end: "bottom top",
        scrub: true,
        invalidateOnRefresh: true,
      },
    },
  );
}

export default function ServicesMotion() {
  const marker = useRef(null);

  useLayoutEffect(() => {
    const section = marker.current.parentElement;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      section.querySelectorAll(".services__rise").forEach((text) => {
        entrance(text.parentElement)
          .fromTo(text, { yPercent: 100 }, { yPercent: 0 })
          .set(text, { clearProps: "transform" });
      });
      section.querySelectorAll(".services__item").forEach(animateService);
    });
    return () => media.revert();
  }, []);

  return <span ref={marker} hidden />;
}
