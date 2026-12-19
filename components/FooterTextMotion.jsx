"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/*
  Footer yazıları (footer'ın yazı satırı ekrana girince bir kez, hepsi birlikte):
  - Miami, FL / Contact kendi kutularının altından gelir.
  - Logo merkezden açılır: "Our" ve "Blooms." aynı anda başlayıp aynı anda biter. Her kelime soldan sağa
    kayan keskin kenarlı bir maskeyle açılır; O ile B ortada yan yana doğar, yazı iki yana genişler.
    Sonra fazla harfler ("ur " ve "looms") aynı anda sağdan sola maskelenir; B ve "." maskenin kenarını
    takip ederek kayar, yazı ortaya toplanır ve baş harfler "OB." kalır.
  Maske: her harf kendi kutusunda yatayda kırpılır (kutu bir yöne, harf ters yöne kayar: sadece transform).
  Bir kelimenin (silmede bir grubun) bütün harfleri aynı kenarla kırpılır: kenarın solu görünür, sağı
  görünmez. Sonraki harfler kenara yapışık durur, harfler hiçbir karede üst üste binmez. Kelime arası
  boşluk kelimelerle aynı oranda açılıp kapanır.
  Yazı hep ortalı kalır; kart genişliğine sığmıyorsa sığacak kadar küçülür (açılışta sabit ölçek).
  Bitince statik "OB." ile birebir aynı yerleşime dönülür.
*/

const RISE_DURATION = 0.8;

const OPEN_DURATION = 1.4; // "Our Blooms." açılışı (iki kelime birlikte)
const HOLD = 0.8; // "Our Blooms." tam haliyle bekler
const DELETE_DURATION = 1.2; // "ur " ve "looms" birlikte silinir
const SETTLE = 0.4; // son harfler statik "OB." yerleşimine oturur (harf aralığı farkı)
const EASE = "power3.inOut";

// Maske payları (em). Harflerin mürekkebi kutusundan sola taşmaz, sağa en fazla ~0.03em taşar (ölçüldü).
const MASK_PAD = 0.1; // harf kutusunun iki yanındaki kırpma payı: tam görünen harfin taşan ucu kesilmez
const EDGE_REACH = 0.03; // bölüm tam açılırken kenar, son harfin taşan ucunu ("r", "s": ~0.025em) da açar

const lerp = (a, b, t) => a + (b - a) * t;

export default function FooterTextMotion() {
  const markerRef = useRef(null);
  const contextRef = useRef(null);

  // Başlangıç durumları ilk çizimden önce: logo görünmez, yan yazılar kutularının altında
  useLayoutEffect(() => {
    const card = markerRef.current.parentElement;
    const ctx = gsap.context(() => {
      gsap.set(card.querySelectorAll(".footer__logo-char"), { opacity: 0 });
      gsap.set(card.querySelectorAll(".footer__rise-inner"), { yPercent: 100 });
    });
    contextRef.current = ctx;
    return () => {
      ctx.revert();
      contextRef.current = null;
    };
  }, []);

  useEffect(() => {
    const ctx = contextRef.current;
    const card = markerRef.current.parentElement;
    const logo = card.querySelector(".footer__logo");
    const chars = [...logo.querySelectorAll(".footer__logo-char")];
    const glyphs = chars.map((char) => char.querySelector(".footer__logo-glyph"));
    const isExtra = chars.map((char) => char.hidden); // statik halde gizli olan fazla harfler
    const extras = chars.filter((_, i) => isExtra[i]);
    const rises = card.querySelectorAll(".footer__rise-inner");
    const row = card.querySelector(".footer__row");
    let cancelled = false;

    const play = async () => {
      await document.fonts.ready;
      if (cancelled) return;

      ctx.add(() => {
        const timeline = gsap.timeline();
        timeline.to(rises, { yPercent: 0, duration: RISE_DURATION, ease: "power3.out" }, 0);
        timeline.set(rises, { clearProps: "transform" }, RISE_DURATION);

        // Maske için overflow-x: clip gerekir; desteklemeyen eski tarayıcıda logo statik "OB." görünür
        if (!CSS.supports("overflow-x", "clip")) {
          gsap.set(chars, { clearProps: "opacity" });
          return;
        }

        const cardLeft = card.getBoundingClientRect().left;
        const leftOf = (element) => element.getBoundingClientRect().left - cardLeft;
        const last = chars.length - 1;

        // 1) Statik "OB." yerleşimi: kalan harflerin son konumları (kart koordinatı)
        const finalLeft = glyphs.map((glyph, i) => (isExtra[i] ? 0 : leftOf(glyph)));

        // 2) "Our Blooms." yerleşimi: fazla harfler görünür. Kutu (maske) ve harf transform alabilsin diye
        //    inline-block; kutu yatayda kırpar. İç boşluk + eksi dış boşluk yerleşimi değiştirmez, kırpma payı açar.
        extras.forEach((char) => (char.hidden = false));
        gsap.set(chars, {
          display: "inline-block",
          overflowX: "clip",
          paddingLeft: `${MASK_PAD}em`,
          paddingRight: `${MASK_PAD}em`,
          marginLeft: `${-MASK_PAD}em`,
          marginRight: `${-MASK_PAD}em`,
        });
        gsap.set(glyphs, { display: "inline-block" });
        const fullLeft = glyphs.map(leftOf);
        const advance = fullLeft.map((left, i) =>
          i < last ? fullLeft[i + 1] - left : glyphs[i].getBoundingClientRect().width,
        );
        const center = (finalLeft[0] + finalLeft[last] + advance[last]) / 2; // statik "OB."nin ortası
        const em = parseFloat(getComputedStyle(logo).fontSize);
        const pad = MASK_PAD * em;
        const reach = EDGE_REACH * em;
        const logoRect = logo.getBoundingClientRect();
        const style = getComputedStyle(card);
        const available = card.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);

        // Maske bölümleri: açılışta "Our", " ", "Blooms."; silmede sırayla O, "ur", " ", B, "looms", ".".
        // Kelime arası boşluk ayrı bölümdür: kelimelerle aynı oranda açılıp kapanır, kelimeler hiç yapışmaz.
        const isSpace = glyphs.map((glyph) => glyph.textContent === " ");
        const segment = (indices) => ({
          indices,
          extra: isExtra[indices[0]],
          width: indices.reduce((sum, i) => sum + advance[i], 0),
          offset: indices.map((i) => fullLeft[i] - fullLeft[indices[0]]),
          open: 1,
        });
        const split = (startsNew) => {
          const groups = [[]];
          chars.forEach((_, i) => {
            if (groups.at(-1).length && startsNew(i)) groups.push([]);
            groups.at(-1).push(i);
          });
          return groups.map(segment);
        };
        const words = split((i) => isSpace[i] || isSpace[i - 1]);
        const parts = split((i) => isSpace[i] || isSpace[i - 1] || isExtra[i] !== isExtra[i - 1]);

        gsap.set(logo, { transformOrigin: `${center - (logoRect.left - cardLeft)}px 50%` });
        const setBoxX = chars.map((char) => gsap.quickSetter(char, "x", "px"));
        const setGlyphX = glyphs.map((glyph) => gsap.quickSetter(glyph, "x", "px"));
        const setScaleX = gsap.quickSetter(logo, "scaleX");
        const setScaleY = gsap.quickSetter(logo, "scaleY");

        // Sığdırma: açılış boyunca yazı "Our Blooms."un sığdığı ölçekte durur (kelimeler sabit boyutta açılır).
        // Silmede yazı daraldıkça ölçek 1'e döner; küçültme kart genişliğine yaklaşırken kademeli biter,
        // harfler birden hızlanmaz. Geçiş bölgesi "OB."nin genişliğine inmez: "OB." hep tam ölçekte.
        const fullTotal = advance.reduce((sum, width) => sum + width, 0);
        const finalTotal = chars.reduce((sum, _, i) => sum + (isExtra[i] ? 0 : advance[i]), 0);
        const knee = Math.max(0, Math.min(available * 0.25, 2 * (available - finalTotal)));
        const fitWidth = (total) => {
          const over = total - available;
          if (over >= knee / 2) return total;
          if (over <= -knee / 2) return available;
          return available + (over + knee / 2) ** 2 / (2 * knee);
        };

        const state = { open: 0, delete: 0, settle: 0 };

        // Her karede: bölümler açıklıkları kadar yer kaplar, yazı ortalı. Her bölümün harfleri bölümün
        // başına sabit; kutu kenara kadar kayar, harf ters yöne kayar: kenarın sağı kırpılır.
        const render = () => {
          const deleting = state.open >= 1;
          const segments = deleting ? parts : words;
          let total = 0;
          for (const s of segments) {
            s.open = deleting ? (s.extra ? 1 - state.delete : 1) : state.open;
            total += s.open * s.width;
          }
          let x = center - total / 2;
          for (const s of segments) {
            const edge = s.open >= 1 ? Infinity : x + s.open * (s.width + reach);
            s.indices.forEach((i, k) => {
              const left = isExtra[i] ? x + s.offset[k] : lerp(x + s.offset[k], finalLeft[i], state.settle);
              const shift = Math.max(0, left + advance[i] + pad - edge);
              setBoxX[i](left - fullLeft[i] - shift);
              setGlyphX[i](shift);
            });
            x += s.open * s.width;
          }
          const scale = available / fitWidth(deleting ? total : fullTotal);
          setScaleX(scale);
          setScaleY(scale);
        };

        // Bitiş: statik yerleşime dön (fazla harfler gizli, harfler inline, satır içi stil kalmaz)
        const finish = () => {
          extras.forEach((char) => (char.hidden = true));
          gsap.set([...chars, ...glyphs, logo], { clearProps: "all" });
        };

        const deleteStart = OPEN_DURATION + HOLD;
        const deleteEnd = deleteStart + DELETE_DURATION;
        timeline.to(state, { open: 1, duration: OPEN_DURATION, ease: EASE }, 0);
        timeline.to(state, { delete: 1, duration: DELETE_DURATION, ease: EASE }, deleteStart);
        timeline.to(state, { settle: 1, duration: SETTLE, ease: "power2.inOut" }, deleteEnd - SETTLE / 2);
        timeline.eventCallback("onUpdate", render);
        timeline.eventCallback("onComplete", finish);

        // İlk kare: her şey kenarda kırpılı (görünmez); harfler artık maskeyle açılır
        render();
        gsap.set(chars, { opacity: 1 });
      });
    };

    const trigger = ScrollTrigger.create({
      trigger: row,
      start: "top 92%",
      once: true,
      onEnter: play,
    });

    return () => {
      cancelled = true;
      trigger.kill();
      extras.forEach((char) => (char.hidden = true));
    };
  }, []);

  return <span ref={markerRef} hidden />;
}
