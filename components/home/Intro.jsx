"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useLenis } from "lenis/react";
import {
  INTRO_VIEWBOX,
  INTRO_INK_TOP,
  INTRO_INK_BOTTOM,
  INTRO_TEXT_PATH,
} from "./introPath";

// ---------- Sıvı ----------

// Dalga (viewBox birimi, 1em = 1000): dalga boyu ve genliği
const WAVE_LENGTH = 1000;
const WAVE_AMPLITUDE = 35;

// Dalga yatayda bir dalga boyu kaydıkça kesintisiz döner; bu yüzden metinden 2 dalga boyu uzun
const WAVE_COUNT = Math.ceil(INTRO_VIEWBOX.width / WAVE_LENGTH) + 2;
const WAVE_DEPTH = INTRO_VIEWBOX.height + 100;
const WAVE_PATH =
  "M0 0" +
  `q${WAVE_LENGTH / 4} ${-2 * WAVE_AMPLITUDE} ${WAVE_LENGTH / 2} 0t${WAVE_LENGTH / 2} 0`.repeat(WAVE_COUNT) +
  `V${WAVE_DEPTH}H0Z`;

/*
  Sıvı yüzeyinin başlangıç ve bitiş konumu: dalga tepesi harflerin altına değdiğinde boş,
  dalga çukuru harflerin üstüne ulaştığında dolu. Böylece dolumun tamamı harflerin içinde görünür.
*/
const LIQUID_EMPTY = INTRO_INK_BOTTOM + WAVE_AMPLITUDE;
const LIQUID_FULL = INTRO_INK_TOP - WAVE_AMPLITUDE;

// ---------- Dolum zamanlaması ----------

const FILL_DURATION = 2;

/*
  Loading eğrisi: hız profili integre edilerek kurulur.
  Hız hiçbir yerde sıfıra inmez; iki noktada (%30 ve %67 zaman) belirgin şekilde yavaşlar
  (hafif durağanlık), başta ve sonda yumuşak girer / çıkar.
*/
const FILL_EASE = (() => {
  const SAMPLES = 400;
  const slow = (t, at, width) => 1 - 0.82 * Math.exp(-(((t - at) / width) ** 2));
  const speed = (t) => (0.45 + 0.55 * Math.sin(Math.PI * t)) * slow(t, 0.3, 0.055) * slow(t, 0.67, 0.055);
  const table = [0];
  for (let i = 1; i <= SAMPLES; i++) {
    table.push(table[i - 1] + speed((i - 0.5) / SAMPLES));
  }
  const total = table[SAMPLES];
  return (t) => {
    const x = Math.min(Math.max(t, 0), 1) * SAMPLES;
    const i = Math.min(Math.floor(x), SAMPLES - 1);
    return (table[i] + (table[i + 1] - table[i]) * (x - i)) / total;
  };
})();

// ---------- Sayaç ----------

const PLACES = [100, 10, 1];
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

// Sayaç 0'dayken her rakamın şeritteki ilk konumu (JS yüklenmeden önce sadece 0 görünür)
const DIGIT_START = [
  "",
  "transform-[translateY(100%)]",
  "transform-[translateY(200%)]",
  "transform-[translateY(300%)]",
  "transform-[translateY(400%)]",
  "transform-[translateY(500%)]",
  "transform-[translateY(-400%)]",
  "transform-[translateY(-300%)]",
  "transform-[translateY(-200%)]",
  "transform-[translateY(-100%)]",
];

export default function Intro() {
  const liquidRef = useRef(null);
  const waveRef = useRef(null);
  const columnRefs = useRef([]);
  const lenis = useLenis();

  // Intro sürerken sayfa kaydırılmaz
  useEffect(() => {
    if (!lenis || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    lenis.stop();
    return () => lenis.start();
  }, [lenis]);

  useEffect(() => {
    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      // Dalgalanma: yüzey yatayda sürekli akar
      const flow = gsap.to(waveRef.current, {
        x: -WAVE_LENGTH,
        duration: 1.6,
        ease: "none",
        repeat: -1,
      });

      /*
        Kayan rakamlı sayaç (odometre): her basamak 0-9 rakamlarından oluşan bir şerit.
        Basamağın konumu hedef değere yumuşak yavaşlamayla kayar (quickTo); 9'dan 0'a geçişte
        rakamlar dairesel dizildiği için geri sarmadan ileri akar.
      */
      const columns = columnRefs.current.map((column, index) => {
        const digits = [...column.children];
        const setters = digits.map((digit) => gsap.quickSetter(digit, "yPercent"));
        gsap.set(digits, { y: 0 });

        const state = { position: 0 };
        const render = () => {
          const current = state.position % 10;
          setters.forEach((set, n) => {
            let offset = (10 + n - current) % 10;
            if (offset > 5) offset -= 10;
            set(offset * 100);
          });
        };
        render();

        return {
          column,
          place: PLACES[index],
          leading: PLACES[index] > 1,
          shown: false,
          moveTo: gsap.quickTo(state, "position", {
            duration: 0.3,
            ease: "power3.out",
            onUpdate: render,
          }),
        };
      });

      const setLiquid = gsap.quickSetter(liquidRef.current, "y");
      setLiquid(LIQUID_EMPTY);

      // Dolum (loading): sıvı alttan üste yükselir, sayaç aynı ilerlemeyle sayar
      const progress = { value: 0 };
      const fill = gsap.to(progress, {
        paused: true,
        value: 1,
        duration: FILL_DURATION,
        ease: FILL_EASE,
        onUpdate: () => {
          setLiquid(LIQUID_EMPTY + (LIQUID_FULL - LIQUID_EMPTY) * progress.value);

          const count = Math.round(progress.value * 100);
          columns.forEach((item) => {
            const target = Math.floor(count / item.place);
            item.moveTo(target);
            // Baştaki sıfırlar gösterilmez: basamak ilk kez dolunca belirir
            if (item.leading && !item.shown && target > 0) {
              item.shown = true;
              gsap.to(item.column, { opacity: 1, duration: 0.3 });
            }
          });
        },
        onComplete: () => flow.kill(),
      });

      /*
        Sayfa açılırken (hydration, ilk çizim) birkaç kare uzun sürebilir; dolum o sırada başlarsa
        ileri atlar. Bu yüzden art arda akıcı kareler gelince başlar (en fazla 1.5 sn bekler).
        Kare süresi sınırı 40ms: Safari pil tasarrufundaki 30fps'te de (33ms) akıcı sayılır.
      */
      let waited = 0;
      let smoothFrames = 0;
      const waitForSmoothFrames = (time, deltaTime) => {
        waited += deltaTime;
        smoothFrames = deltaTime < 40 ? smoothFrames + 1 : 0;
        if (smoothFrames >= 3 || waited > 1500) {
          gsap.ticker.remove(waitForSmoothFrames);
          fill.play();
        }
      };
      gsap.ticker.add(waitForSmoothFrames);

      return () => gsap.ticker.remove(waitForSmoothFrames);
    });

    return () => mm.revert();
  }, []);

  return (
    <div
      aria-hidden="true"
      className="intro fixed inset-0 z-60 flex items-center justify-center bg-background px-5 motion-reduce:hidden"
    >
      <svg
        viewBox={`0 0 ${INTRO_VIEWBOX.width} ${INTRO_VIEWBOX.height}`}
        className="intro__logo w-full overflow-visible"
      >
        <defs>
          <clipPath id="intro-text">
            <path d={INTRO_TEXT_PATH} />
          </clipPath>
        </defs>

        {/* Sıvı: sadece harflerin içinde görünür */}
        <g clipPath="url(#intro-text)" className="fill-logo">
          <g ref={liquidRef} transform={`translate(0 ${LIQUID_EMPTY})`}>
            <path ref={waveRef} d={WAVE_PATH} />
          </g>
        </g>

        {/* İnce kontur */}
        <path
          d={INTRO_TEXT_PATH}
          vectorEffect="non-scaling-stroke"
          className="fill-none stroke-logo stroke-1"
        />
      </svg>

      {/* Sayaç (sağ alt) */}
      <p className="intro__counter absolute right-5 bottom-5 flex text-counter font-bold text-logo">
        {PLACES.map((place, index) => (
          <span
            key={place}
            ref={(element) => {
              columnRefs.current[index] = element;
            }}
            className={`inline-grid overflow-hidden ${place > 1 ? "opacity-0" : ""}`}
          >
            {DIGITS.map((digit) => (
              <span key={digit} className={`col-start-1 row-start-1 text-center ${DIGIT_START[digit]}`}>
                {digit}
              </span>
            ))}
          </span>
        ))}
      </p>
    </div>
  );
}
