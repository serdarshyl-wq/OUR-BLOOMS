"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { isIntroRunning, onIntroHeroReveal } from "./introState";

gsap.registerPlugin(ScrollTrigger);

/*
  Parallax: görsel kutusunun içinde, sayfanın kaydığı mesafenin bu oranı kadar yukarı kayar
  (hero 0.3). Kutu ekranın ortasındayken kayma sıfırdır (kadraj statik görünümle aynı).
  Kayma, görselin kutu dışında kalan payını aşmaz: pay az olan ekranlarda (mobil) hız düşer.
*/
const PARALLAX_SPEED = 0.1;

// Giriş: kutu, üstü ekranın %90'ına gelince ortasından büyüyerek açılır (bir kez)
const GROW_DURATION = 1;

/*
  Kutunun sayfadaki yerleşim konumu (dönüşümden bağımsız): kutu girişte ölçeklendiği için
  getBoundingClientRect yerine offsetTop zinciri kullanılır.
*/
function layoutTop(element) {
  let top = 0;
  for (let node = element; node; node = node.offsetParent) top += node.offsetTop;
  return top;
}

/*
  Büyük görsel (sümbül) hareketleri: giriş ve parallax.
  Kutuyu bulmak için görünmez bir işaret elemanı bırakır (kutunun içindedir).
*/
export default function FeatureImageMotion() {
  const markerRef = useRef(null);
  const contextRef = useRef(null);
  const entranceRef = useRef(null);

  // Başlangıç durumları ilk çizimden önce kurulur
  useLayoutEffect(() => {
    const box = markerRef.current.parentElement;
    const media = box.querySelector(".feature-image__media");

    // Kayma miktarı: kutu ekrana girerken +amplitude, ekrandan çıkarken -amplitude
    const amplitude = () => {
      const wanted = (PARALLAX_SPEED * (window.innerHeight + box.offsetHeight)) / 2;
      const room = Math.min(-media.offsetTop, media.offsetTop + media.offsetHeight - box.offsetHeight);
      return Math.min(wanted, room);
    };

    const ctx = gsap.context(() => {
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

      // Giriş öncesi: kutu ortada sıfır boyutta
      gsap.set(box, { scale: 0 });

      entranceRef.current = gsap
        .timeline({ paused: true })
        .to(box, { scale: 1, duration: GROW_DURATION, ease: "power3.out" })
        .set(box, { clearProps: "transform" });
    });
    contextRef.current = ctx;

    return () => {
      ctx.revert();
      contextRef.current = null;
      entranceRef.current = null;
    };
  }, []);

  // Giriş kutu ekrana girince oynar; intro sürüyorsa intro'nun geçişi başlayana kadar beklenir
  useEffect(() => {
    const ctx = contextRef.current;
    const box = markerRef.current.parentElement;
    const start = () =>
      ctx.add(() => {
        ScrollTrigger.create({
          start: () => layoutTop(box) - window.innerHeight * 0.9,
          once: true,
          onEnter: () => entranceRef.current?.play(),
        });
      });
    if (isIntroRunning()) return onIntroHeroReveal(start);
    start();
  }, []);

  return <span ref={markerRef} hidden />;
}
