"use client";

import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const DEG = Math.PI / 180;
const UNFOLD_START = 0.23;
const FIRST_LANDING = 0.74;
const CAPTION_DURATION = 0.06;
const settle = gsap.parseEase("power2.out");
const clamp = gsap.utils.clamp(0, 1);
const mix = (a, b, t) => a + (b - a) * t;
const wrap = gsap.utils.wrap(-180, 180);

function ease(progress, start, end) {
  const t = clamp((progress - start) / (end - start));
  return t * t * (3 - 2 * t);
}

// power2.out doğrudan uygulanırsa kart halkadan en yüksek hızla ayrılır.
// İlerlemeyi önce karesinden geçirerek hem kalkışı hem inişi yumuşat.
function flightProgress(progress, start, end) {
  const t = clamp((progress - start) / (end - start));
  return settle(t * t);
}

// Başlık ve fiyatlar da kartlarla aynı zaman çizgisinde; ters yönde gecikme yok.
function rise(element, progress) {
  element.style.transform = progress === 1 ? "" : `translateY(${(1 - progress) * 100}%)`;
}

function measure({ pinSpace, frame, tilt, cards, cells }) {
  const pin = pinSpace.getBoundingClientRect().height;
  const box = frame.getBoundingClientRect();
  const plane = getComputedStyle(tilt);
  const matrix = new DOMMatrix(plane.transform);
  const camera = parseFloat(getComputedStyle(frame).perspective);
  const rects = cells.map((cell) => cell.getBoundingClientRect());
  const columns = rects.filter((rect) => Math.abs(rect.top - rects[0].top) < 1).length;
  const rows = Math.ceil(cards.length / columns);

  // Halka ve ızgara aynı aralıkta sticky. Aralarındaki fark scroll konumundan bağımsızdır.
  return {
    pin,
    camera,
    matrix,
    pitch: parseFloat(plane.getPropertyValue("--ring-pitch")),
    tilt: parseFloat(plane.getPropertyValue("--ring-tilt")),
    cards: cards.map((card, i) => {
      const style = getComputedStyle(card);
      const pose = new DOMMatrix(style.transform);
      const rect = rects[i];
      const row = Math.floor(i / columns);
      const col = i % columns;
      const delay = 0.12 * (row / Math.max(1, rows - 1)) + col * 0.04;
      return {
        radius: Math.hypot(pose.m41, pose.m43),
        angle: parseFloat(style.getPropertyValue("--ring-a")),
        x: rect.left + rect.width / 2 - (box.left + box.width / 2),
        y: rect.top + rect.height / 2 - (box.top + box.height / 2),
        wide: Math.abs(rect.width - parseFloat(style.width)) > 1,
        start: UNFOLD_START + delay,
        land: FIRST_LANDING + delay,
      };
    }),
  };
}

/*
  Kart merkezini ekran düzleminde hedefe taşı. Derinliği perspektif ölçeğinden geri
  hesaplayınca arka sıradaki kartlar da düz bir yol izler. Kartın merkeziyle yüzü
  ayrı döner: arkadaki fotoğrafı öne getirmek için çemberin içinden 180° çevirmeyiz.
*/
function poseAt(geo, card, angle, t) {
  const { matrix, camera } = geo;
  const a = (angle + card.angle) * DEG;
  const x = Math.sin(a) * card.radius;
  const z = Math.cos(a) * card.radius;
  const left = matrix.m11 * x + matrix.m31 * z;
  const top = matrix.m12 * x + matrix.m32 * z;
  const depth = matrix.m13 * x + matrix.m33 * z + matrix.m43;
  const scale = camera / (camera - depth);
  // Önce sütuna yaklaş, sonra kartı büyüt. Komşu fotoğraflar geçişte daha az örtüşür.
  const size = mix(scale, 1, t * t * (2 - t));
  const tx = mix(left * scale, card.x, t) / size;
  const ty = mix(top * scale, card.y, t) / size;
  const tz = camera * (1 - 1 / size);

  // Yüz normalinin kameraya izdüşümü. Kenardan görünen kart da en yakın yüzünden açılır.
  const back = (camera - matrix.m43) * matrix.m33 * Math.cos(a) < card.radius;
  const yaw = wrap(angle + card.angle + (back ? 180 : 0));
  const k = (1 - t) ** 2;
  return `perspective(${camera}px) translate3d(${tx}px,${ty}px,${tz}px) rotateZ(${geo.tilt * k}deg) rotateX(${geo.pitch * k}deg) rotateY(${yaw * k}deg)`;
}

function setupGallery(page) {
  const track = page.querySelector(".gallery-ring__track");
  const frame = track.querySelector(".gallery-ring__frame");
  const tilt = track.querySelector(".gallery-ring__tilt");
  const spinner = track.querySelector(".gallery-ring__spin");
  const ringTitle = track.querySelector(".gallery-ring__title");
  const pinned = page.querySelector(".gallery__pinned");
  const pinSpace = page.querySelector(".gallery__pin-space");
  const title = page.querySelector(".gallery__title-inner");
  const label = page.querySelector(".seasonal__label-inner");
  const cards = [...track.querySelectorAll(".gallery-ring__card")];
  const cells = [...page.querySelectorAll(".seasonal__image")];
  const heads = [...page.querySelectorAll(".seasonal__card-head-inner")];
  const spin = spinner.getAnimations()[0];
  let geo;
  let rotation = null;
  let previous = null;

  // Halka tek bir 3B sahne. Açılırken her fotoğraf kendi perspektifini taşır.
  // Böylece iki kartın düzlemleri kesişse de öndeki fotoğraf bütün kalır.
  function setLayers(active) {
    tilt.style.transform = active ? rotation.inverse().toString() : "";
    spinner.style.transformStyle = active ? "flat" : "";
    cards.forEach((card, i) => {
      card.style.zIndex = active ? String(cards.length - i) : "";
    });
  }

  function render() {
    if (!geo?.pin) return;
    const p = clamp(window.scrollY / geo.pin);
    if (p === previous) return;
    // Sabitleme bittiğinde konumu koruyup sticky katmanını bırak. Yazılar
    // böylece statik sayfadakiyle aynı kenar yumuşatmasıyla çizilir.
    if (p === 1 || previous === 1) {
      pinned.style.position = p === 1 ? "relative" : "";
      pinned.style.top = p === 1 ? `${geo.pin}px` : "";
    }
    previous = p;

    // Ortadaki yazı çıkarken halka serbestçe döner. İlk kart ayrıldığında açıyı
    // devral, geri kaydırırken tüm kartlar halkaya dönünce CSS'e geri ver.
    if (p > UNFOLD_START && !rotation) {
      spin?.pause();
      rotation = new DOMMatrix(getComputedStyle(spinner).transform);
      setLayers(true);
    } else if (p <= UNFOLD_START && rotation) {
      setLayers(false);
      rotation = null;
      spin?.play();
    }

    // Başlık fotoğrafların üzerinden geçmeden kendi maskesinden çıkar.
    // Kartlar üst köşeyi boşalttığında sayfa başlığı kendi kutusunun üstünden iner.
    ringTitle.style.transform = p === 0 ? "" : `translateY(${-100 * ease(p, 0, UNFOLD_START)}%)`;
    const entrance = ease(p, 0.48, 0.68);
    title.style.transform = entrance === 1 ? "" : `translateY(${-100 * (1 - entrance)}%)`;
    track.style.visibility = p === 1 ? "hidden" : "";

    const angle = rotation ? Math.atan2(rotation.m31, rotation.m11) / DEG : 0;
    rise(label, ease(p, FIRST_LANDING, 0.92));

    geo.cards.forEach((card, i) => {
      const t = flightProgress(p, card.start, card.land);
      const el = cards[i];
      const done = t === 1;
      el.style.visibility = done ? "hidden" : "";
      el.style.transform = !rotation || done ? "" : poseAt(geo, card, angle, t);
      // Dikey tablette son hücre iki sütun genişliğinde. Fotoğrafın oranını bozmadan devret.
      const fade = card.wide ? ease(t, 0.75, 1) : 0;
      if (card.wide) {
        for (const face of el.children) face.style.opacity = fade ? String(1 - fade) : "";
      }
      cells[i].style.opacity = done ? "" : String(fade);
      rise(heads[i], ease(p, card.land, card.land + CAPTION_DURATION));
    });
  }

  function refresh() {
    pinned.style.position = "";
    pinned.style.top = "";
    tilt.style.transform = "";
    cards.forEach((card) => {
      card.style.transform = "";
      // Dikey tabletten çıkıldığında son kartın önceki saydamlığı kalmasın.
      for (const face of card.children) face.style.opacity = "";
    });
    geo = measure({ pinSpace, frame, tilt, cards, cells });
    if (rotation) setLayers(true);
    previous = null;
    render();
  }

  refresh();
  const trigger = ScrollTrigger.create({
    start: 0,
    end: () => geo.pin,
    onRefresh: refresh,
    onUpdate: render,
  });
  let alive = true;
  document.fonts.ready.then(() => {
    if (alive) refresh();
  });

  return () => {
    alive = false;
    trigger.kill();
    setLayers(false);
    pinned.style.position = "";
    pinned.style.top = "";
    if (rotation && spin?.playState === "paused") spin.play();
    track.style.visibility = "";
    ringTitle.style.transform = "";
    title.style.transform = "";
    label.style.transform = "";
    cards.forEach((card, i) => {
      card.style.transform = "";
      card.style.visibility = "";
      for (const face of card.children) face.style.opacity = "";
      cells[i].style.opacity = "";
      heads[i].style.transform = "";
    });
  };
}

export default function GalleryMotion() {
  const marker = useRef(null);
  useLayoutEffect(() => {
    const page = marker.current.parentElement;
    page.removeAttribute("data-entrance");
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => setupGallery(page));
    return () => media.revert();
  }, []);

  return <span ref={marker} hidden />;
}
