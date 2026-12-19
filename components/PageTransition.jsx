"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useLenis } from "lenis/react";
import gsap from "gsap";
import { emitPageReveal, registerPageTransition, setPageCovered } from "./pageTransition";

/*
  Sayfa geçişi: yukarıdan aşağı polen perdesi.
  1. Kapanış: üstten yoğun bir polen cephesi düşer, arkasından koyu perde inip tüm ekranı (header dahil) örter.
     Perdenin kenarı yumuşaktır; polenler perdenin üstünde de parlayarak düşer.
  2. Ekran kapalıyken sayfa değişir ve kaydırma konumu verilir (site içi linkte en üst, geri/ileride bırakılan yer).
  3. Açılış: perde aşağı inmeye devam edip alttan çıkar; arkasında kalan polenler yeni sayfanın üstünde seyrelip söner.
  - Linkler TransitionLink ile (Link onNavigate), tarayıcının geri/ileri tuşları popstate yakalanarak geçişe girer.
  - Polenler FooterPollen'in mantığının kopyasıdır (derinlik, sprite'lar, dalgalanma, salınım, parıldama); rüzgar yukarıdan aşağı eser.
  - Boşta hiçbir iş yapılmaz: katman gizli, canvas boş (0x0), ticker'da fonksiyon yok.
*/

// ---------- Perde ----------

const BAND = 0.06; // perdenin üst ve alt yumuşak kenarı (ekran yüksekliğinin oranı); sınıflardaki -top-[6%] / h-[112%] ile aynı
const OFFSCREEN = 1 + BAND; // perdenin tamamen ekran dışında olduğu kayma (ekran yüksekliği cinsinden)
const COVER_DURATION = 0.75;
const MIN_HOLD = 0.15; // perde kapalıyken en az bekleme (sn)
const REVEAL_DURATION = 0.85;
// Yeni sayfanın giriş animasyonları açılışın bu oranında başlar (ör. hero rozeti ekranın altında: perde açılırken görünsün)
const PAGE_REVEAL_AT = 0.4;
const EASE = "power3.inOut";
const PATH_TIMEOUT = 8000; // yeni sayfa gelmezse perde en fazla bu kadar bekler (ms)

// ---------- Polen (FooterPollen'den) ----------

// Renkler: palet (#FFC800 rozet sarısı ve beyaz)
const COLORS = ["255, 200, 0", "255, 255, 255"];
const YELLOW_SHARE = 0.7;

// Yoğunluk: ekran alanına göre en fazla polen sayısı, sınırlarla
const PIXELS_PER_POLLEN = 2000;
const MIN_POLLEN = 100;
const MAX_POLLEN = 450;

// Sakin düşüş hızı: ekran yüksekliğinin saniyedeki oranı (uzak → yakın)
const FALL_FAR = 0.05;
const FALL_NEAR = 0.16;

/*
  Perde kenarının rüzgarı: kenarın arkasında ve önünde (hareket yönüne göre) bu mesafelerde
  (ekran yüksekliğinin oranı) polenleri kenarla birlikte taşır; kenardan uzaklaştıkça etkisi söner.
  Her polenin taşınma payı (kenar hızına oranı) farklıdır:
  - öndekiler (> 1) kenarın önüne geçip polen cephesini oluşturur,
  - kenardakiler (~1) kenarla birlikte gider (tozlu kenar),
  - geridekiler (< 1) geride kalıp perdenin (açılışta açılan sayfanın) üstüne düşer.
*/
const COVER_ZONE = [0.22, 0.35]; // [arka (perdenin üstü), ön (sayfanın üstü)]
const REVEAL_ZONE = [0.3, 0.12]; // [arka (açılan sayfanın üstü), ön (perdenin üstü)]

// Taşınma payı dağılımı: [oran, en az, en çok]
const FRONT_CARRY = [
  [0.45, 1.1, 1.8], // önde
  [0.25, 0.95, 1.05], // kenarda
  [0.3, 0.5, 0.9], // geride
];
const LEADER_CARRY = 1.08; // bundan hızlılar öndedir: sayfanın açık zemininde beyaz polen görünmez, çoğu sarı
const LEADER_YELLOW_SHARE = 0.9;
const TRAIL_CARRY = [
  [0.5, 0.9, 1.05], // kenarda
  [0.5, 0.4, 0.85], // geride (açılan sayfanın üstünde seyrelir)
];

// Doğum: en fazla polen sayısının oranı olarak
const FRONT_START = 0.35; // kapanış başında perde kenarında
const FRONT_DENSITY = 0.6; // kapanışta kenar bir ekran boyu ilerledikçe
const TRAIL_DENSITY = 0.45; // açılışta perdenin üst kenarında, kenar bir ekran boyu ilerledikçe
const HOLD_RATE = 0.15; // perde kapalıyken üstten, saniyede

const FADE_IN = 0.15; // doğan polen bu sürede belirir (sn)
const FADE_OUT_AT = 0.5; // açılışın bu oranında kalan polenler sönmeye başlar
const FADE_OUT = 0.6;
const MAX_DPR = 2;

const random = (min, max) => min + Math.random() * (max - min);
const clamp01 = (value) => (value < 0 ? 0 : value > 1 ? 1 : value);

const pickCarry = (distribution) => {
  let r = Math.random();
  for (const [share, min, max] of distribution) {
    if (r < share) return random(min, max);
    r -= share;
  }
  return 1;
};

// Kenarın rüzgar etkisi (0-1): u = polenin kenara uzaklığı / ekran yüksekliği (+ hareket yönünde önde)
const influence = (u, zone) => {
  const s = u < 0 ? 1 - clamp01(-u / zone[0]) : 1 - clamp01(u / zone[1]);
  return s * s * (3 - 2 * s);
};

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

const nextFrames = (count) =>
  new Promise((resolve) => {
    const step = () => (--count <= 0 ? resolve() : requestAnimationFrame(step));
    requestAnimationFrame(step);
  });

export default function PageTransition() {
  const rootRef = useRef(null);
  const curtainRef = useRef(null);
  const canvasRef = useRef(null);
  const router = useRouter();
  const pathname = usePathname();
  const lenis = useLenis();
  const routerRef = useRef(router);
  const lenisRef = useRef(lenis);
  const pathRef = useRef(pathname); // ekranda gösterilen sayfanın yolu
  const pathListenersRef = useRef(null);

  useEffect(() => {
    routerRef.current = router;
  }, [router]);

  useEffect(() => {
    lenisRef.current = lenis;
  }, [lenis]);

  // Yeni sayfa gösterilince (yol değişti) bekleyen geçiş devam eder
  useEffect(() => {
    pathRef.current = pathname;
    pathListenersRef.current?.forEach((listener) => listener());
  }, [pathname]);

  useEffect(() => {
    const root = rootRef.current;
    const curtain = curtainRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");
    const pathListeners = new Set();
    pathListenersRef.current = pathListeners;

    let phase = "idle"; // idle | cover | hold | reveal
    let pending = null; // en son istenen gezinme: { type: "link", href, path } veya { type: "history" }
    let replaying = false; // yakalanan popstate Next'e yeniden gönderiliyor
    let disposed = false;
    let drawing = false; // ticker'da (açılıştan sonra polenler sönene kadar sürer)
    const positions = new Map(); // sayfa yolu → bırakılan kaydırma konumu (geri/ileri için)

    const state = { pos: -OFFSCREEN, fade: 1 }; // pos: perdenin kayması (ekran yüksekliği cinsinden)
    const setCurtainY = gsap.quickSetter(curtain, "yPercent");
    const renderCurtain = () => setCurtainY((state.pos / (1 + 2 * BAND)) * 100);

    // ---------- Polen sistemi ----------

    let width = 0;
    let height = 0;
    let maxPollen = MIN_POLLEN;
    let sprites = null;
    const pool = [];
    let time = 0;
    let spawnDebt = 0;
    let lastEdge = null;

    const spawn = (pollen, x, y, edge, edgeSpeed, zone, carry) => {
      const depth = Math.random() ** 1.6; // uzak polenler daha çok
      pollen.active = true;
      pollen.x = x;
      pollen.y = y;
      pollen.depth = depth;
      pollen.size = (1.6 + depth ** 1.5 * 6.5) * random(0.8, 1.1);
      const focus = Math.abs(depth - 0.45);
      pollen.softness = depth > 0.85 || focus > 0.4 ? 2 : focus > 0.2 ? 1 : 0;
      // Kenarın rüzgarıyla taşınma payı; yakın polenler biraz daha çok taşınır (derinlik hissi)
      const share = carry ? pickCarry(carry) : 0;
      pollen.carry = share * (0.92 + 0.16 * depth);
      pollen.color = Math.random() < (share > LEADER_CARRY ? LEADER_YELLOW_SHARE : YELLOW_SHARE) ? 0 : 1;
      pollen.alpha = Math.min(1, 0.55 + 0.45 * depth);
      pollen.fall = FALL_FAR + (FALL_NEAR - FALL_FAR) * depth;
      pollen.phase = random(0, Math.PI * 2);
      pollen.frequency = random(0.6, 1.6);
      pollen.wobble = random(2, 6); // dönerek süzülme: küçük dairesel salınım
      pollen.twinklePhase = random(0, Math.PI * 2);
      pollen.twinkleFrequency = random(1.5, 4);
      pollen.age = 0;
      // Doğduğu yerdeki rüzgar hızıyla başlar (kenarın gerisinde kalıp yığılmasın)
      const k = edge === null ? 0 : influence((y - edge) / height, zone);
      pollen.vy = pollen.fall * height + k * edgeSpeed * pollen.carry;
    };

    const spawnMany = (count, minY, maxY, edge, edgeSpeed, zone, carry) => {
      spawnDebt += count;
      for (let i = 0; i < pool.length && spawnDebt >= 1; i++) {
        if (!pool[i].active) {
          spawn(pool[i], random(0, width), random(minY, maxY), edge, edgeSpeed, zone, carry);
          spawnDebt--;
        }
      }
      spawnDebt = Math.min(spawnDebt, 1); // havuz doluysa borç birikmez
    };

    const resize = () => {
      const rect = root.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      maxPollen = Math.max(MIN_POLLEN, Math.min(MAX_POLLEN, Math.round((width * height) / PIXELS_PER_POLLEN)));
      while (pool.length < maxPollen) pool.push({ active: false });
    };

    const tick = (_time, deltaMs) => {
      const dt = Math.min(deltaMs / 1000, 0.05);
      time += dt;

      // Perde kenarı: kapanışta alt kenar (önde), açılışta üst kenar (arkada)
      let edge = null;
      let zone = null;
      if (phase === "cover") {
        edge = height * (1 + state.pos);
        zone = COVER_ZONE;
      } else if (phase === "reveal") {
        edge = height * state.pos;
        zone = REVEAL_ZONE;
      }
      const edgeSpeed = edge !== null && lastEdge !== null && dt > 0 ? (edge - lastEdge) / dt : 0;

      // Kenar ilerledikçe kenarda yeni polen doğar; perde kapalıyken üstten seyrek düşer
      if (phase === "cover" && lastEdge !== null) {
        const travel = Math.max(0, edge - lastEdge) / height;
        const minY = edge - height * 0.08;
        spawnMany(FRONT_DENSITY * maxPollen * travel, minY, edge + height * 0.06, edge, edgeSpeed, zone, FRONT_CARRY);
      } else if (phase === "reveal" && lastEdge !== null) {
        const travel = Math.max(0, edge - lastEdge) / height;
        const maxY = edge + height * 0.08;
        spawnMany(TRAIL_DENSITY * maxPollen * travel, edge - height * 0.04, maxY, edge, edgeSpeed, zone, TRAIL_CARRY);
      } else if (phase === "hold") {
        spawnMany(HOLD_RATE * maxPollen * dt, -12, -4, null, 0, null, null);
      }
      lastEdge = edge;

      context.clearRect(0, 0, width, height);

      for (let i = 0; i < pool.length; i++) {
        const p = pool[i];
        if (!p.active) continue;
        p.age += dt;

        // Rüzgar (yukarıdan aşağı): kenara yakın polenler kenarla taşınır, uzaktakiler sakin düşer.
        // Hız rüzgara ani değil, savrularak uyar.
        const k = edge === null ? 0 : influence((p.y - edge) / height, zone);
        const target = p.fall * height + k * edgeSpeed * p.carry;
        p.vy += (target - p.vy) * (1 - Math.exp(-dt * (3 + 9 * k)));

        // Akış gürültüsü (yatayda): dalgalanma, kıvrılma; esintide daha çok savrulur
        const depthScale = 0.5 + p.depth;
        const flowX =
          Math.sin(p.y * 0.003 + time * 0.6 + p.phase) * 14 + Math.sin(p.y * 0.007 - time * 0.9 + p.x * 0.012) * 8;
        p.x += (flowX * depthScale * (1 + 2.5 * k) + Math.sin(time * 0.7 + p.phase) * 6) * dt;
        p.y += p.vy * dt;

        if (p.y > height + 40) {
          p.active = false;
          continue;
        }
        // Yanlardan çıkanlar öbür yandan döner
        if (p.x < -p.size) p.x = width + p.size;
        else if (p.x > width + p.size) p.x = -p.size;

        // Dairesel salınım (dönerek süzülme)
        const swirl = time * p.frequency + p.phase;
        const x = p.x + Math.sin(swirl * 1.3) * p.wobble;
        const y = p.y + Math.cos(swirl) * p.wobble;

        // Doğarken belirme, ışıkta parıldama, açılış sonunda sönme
        const twinkle = 0.75 + 0.25 * Math.sin(time * p.twinkleFrequency + p.twinklePhase);
        const alpha = p.alpha * twinkle * clamp01(p.age / FADE_IN) * state.fade;
        if (alpha <= 0.01) continue;

        const size = p.size * SPRITE_SCALE[p.softness];
        context.globalAlpha = alpha;
        context.drawImage(sprites[p.color][p.softness], x - size / 2, y - size / 2, size, size);
      }
      context.globalAlpha = 1;

      // Açılış bitti ve polenler söndü: geçiş katmanı tamamen kapanır
      if (phase === "idle" && state.fade <= 0) finish();
    };

    // ---------- Katman ----------

    const show = () => {
      if (!sprites) sprites = createSprites();
      resize();
      gsap.killTweensOf(state);
      state.fade = 1;
      state.pos = -OFFSCREEN;
      renderCurtain();
      lastEdge = null;
      gsap.set(root, { visibility: "visible", pointerEvents: "auto" });
      // Kapanış başında polen cephesi perde kenarında (ekranın hemen üstünde) doğar
      const edge = height * (1 + state.pos);
      spawnMany(FRONT_START * maxPollen, edge - height * 0.15, edge + height * 0.15, edge, 0, COVER_ZONE, FRONT_CARRY);
      if (!drawing) {
        drawing = true;
        gsap.ticker.add(tick);
      }
    };

    // Boşta: ticker'dan çık, katmanı gizle, canvas'ı boşalt (bellekte yer tutmaz)
    const finish = () => {
      if (drawing) {
        drawing = false;
        gsap.ticker.remove(tick);
      }
      pool.forEach((pollen) => (pollen.active = false));
      spawnDebt = 0;
      canvas.width = canvas.height = 0;
      gsap.set(root, { clearProps: "visibility,pointerEvents" });
      gsap.set(curtain, { clearProps: "transform" });
    };

    const scrollToY = (y) => {
      const lenisInstance = lenisRef.current;
      if (lenisInstance) lenisInstance.scrollTo(y, { immediate: true, force: true });
      else window.scrollTo(0, y);
    };

    // Yeni sayfa gösterilene kadar bekle (en fazla PATH_TIMEOUT)
    const waitForPath = (path) =>
      new Promise((resolve) => {
        const done = () => {
          pathListeners.delete(check);
          clearTimeout(timer);
          resolve();
        };
        const check = () => pathRef.current === path && done();
        const timer = setTimeout(done, PATH_TIMEOUT);
        pathListeners.add(check);
        check();
      });

    const wait = (seconds) => new Promise((resolve) => gsap.delayedCall(seconds, resolve));

    // Gezinmeyi yap, gösterilecek sayfanın yolunu döndür
    const navigate = (request) => {
      if (request.type === "link") {
        routerRef.current.push(request.href, { scroll: false });
        return request.path;
      }
      // Geri/ileri: yakalanan popstate Next'e yeniden gönderilir; Next adresi window.location'dan okur
      replaying = true;
      try {
        window.dispatchEvent(new PopStateEvent("popstate", { state: window.history.state }));
      } finally {
        replaying = false;
      }
      return window.location.pathname;
    };

    const run = async () => {
      // 1. Kapanış
      phase = "cover";
      setPageCovered(true);
      positions.set(pathRef.current, window.scrollY);
      lenisRef.current?.stop();
      show();
      await gsap.to(state, { pos: 0, duration: COVER_DURATION, ease: EASE, onUpdate: renderCurtain });
      if (disposed) return;

      // 2. Ekran kapalı: sayfa değişir (bu sırada yeni bir gezinme istenirse ona da gidilir).
      // Önce en üste çıkılır: yeni sayfa eski kaydırma konumunda gösterilirse footer gibi kalıcı öğeler
      // ekrana kayar ve tarayıcı bunu yerleşim kayması (CLS) sayar; kaydırma ise sayılmaz.
      phase = "hold";
      scrollToY(0);
      let request;
      do {
        request = pending;
        pending = null;
        const path = navigate(request);
        await Promise.all([waitForPath(path), wait(MIN_HOLD)]);
        await nextFrames(2); // yeni sayfa çizildi
        if (disposed) return;
      } while (pending);
      scrollToY(request.type === "history" ? (positions.get(pathRef.current) ?? 0) : 0);

      // 3. Açılış: yeni sayfanın giriş animasyonları perde açılırken başlar
      phase = "reveal";
      let pageRevealed = false;
      const revealPage = () => {
        if (pageRevealed) return;
        pageRevealed = true;
        setPageCovered(false);
        emitPageReveal();
      };
      gsap.to(state, { fade: 0, duration: FADE_OUT, delay: REVEAL_DURATION * FADE_OUT_AT, ease: "power1.in" });
      await gsap.to(state, {
        pos: OFFSCREEN,
        duration: REVEAL_DURATION,
        ease: EASE,
        onUpdate() {
          renderCurtain();
          if (this.progress() >= PAGE_REVEAL_AT) revealPage();
        },
      });
      if (disposed) return;
      revealPage();

      phase = "idle";
      gsap.set(root, { pointerEvents: "none" });
      lenisRef.current?.start();
      // Açılış sırasında yeni gezinme istendiyse hemen yeni geçiş başlar
      if (pending) run();
    };

    const request = (next) => {
      pending = next;
      if (phase === "idle") run();
    };

    // Site içi link (TransitionLink): aynı sayfanın linki geçiş oynatmaz
    const unregister = registerPageTransition((href) => {
      const url = new URL(href, window.location.href);
      if (url.origin !== window.location.origin) return false;
      if (phase === "idle" && url.pathname === pathRef.current) return false;
      request({ type: "link", href, path: url.pathname });
      return true;
    });

    /*
      Geri/ileri: capture aşamasındaki dinleyici Next'in popstate dinleyicisinden önce çalışır.
      Olay durdurulur (eski sayfa ekranda kalır), perde kapanınca Next'e yeniden gönderilir.
      Sadece hash değişen ya da aynı sayfaya dönen olaylar durdurulmaz.
    */
    const onPopState = (event) => {
      if (replaying) return;
      if (phase === "idle" && window.location.pathname === pathRef.current) return;
      event.stopImmediatePropagation();
      request({ type: "history" });
    };
    window.addEventListener("popstate", onPopState, true);

    /*
      Kaydırmayı geçiş verir: tarayıcının geri/ileride kendi geri yüklemesi eski sayfayı perde gelmeden zıplatır.
      Sayfa yenilemede tarayıcının geri yüklemesi bozulmasın diye sayfadan ayrılırken mod auto'ya döner.
    */
    const previousRestoration = history.scrollRestoration;
    history.scrollRestoration = "manual";
    const onPageHide = () => (history.scrollRestoration = "auto");
    const onPageShow = () => (history.scrollRestoration = "manual");
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("pageshow", onPageShow);

    const onResize = () => drawing && resize();
    window.addEventListener("resize", onResize);

    return () => {
      disposed = true;
      unregister();
      window.removeEventListener("popstate", onPopState, true);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("resize", onResize);
      history.scrollRestoration = previousRestoration;
      gsap.killTweensOf(state);
      if (phase !== "idle") lenisRef.current?.start();
      setPageCovered(false);
      finish();
      pathListeners.clear();
      pathListenersRef.current = null;
    };
  }, []);

  /*
    Boşta gizli (invisible) ve tıklanamaz. Perde: üstte ve altta BAND kadar yumuşak kenarlı, ortası ekranı tam örter.
    Kenar yumuşaklığı smoothstep eğrisiyle (çizgi gibi başlangıç izi bırakmaz).
  */
  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="page-transition pointer-events-none invisible fixed inset-0 z-70"
    >
      <div className="page-transition__curtain absolute inset-x-0 top-[-6%] h-[112%] bg-[linear-gradient(to_bottom,rgb(44_40_37/0)_0%,rgb(44_40_37/0.156)_1.34%,rgb(44_40_37/0.5)_2.68%,rgb(44_40_37/0.844)_4.02%,var(--color-logo)_5.36%,var(--color-logo)_94.64%,rgb(44_40_37/0.844)_95.98%,rgb(44_40_37/0.5)_97.32%,rgb(44_40_37/0.156)_98.66%,rgb(44_40_37/0)_100%)]" ref={curtainRef} />
      <canvas ref={canvasRef} width={0} height={0} className="page-transition__pollen absolute inset-0 size-full" />
    </div>
  );
}
