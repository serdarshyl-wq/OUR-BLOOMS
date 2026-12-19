"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { isIntroRunning, onIntroHeroReveal } from "./introState";

gsap.registerPlugin(ScrollTrigger);

/*
  Parallax: görseller kartlarının içinde, sayfanın kaydığı mesafenin bu oranı kadar yukarı kayar
  (hero'nun dörtte biri). Kart ekranın ortasındayken kayma sıfırdır.
  Kayma, en kısa görsel payını aşmaz (çok uzun ekranlarda hız bu yüzden biraz düşebilir);
  bütün görseller birlikte aynı miktarda kayar.
*/
const PARALLAX_SPEED = 0.075;

// Giriş: kartlar bölüme gelince hep birlikte ortadan büyüyerek açılır (bir kez)
const GROW_DURATION = 0.8;

/*
  Carousel hareketleri: kart girişi ve görsellerin parallax'ı.
  Bölümü bulmak için görünmez bir işaret elemanı bırakır (bölümün içindedir).
*/
export default function CarouselMotion() {
  const markerRef = useRef(null);
  const contextRef = useRef(null);
  const entranceRef = useRef(null);

  // Başlangıç durumları ilk çizimden önce kurulur
  useLayoutEffect(() => {
    const section = markerRef.current.parentElement;
    const cards = section.querySelectorAll(".carousel__card");
    const medias = section.querySelectorAll(".carousel__media");
    const firstCard = cards[0];

    // Kayma miktarı: kart ekrana girerken +amplitude, ekrandan çıkarken -amplitude
    const amplitude = () => {
      const cardHeight = firstCard.offsetHeight;
      const wanted = (PARALLAX_SPEED * (window.innerHeight + cardHeight)) / 2;
      const room = Math.min(
        ...[...medias].map((media) => {
          const above = -media.offsetTop;
          const below = media.offsetTop + media.offsetHeight - cardHeight;
          return Math.min(above, below);
        }),
      );
      return Math.min(wanted, room);
    };

    const ctx = gsap.context(() => {
      /*
        Parallax: kartlar aynı satırda olduğu için tek tetikleyici yeter (kart ekrana girer → çıkar).
        Tetikleyici bölümdür, kartın bölüm içindeki yerleşim konumu kadar kaydırılır: kartın kendisi
        girişte ölçeklendiği için ölçüsü dönüşümden etkilenir, bölümünki etkilenmez.
      */
      const cardOffset = () => firstCard.offsetTop - section.offsetTop;
      gsap.fromTo(
        medias,
        { y: () => amplitude() },
        {
          y: () => -amplitude(),
          ease: "none",
          scrollTrigger: {
            trigger: section,
            start: () => `top+=${cardOffset()} bottom`,
            end: () => `top+=${cardOffset() + firstCard.offsetHeight} top`,
            scrub: true,
            invalidateOnRefresh: true,
          },
        },
      );

      // Giriş öncesi: kartlar ortada sıfır boyutta
      gsap.set(cards, { scale: 0 });

      entranceRef.current = gsap
        .timeline({ paused: true })
        .to(cards, { scale: 1, duration: GROW_DURATION, ease: "power3.out" })
        .set(cards, { clearProps: "transform" });
    });
    contextRef.current = ctx;

    return () => {
      ctx.revert();
      contextRef.current = null;
      entranceRef.current = null;
    };
  }, []);

  // Giriş bölüme gelince oynar; intro sürüyorsa intro'nun geçişi başlayana kadar beklenir
  useEffect(() => {
    const ctx = contextRef.current;
    const section = markerRef.current.parentElement;
    const start = () =>
      ctx.add(() => {
        ScrollTrigger.create({
          trigger: section,
          start: "top 90%",
          once: true,
          onEnter: () => entranceRef.current?.play(),
        });
      });
    if (isIntroRunning()) return onIntroHeroReveal(start);
    start();
  }, []);

  return <span ref={markerRef} hidden />;
}
