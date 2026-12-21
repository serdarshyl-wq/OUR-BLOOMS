"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useLenis } from "lenis/react";
import {
  shouldPlayIntro,
  isIntroFinished,
  setIntroRunning,
  markIntroFinished,
  emitIntroHeroReveal,
} from "./introState";
import {
  INTRO_VIEWBOX,
  INTRO_INK_TOP,
  INTRO_INK_BOTTOM,
  INTRO_TEXT_PATH,
  INTRO_GLYPHS,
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

// ---------- Hero'ya geçiş ----------

const OUTRO_DELAY = 0.25; // dolum bittikten sonra kısa bekleme
const OUTRO_DURATION = 1.4;
const OUTRO_EASE = "power4.inOut";

// Rozet girişi, geçiş başladıktan bu kadar sonra başlar (görsel açılırken)
const BADGE_REVEAL_AT = 0.7;

// Ne zaman oynar: introState.js

export default function Intro() {
  // Karar bileşen ömrü boyunca sabit kalır (hydration'da sunucuyla aynı: ana sayfa yüklemesi)
  const [play] = useState(shouldPlayIntro);
  const overlayRef = useRef(null);
  const backgroundRef = useRef(null);
  const logoRef = useRef(null);
  const liquidRef = useRef(null);
  const waveRef = useRef(null);
  const counterRef = useRef(null);
  const liquidLayerRef = useRef(null);
  const outlineRef = useRef(null);
  const solidRef = useRef(null);
  const glyphRefs = useRef([]);
  const columnRefs = useRef([]);
  const runningRef = useRef(false); // intro şu an oynuyor mu (kaydırma kilidi)
  const lenis = useLenis();
  const lenisRef = useRef(null);

  // Intro sürerken sayfa en üstte durur ve kaydırılmaz (Lenis intro başladıktan sonra hazır olabilir)
  useEffect(() => {
    lenisRef.current = lenis;
    if (!lenis || !runningRef.current) return;
    lenis.scrollTo(0, { immediate: true, force: true });
    lenis.stop();
  }, [lenis]);

  useEffect(() => {
    if (!play) return;

    /*
      Next.js site içi geçişte sayfayı gizleyip saklar; ana sayfaya dönünce bu efekt yeniden çalışır.
      Intro bu belgede zaten bittiyse tekrar oynamaz, katman gizli kalır.
    */
    if (isIntroFinished()) {
      gsap.set(overlayRef.current, { display: "none" });
      return;
    }

    const mm = gsap.matchMedia();

    // Tercih sonradan değişirse intro yeniden başlamasın veya sayfayı başa sarmasın.
    mm.add("(prefers-reduced-motion: reduce)", markIntroFinished);
    mm.add("(prefers-reduced-motion: no-preference)", (ctx) => {
      if (isIntroFinished()) {
        gsap.set(overlayRef.current, { display: "none" });
        return;
      }
      window.scrollTo(0, 0);

      runningRef.current = true;
      setIntroRunning(true);
      lenisRef.current?.scrollTo(0, { immediate: true, force: true });
      lenisRef.current?.stop();

      // Geçişte gelecek öğeler intro'nun arkasında başlangıç konumlarına alınır
      const header = document.querySelector(".header");
      const headerLineLeft = document.querySelector(".header__line-fill--left");
      const headerLineRight = document.querySelector(".header__line-fill--right");
      const heroTitle = document.querySelector(".hero__title");
      const heroReveal = document.querySelector(".hero__reveal");
      const heroRevealInner = document.querySelector(".hero__reveal-inner");
      const heroMedia = document.querySelector(".hero__media");
      const pageElements = [header, headerLineLeft, headerLineRight, heroTitle, heroReveal, heroRevealInner, heroMedia];

      gsap.set(header, { y: -header.offsetHeight });
      // Çizgi ortadan iki yana açılır: yarımlar ölçeklenmez (ince çizgi kesikli çizilir), kutularına merkez tarafından kayarak girer
      gsap.set(headerLineLeft, { xPercent: 100 });
      gsap.set(headerLineRight, { xPercent: -100 });
      gsap.set(heroTitle, { opacity: 0 });
      gsap.set(heroReveal, { yPercent: 100 });
      gsap.set(heroRevealInner, { yPercent: -100 });
      // Görsel kutusu çerçeveden uzun (parallax): hafif büyüklük çerçevenin ortasından verilir
      gsap.set(heroMedia, {
        scale: 1.15,
        transformOrigin: `50% ${heroReveal.offsetHeight / 2 - heroMedia.offsetTop}px`,
      });

      const finish = () => {
        markIntroFinished();
        runningRef.current = false;
        gsap.set(overlayRef.current, { display: "none" });
        gsap.set(pageElements, { clearProps: "transform,transformOrigin,opacity" });
        lenisRef.current?.start();
      };

      /*
        Geçiş (hepsi aynı anda başlar):
        - Logo hero başlığının yerine uçar ve oturur (konum + ölçek, ölçüm o anki yerleşimden)
        - Hero görseli alttan açılarak gelir, görsel hafif büyükten yerine oturur
        - Navbar üstten iner, alt çizgisi ortadan sağa ve sola eşit uzayarak açılır
        - Sayaç kendi kutusunun altına iner; beyaz zemin söner
        - Görsel açılırken rozet girişi başlar (HeroMotion)
        - Sonda logo ile hero başlığı yer değiştirir (desktop'ta birebir aynı çizim)
      */
      const playOutro = () => {
        const from = logoRef.current.getBoundingClientRect();
        const to = heroTitle.getBoundingClientRect();

        /*
          Hero başlığındaki her harfin gerçek yeri ölçülür (yatay başlangıç, taban çizgisi, font boyutu).
          Mobil / tablette harf aralığı, ® boyutu ve aradaki boşluk farklı olduğundan harfler
          uçuş sırasında bu yerlere gider; logo, başlıkla birebir aynı çizime oturur.
        */
        const targets = [];
        let unit = 0; // varışta 1 viewBox biriminin piksel karşılığı (1em = 1000)
        [...heroTitle.children].forEach((span) => {
          const text = span.firstChild;
          const fontSize = parseFloat(getComputedStyle(span).fontSize);
          if (!unit) unit = fontSize / 1000;
          const probe = document.createElement("span");
          probe.className = "inline-block size-0";
          span.appendChild(probe);
          const baseline = probe.getBoundingClientRect().top;
          probe.remove();
          for (let i = 0; i < text.length; i++) {
            if (!text.data[i].trim()) continue;
            const range = document.createRange();
            range.setStart(text, i);
            range.setEnd(text, i + 1);
            targets.push({ left: range.getBoundingClientRect().left, baseline, fontSize });
          }
        });

        // Sıvı harfleri tamamen doldurmuş durumda: aynı görünümdeki düz harflere geçilir (görsel değişiklik yok)
        gsap.set(solidRef.current, { opacity: 1 });
        gsap.set([liquidLayerRef.current, outlineRef.current], { opacity: 0 });

        // Varışta logo ile hero başlığı aynı karede yer değiştirir (finish)
        const tl = gsap.timeline({ defaults: { duration: OUTRO_DURATION, ease: OUTRO_EASE }, onComplete: finish });
        tl
          .to(counterRef.current, { yPercent: 100, duration: 0.7, ease: "power3.in" }, 0)
          .to(backgroundRef.current, { opacity: 0, duration: 0.6, ease: "power2.out" }, 0)
          .to(
            logoRef.current,
            {
              x: to.left - from.left,
              y: to.top - from.top,
              scale: unit / (from.width / INTRO_VIEWBOX.width),
              transformOrigin: "0 0",
            },
            0,
          )
          .to(heroReveal, { yPercent: 0 }, 0)
          .to(heroRevealInner, { yPercent: 0 }, 0)
          .to(heroMedia, { scale: 1 }, 0)
          .to(header, { y: 0, snap: "y", duration: 1.2, ease: "power3.out" }, 0.3)
          .to([headerLineLeft, headerLineRight], { xPercent: 0, duration: 1, ease: "power3.inOut" }, 0.6)
          .call(emitIntroHeroReveal, null, BADGE_REVEAL_AT);

        INTRO_GLYPHS.forEach((glyph, index) => {
          const target = targets[index];
          tl.to(
            glyphRefs.current[index],
            {
              x: (target.left - to.left) / unit - glyph.x,
              y: (target.baseline - to.top) / unit - glyph.b,
              scale: target.fontSize / unit / glyph.s,
              svgOrigin: `${glyph.x} ${glyph.b}`,
            },
            0,
          );
        });
      };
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
        onComplete: () => {
          flow.kill();
          ctx.add(() => {
            gsap.delayedCall(OUTRO_DELAY, () => ctx.add(playOutro));
          });
        },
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

      return () => {
        gsap.ticker.remove(waitForSmoothFrames);
        // Intro yarıda kesilirse (sayfadan ayrılma) kaydırma kilidi kalmasın
        if (runningRef.current) {
          runningRef.current = false;
          setIntroRunning(false);
          lenisRef.current?.start();
        }
      };
    });

    return () => mm.revert();
  }, [play]);

  // Site içi geçişle ana sayfaya gelindi: intro yok, sayfa doğrudan görünür
  if (!play) return null;

  return (
    <div
      ref={overlayRef}
      aria-hidden="true"
      className="intro fixed inset-0 z-60 flex items-center justify-center px-5 motion-reduce:hidden"
    >
      {/* Beyaz zemin: geçişte söner, arkadaki sayfa görünür */}
      <div ref={backgroundRef} className="intro__bg absolute inset-0 bg-background" />

      <svg
        ref={logoRef}
        viewBox={`0 0 ${INTRO_VIEWBOX.width} ${INTRO_VIEWBOX.height}`}
        className="intro__logo relative w-full overflow-visible"
      >
        <defs>
          <clipPath id="intro-text">
            <path d={INTRO_TEXT_PATH} />
          </clipPath>
        </defs>

        {/* Sıvı: sadece harflerin içinde görünür */}
        <g ref={liquidLayerRef} clipPath="url(#intro-text)" className="fill-logo">
          <g ref={liquidRef} transform={`translate(0 ${LIQUID_EMPTY})`}>
            <path ref={waveRef} d={WAVE_PATH} />
          </g>
        </g>

        {/* İnce kontur */}
        <path
          ref={outlineRef}
          d={INTRO_TEXT_PATH}
          vectorEffect="non-scaling-stroke"
          className="fill-none stroke-logo stroke-1"
        />

        {/* Dolu harfler (geçişte): her harf hero başlığındaki yerine ayrı ayrı oturur */}
        <g ref={solidRef} className="fill-logo opacity-0">
          {INTRO_GLYPHS.map((glyph, index) => (
            <path
              key={index}
              ref={(element) => {
                glyphRefs.current[index] = element;
              }}
              d={glyph.d}
            />
          ))}
        </g>
      </svg>

      {/* Sayaç (sağ alt): kutusu taşanı gizler, geçişte rakamlar kutunun altına iner */}
      <p className="intro__counter absolute right-5 bottom-5 overflow-hidden text-counter font-bold text-logo">
        <span ref={counterRef} className="flex">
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
        </span>
      </p>
    </div>
  );
}
