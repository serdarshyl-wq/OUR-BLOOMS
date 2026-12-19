"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CALM, footerWind } from "./footerWind";

gsap.registerPlugin(ScrollTrigger);

/*
  Footer polenleri: kartın üst %60'ında, soldan sağa esen rüzgarla akan polenler (Canvas 2D).
  - Girişte güçlü bir esinti bir polen bulutu getirir; footer ekranda kaldıkça hafif rüzgarla
    seyrek polen akar, ara sıra küçük esintiler olur.
  - Sadece footer ekrandayken çizer (gsap.ticker; Lenis ile aynı döngü). Ekran dışında hiçbir iş yapılmaz.
  - Canvas üst %60'tan büyük değildir: polenler yazı alanına (alt %40) hiçbir koşulda giremez.
*/

// Renkler: palet (#FFC800 rozet sarısı ve beyaz)
const COLORS = ["255, 200, 0", "255, 255, 255"];
const YELLOW_SHARE = 0.7;

// Yoğunluk: canvas alanına göre en fazla polen sayısı (alan / PIXELS_PER_POLLEN), sınırlarla
const PIXELS_PER_POLLEN = 920;
const MIN_POLLEN = 65;
const MAX_POLLEN = 350;
const CALM_SHARE = 0.4; // sakin rüzgarda ekrandaki polenlerin en fazla sayıya oranı (yaklaşık)

// Hız: kart genişliğinin saniyedeki oranı (uzak → yakın); rüzgar gücüyle çarpılır
const SPEED_FAR = 0.035;
const SPEED_NEAR = 0.11;

// Rüzgar gücü (footerWind, yapraklarla ortak): sakin 1. Giriş esintisi ve ara esintiler geçici olarak yükseltir.
const ENTRY_GUST = 4.5;
const ENTRY_RISE = 0.7;
const ENTRY_FALL = 2.6;
const ENTRY_BURST = 0.45; // giriş bulutu: en fazla sayının bu oranı kadar polen alanın sol yarısında doğar
const GUST_EVERY = [4, 8]; // ara esintiler arası süre (sn)
const GUST_STRENGTH = [1.8, 2.6];

const EDGE_FADE = 0.18; // üst ve alt kenarda (canvas yüksekliğinin oranı) polenler saydamlaşır
const FADE_IN = 0.5; // alanın içinde doğan polenler bu sürede belirir (sn)
const MAX_DPR = 2;

const random = (min, max) => min + Math.random() * (max - min);
const clamp01 = (value) => (value < 0 ? 0 : value > 1 ? 1 : value);

/*
  Polen sprite'ları: her renk için 3 yumuşaklıkta radyal gradyan, bir kez çizilir.
  0 = net (orta derinlik), 1 = yumuşak, 2 = çok yumuşak (çok yakın/çok uzak; alan derinliği)
*/
const SPRITE_SIZE = 64;
const SOFTNESS = [
  [
    [0, 1],
    [0.45, 1],
    [0.7, 0.35],
    [1, 0],
  ],
  [
    [0, 1],
    [0.25, 0.8],
    [0.6, 0.25],
    [1, 0],
  ],
  [
    [0, 0.55],
    [0.35, 0.35],
    [0.7, 0.1],
    [1, 0],
  ],
];
// Yumuşak sprite'lar aynı görünür boyut için daha büyük çizilir (ışık dağılır)
const SPRITE_SCALE = [1, 1.6, 2.6];

function createSprites() {
  return COLORS.map((rgb) =>
    SOFTNESS.map((stops) => {
      const sprite = document.createElement("canvas");
      sprite.width = sprite.height = SPRITE_SIZE;
      const context = sprite.getContext("2d");
      const half = SPRITE_SIZE / 2;
      const gradient = context.createRadialGradient(half, half, 0, half, half, half);
      stops.forEach(([at, alpha]) => gradient.addColorStop(at, `rgba(${rgb}, ${alpha})`));
      context.fillStyle = gradient;
      context.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
      return sprite;
    }),
  );
}

export default function FooterPollen() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const card = canvas.parentElement;
    const context = canvas.getContext("2d");

    let width = 0;
    let height = 0;
    let maxPollen = MIN_POLLEN;
    let sprites = null;
    let pool = [];
    let time = 0;
    let spawnDebt = 0;
    let running = false;
    let gustCall = null;
    const wind = footerWind;

    // Polen havuzu bir kez oluşturulur; döngüde yeni nesne yaratılmaz
    const makePollen = () => ({ active: false });

    const spawn = (pollen, x) => {
      const depth = Math.random() ** 1.6; // uzak polenler daha çok
      pollen.active = true;
      pollen.x = x;
      pollen.y = random(0, height);
      pollen.depth = depth;
      pollen.size = (1.6 + depth ** 1.5 * 6.5) * random(0.8, 1.1);
      const focus = Math.abs(depth - 0.45);
      pollen.softness = depth > 0.85 || focus > 0.4 ? 2 : focus > 0.2 ? 1 : 0;
      pollen.color = Math.random() < YELLOW_SHARE ? 0 : 1;
      pollen.alpha = Math.min(1, 0.55 + 0.45 * depth);
      pollen.speed = SPEED_FAR + (SPEED_NEAR - SPEED_FAR) * depth;
      pollen.phase = random(0, Math.PI * 2);
      pollen.frequency = random(0.6, 1.6);
      pollen.wobble = random(2, 6); // dönerek süzülme: küçük dairesel salınım
      pollen.twinklePhase = random(0, Math.PI * 2);
      pollen.twinkleFrequency = random(1.5, 4);
      pollen.age = x > 0 ? 0 : FADE_IN; // alanın dışında doğanlar kenardan girer
    };

    const spawnMany = (count, minX, maxX) => {
      for (let i = 0; i < pool.length && count > 0; i++) {
        if (!pool[i].active) {
          spawn(pool[i], random(minX, maxX));
          count--;
        }
      }
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      maxPollen = Math.max(MIN_POLLEN, Math.min(MAX_POLLEN, Math.round((width * height) / PIXELS_PER_POLLEN)));
      while (pool.length < maxPollen) pool.push(makePollen());
    };

    const tick = (_time, deltaMs) => {
      const dt = Math.min(deltaMs / 1000, 0.05);
      time += dt;

      // Soldan sürekli polen gelir; rüzgar güçlendikçe daha çok
      // sakin rüzgarda: hedef sayı / ortalama geçiş süresi (geçiş süresi = 1 / ortalama hız)
      const calmRate = CALM_SHARE * maxPollen * ((SPEED_FAR + SPEED_NEAR) / 2);
      spawnDebt += calmRate * wind.strength * dt;
      let activeCount = 0;
      for (let i = 0; i < pool.length; i++) if (pool[i].active) activeCount++;
      while (spawnDebt >= 1) {
        spawnDebt--;
        if (activeCount < maxPollen) {
          spawnMany(1, -12, -4);
          activeCount++;
        }
      }

      context.clearRect(0, 0, width, height);
      const fadeBand = height * EDGE_FADE;
      const lift = (wind.strength - CALM) * 6; // esintide polenler hafifçe yükselir

      for (let i = 0; i < pool.length; i++) {
        const p = pool[i];
        if (!p.active) continue;
        p.age += dt;

        // Rüzgar (soldan sağa) + akış gürültüsü: dalgalanma, kıvrılma
        const depthScale = 0.5 + p.depth;
        const flowY =
          Math.sin(p.x * 0.008 + time * 0.6 + p.phase) * 14 +
          Math.sin(p.x * 0.021 - time * 0.9 + p.y * 0.012) * 8;
        p.x += (p.speed * width * wind.strength + Math.sin(time * 0.7 + p.phase) * 6) * dt;
        p.y += (flowY * depthScale - lift * p.depth) * dt;

        // Alanın üstünden ya da altından çıkanlar yumuşakça içeri döner (zaten kenarda saydamdır)
        if (p.y < -p.size) p.y = height + p.size;
        else if (p.y > height + p.size) p.y = -p.size;

        if (p.x > width + 20) {
          p.active = false;
          continue;
        }

        // Dairesel salınım (dönerek süzülme)
        const swirl = time * p.frequency + p.phase;
        const x = p.x + Math.cos(swirl) * p.wobble;
        const y = p.y + Math.sin(swirl * 1.3) * p.wobble;

        // Kenarlarda ve doğarken saydamlaşma, ışıkta parıldama
        const edge = clamp01(y / fadeBand) * clamp01((height - y) / fadeBand);
        const twinkle = 0.75 + 0.25 * Math.sin(time * p.twinkleFrequency + p.twinklePhase);
        const alpha = p.alpha * edge * twinkle * clamp01(p.age / FADE_IN);
        if (alpha <= 0.01) continue;

        const size = p.size * SPRITE_SCALE[p.softness];
        context.globalAlpha = alpha;
        context.drawImage(sprites[p.color][p.softness], x - size / 2, y - size / 2, size, size);
      }
      context.globalAlpha = 1;
    };

    // Ara esintiler: footer ekrandayken rastgele aralıklarla
    const scheduleGust = () => {
      gustCall = gsap.delayedCall(random(...GUST_EVERY), () => {
        gsap.killTweensOf(wind);
        gsap
          .timeline()
          .to(wind, { strength: random(...GUST_STRENGTH), duration: 0.8, ease: "sine.inOut" })
          .to(wind, { strength: CALM, duration: 1.8, ease: "sine.inOut" });
        scheduleGust();
      });
    };

    const start = () => {
      if (running) return;
      running = true;
      gsap.ticker.add(tick);
      scheduleGust();
    };

    const stop = () => {
      if (!running) return;
      running = false;
      gsap.ticker.remove(tick);
      gustCall?.kill();
      gustCall = null;
    };

    // Kurulum footer'a yaklaşınca yapılır (ilk yüklemeye yük bindirmez)
    const setup = () => {
      if (sprites) return;
      sprites = createSprites();
      resize();
    };

    const resizeObserver = new ResizeObserver(() => sprites && resize());
    resizeObserver.observe(canvas);

    const visibility = ScrollTrigger.create({
      trigger: card,
      start: "top bottom",
      end: "bottom top",
      onToggle: (self) => {
        if (self.isActive) {
          setup();
          start();
        } else {
          stop();
        }
      },
    });

    // Giriş esintisi: kartın üstü ekranın alt kısmına girince bir kez
    const entry = ScrollTrigger.create({
      trigger: card,
      start: "top 85%",
      once: true,
      onEnter: () => {
        setup();
        spawnMany(Math.round(maxPollen * ENTRY_BURST), -width * 0.15, width * 0.45);
        gsap.killTweensOf(wind);
        gsap
          .timeline()
          .to(wind, { strength: ENTRY_GUST, duration: ENTRY_RISE, ease: "power2.out" })
          .to(wind, { strength: CALM, duration: ENTRY_FALL, ease: "sine.inOut" });
      },
    });

    return () => {
      stop();
      visibility.kill();
      entry.kill();
      resizeObserver.disconnect();
      gsap.killTweensOf(wind);
      wind.strength = CALM; // ortak rüzgar sakin haline döner
      context.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="footer__pollen pointer-events-none absolute inset-x-0 top-0 h-[60%] w-full"
    />
  );
}
