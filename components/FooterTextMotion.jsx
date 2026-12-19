"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import gsap from "gsap";

/*
  Footer yazıları (footer'ın yazı satırı ekrana girince bir kez, hepsi birlikte):
  - Miami, FL / Contact kendi kutularının altından gelir.
  - Logo statik "OB." olarak görünür. Baş harfler (O, B) ve "." hiç maskelenmez. Fazla harfler ("ur",
    "looms" ve aradaki boşluk) aynı anda başlayıp aynı anda biter. Açılışta harf kutuları açılır (yazı
    ortada kalarak iki yana açılır), harfler biraz geriden, kendi kutularında soldan sağa açılır ve
    "Our Blooms." olur. Bekledikten sonra tersi: harfler kendi kutularının soluna doğru kapanır, kutular
    biraz geriden kapanır, yazı ortaya toplanır ve "OB." kalır.
  Maske: her harf kendi kutusunda yatayda kırpılır (kutu bir yöne, harf ters yöne kayar: sadece transform).
  Harf kutusunun soluna sabit durur ve hep gerçek boyundadır: kırpma kenarı kutudan geride kalır, harf
  hiçbir karede sıkışmaz, kesik kenarı yanındaki harfe değmez.
  Yazı kart genişliğine sığmıyorsa sığacak kadar küçülür; "OB." hep tam ölçekte.
  Bitince statik "OB." ile birebir aynı yerleşime dönülür.
*/

const RISE_DURATION = 0.8;

// Açılış ("OB." → "Our Blooms."), toplam 1.4 sn
const BOXES_OPEN = 1; // harf kutuları açılır
const LETTERS_OPEN_AT = 0.3; // harfler kutulardan bu kadar geride başlar
const LETTERS_OPEN = 1.1; // harfler kendi kutularında açılır
const HOLD = 0.8; // "Our Blooms." tam haliyle bekler
// Silme ("Our Blooms." → "OB."), toplam 1.2 sn
const LETTERS_CLOSE = 0.9; // harfler kendi kutularının soluna kapanır
const BOXES_CLOSE_AT = 0.3; // kutular harflerden bu kadar geride kapanmaya başlar
const BOXES_CLOSE = 0.9; // harf kutuları kapanır
const SETTLE = 0.4; // baş harfler statik "OB." yerleşiminden ayrılır / yerine oturur (harf aralığı farkı)
const EASE = "power3.inOut";

// Maske payları (em). Harflerin mürekkebi kutusundan sola taşmaz, sağa en fazla ~0.03em taşar (ölçüldü).
const MASK_PAD = 0.1; // harf kutusunun iki yanındaki kırpma payı: tam görünen harfin taşan ucu kesilmez
const EDGE_REACH = 0.03; // harf tam açılırken kenar, harfin taşan ucunu ("r", "s": ~0.025em) da açar
const REACH_CURVE = 8; // bu pay açılışın sonunda devreye girer: harfin kesik kenarı sonraki harfe değmez

export default function FooterTextMotion() {
  const markerRef = useRef(null);
  const contextRef = useRef(null);

  // Başlangıç durumu ilk çizimden önce: yan yazılar kutularının altında (logo statik "OB." görünür)
  useLayoutEffect(() => {
    const card = markerRef.current.parentElement;
    const ctx = gsap.context(() => {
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

        // Maske için overflow-x: clip gerekir; desteklemeyen eski tarayıcıda logo statik "OB." kalır
        if (!CSS.supports("overflow-x", "clip")) return;

        const cardLeft = card.getBoundingClientRect().left;
        const leftOf = (element) => element.getBoundingClientRect().left - cardLeft;
        const last = chars.length - 1;

        // 1) Statik "OB." yerleşimi: baş harflerin ve "."nın konumları (kart koordinatı)
        const finalLeft = glyphs.map((glyph, i) => (isExtra[i] ? 0 : leftOf(glyph)));

        // 2) "Our Blooms." yerleşimi: fazla harfler görünür. Kutu (maske) ve harf transform alabilsin diye
        //    inline-block; kutu yatayda kırpar. İç boşluk + eksi dış boşluk yerleşimi değiştirmez, kırpma payı açar.
        //    Logo kutusu statik genişliğinde sabitlenir: harfler taşar ama kutu büyümez (layout shift olmaz).
        gsap.set(logo, { width: logo.getBoundingClientRect().width });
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
        const finalTotal = chars.reduce((sum, _, i) => sum + (isExtra[i] ? 0 : advance[i]), 0);
        const extraTotal = chars.reduce((sum, _, i) => sum + (isExtra[i] ? advance[i] : 0), 0);

        // Statik "OB." ile kutu yerleşimi arasındaki küçük fark (harf aralığı): her harf kendinden önceki baş
        // harfin farkını taşır, baş harf ile arkasındaki fazla harfler birlikte durur. Fark açılışın başında
        // yumuşakça kapanır, silmenin sonunda geri gelir.
        const settleOffset = [];
        let anchorOffset = 0;
        let closedLeft = center - finalTotal / 2; // fazla harfler kapalıyken harfin kutu yerleşimindeki yeri
        chars.forEach((_, i) => {
          if (!isExtra[i]) {
            anchorOffset = finalLeft[i] - closedLeft;
            closedLeft += advance[i];
          }
          settleOffset.push(anchorOffset);
        });

        gsap.set(logo, { transformOrigin: `${center - (logoRect.left - cardLeft)}px 50%` });
        const setBoxX = chars.map((char) => gsap.quickSetter(char, "x", "px"));
        const setGlyphX = glyphs.map((glyph) => gsap.quickSetter(glyph, "x", "px"));
        const setScaleX = gsap.quickSetter(logo, "scaleX");
        const setScaleY = gsap.quickSetter(logo, "scaleY");

        // Sığdırma: "Our Blooms." kart genişliğine sığmıyorsa sığacak kadar küçülür. Yazının ekrandaki genişliği
        // kutuların açıklığıyla aynı eğride değişir: dış harfler (O ve ".") de aynı yumuşaklıkta kayar, hiçbir
        // karede durup birden hızlanmaz. Kapalıyken ölçek 1: "OB." hep tam ölçekte (kartı taşsa bile).
        const openWidth = Math.min(Math.max(available, finalTotal), finalTotal + extraTotal);

        // boxes: fazla harf kutularının açıklığı (yerleşim); letters: harflerin kutularında açıklığı (maske).
        // Harfler hep kutulardan geride: letters ≤ boxes.
        const state = { boxes: 0, letters: 0, settle: 1 };

        // Her karede: fazla harflerin kutuları açıklıkları kadar yer kaplar, yazı ortalı. Fazla harf kutusunun
        // soluna sabit; kutu kenara kadar kayar, harf ters yöne kayar: kenarın sağı kırpılır.
        const render = () => {
          const { boxes, letters, settle } = state;
          const total = finalTotal + boxes * extraTotal;
          let x = center - total / 2;
          chars.forEach((_, i) => {
            const left = x + settle * settleOffset[i];
            if (isExtra[i]) {
              const edge = letters >= 1 ? Infinity : left + letters * advance[i] + letters ** REACH_CURVE * reach;
              const shift = Math.max(0, left + advance[i] + pad - edge);
              setBoxX[i](left - fullLeft[i] - shift);
              setGlyphX[i](shift);
              x += boxes * advance[i];
            } else {
              setBoxX[i](left - fullLeft[i]);
              x += advance[i];
            }
          });
          const scale = (finalTotal + boxes * (openWidth - finalTotal)) / total;
          setScaleX(scale);
          setScaleY(scale);
        };

        // Bitiş: statik yerleşime dön (fazla harfler gizli, harfler inline, satır içi stil kalmaz)
        const finish = () => {
          extras.forEach((char) => (char.hidden = true));
          gsap.set([...chars, ...glyphs, logo], { clearProps: "all" });
        };

        const deleteStart = LETTERS_OPEN_AT + LETTERS_OPEN + HOLD;
        const deleteEnd = deleteStart + BOXES_CLOSE_AT + BOXES_CLOSE;
        timeline.to(state, { boxes: 1, duration: BOXES_OPEN, ease: EASE }, 0);
        timeline.to(state, { letters: 1, duration: LETTERS_OPEN, ease: EASE }, LETTERS_OPEN_AT);
        timeline.to(state, { settle: 0, duration: SETTLE, ease: "power2.inOut" }, 0);
        timeline.to(state, { letters: 0, duration: LETTERS_CLOSE, ease: EASE }, deleteStart);
        timeline.to(state, { boxes: 0, duration: BOXES_CLOSE, ease: EASE }, deleteStart + BOXES_CLOSE_AT);
        timeline.to(state, { settle: 1, duration: SETTLE, ease: "power2.inOut" }, deleteEnd - SETTLE / 2);
        timeline.eventCallback("onUpdate", render);
        timeline.eventCallback("onComplete", finish);

        // İlk kare statik "OB." ile aynı: fazla harfler kapalı kutularında görünmez
        render();

        // Yarıda kalırsa (bileşen kaldırılırsa) kare kare verilen transform'lar da temizlenir
        return () => gsap.set([...chars, ...glyphs, logo], { clearProps: "transform" });
      });
    };

    // Tetik: yazı satırının üstü ekranın %92'sine gelince. Footer sayfalar arası geçişte kalıcı olduğu için
    // konumu önceden hesaplanan ScrollTrigger yerine IntersectionObserver: her sayfada güncel konuma bakar.
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        play();
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(row);

    return () => {
      cancelled = true;
      observer.disconnect();
      extras.forEach((char) => (char.hidden = true));
    };
  }, []);

  return <span ref={markerRef} hidden />;
}
