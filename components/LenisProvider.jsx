"use client";

import { useEffect, useRef } from "react";
import { ReactLenis } from "lenis/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { monitorSafariFrames } from "./safariPower";

gsap.registerPlugin(ScrollTrigger);

export default function LenisProvider({ children }) {
  const lenisRef = useRef(null);

  useEffect(() => {
    // Lenis'i GSAP ticker'ı ile sür, böylece ScrollTrigger ile senkron kalır
    function update(time) {
      lenisRef.current?.lenis?.raf(time * 1000);
    }

    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);

    const lenis = lenisRef.current?.lenis;
    lenis?.on("scroll", ScrollTrigger.update);
    const stopMonitoring = monitorSafariFrames((limited) => {
      // Geçişlerin kaydırma kilidini koruyarak tekerleği tarayıcıya bırak.
      const instance = lenisRef.current?.lenis;
      if (instance) instance.options.smoothWheel = !limited;
    });

    return () => {
      stopMonitoring?.();
      gsap.ticker.remove(update);
      lenis?.off("scroll", ScrollTrigger.update);
    };
  }, []);

  return (
    <ReactLenis
      root
      ref={lenisRef}
      options={{
        autoRaf: false,
        lerp: 0.1,
        smoothWheel: true,
      }}
    >
      {children}
    </ReactLenis>
  );
}
