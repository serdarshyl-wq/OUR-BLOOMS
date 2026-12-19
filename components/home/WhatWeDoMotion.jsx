"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { isIntroRunning, onIntroHeroReveal } from "./introState";

gsap.registerPlugin(ScrollTrigger);

// Her eleman, üstü ekranın bu noktasına gelince bir kez oynar
const START = "90%";

const RISE_DURATION = 0.8; // numara ve yazılar kendi kutularının altından gelir
const GROW_DURATION = 0.8; // görsel ortasından büyüyerek açılır

/*
  What We Do listesi hareketleri: her hizmette numara, görsel, başlık ve açıklama scroll'da sırası
  gelince (kendisi ekrana girince) açılır. Numara ve yazılar kendi kutularının altından gelir,
  görsel ortasından büyür.
  Bölümü bulmak için görünmez bir işaret elemanı bırakır (bölümün içindedir).
*/
export default function WhatWeDoMotion() {
  const markerRef = useRef(null);
  const contextRef = useRef(null);
  const itemsRef = useRef([]);

  // Başlangıç durumları ilk çizimden önce kurulur
  useLayoutEffect(() => {
    const list = markerRef.current.parentElement.querySelector(".wwd__list");

    const ctx = gsap.context(() => {
      itemsRef.current = [...list.children].flatMap((item) => {
        const rises = [...item.querySelectorAll(".wwd__rise")].map((box) => {
          const inner = box.querySelector(".wwd__rise-inner");
          gsap.set(inner, { yPercent: 100 });
          const timeline = gsap
            .timeline({ paused: true })
            .to(inner, { yPercent: 0, duration: RISE_DURATION, ease: "power3.out" })
            .set(inner, { clearProps: "transform" });
          return { trigger: box, timeline };
        });

        const media = item.querySelector(".wwd__media");
        gsap.set(media, { scale: 0 });
        const timeline = gsap
          .timeline({ paused: true })
          .to(media, { scale: 1, duration: GROW_DURATION, ease: "power3.out" })
          .set(media, { clearProps: "transform" });
        // Görsel girişte ölçeklendiği için ölçüsü dönüşümden etkilenir: tetikleyici hizmetin kendisidir,
        // görselin hizmet içindeki yerleşim konumu kadar kaydırılır
        const mediaEntry = { trigger: item, offset: () => media.offsetTop - item.offsetTop, timeline };

        return [rises[0], mediaEntry, ...rises.slice(1)];
      });
    });
    contextRef.current = ctx;

    return () => {
      ctx.revert();
      contextRef.current = null;
      itemsRef.current = [];
    };
  }, []);

  // Her eleman ekrana girince oynar; intro sürüyorsa intro'nun geçişi başlayana kadar beklenir
  useEffect(() => {
    const ctx = contextRef.current;
    const start = () =>
      ctx.add(() => {
        itemsRef.current.forEach(({ trigger, offset, timeline }) => {
          ScrollTrigger.create({
            trigger,
            start: offset ? () => `top+=${offset()} ${START}` : `top ${START}`,
            once: true,
            onEnter: () => timeline.play(),
          });
        });
      });
    if (isIntroRunning()) return onIntroHeroReveal(start);
    start();
  }, []);

  return <span ref={markerRef} hidden />;
}
