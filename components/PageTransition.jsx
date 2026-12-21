"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useLenis } from "lenis/react";
import gsap from "gsap";
import { getFrameProfile } from "./safariPower";
import { emitPageReveal, registerPageTransition, setPageCovered } from "./pageTransitionState";

/*
  Sayfa geçişi: polen perdesi ve polenlerle yazılan sayfa ismi.
  1. Kapanış: alttan yoğun bir polen cephesi yükselir, arkasından beyaz perde sayfanın altından çıkıp tüm ekranı (header dahil) örter.
     Perdenin kenarı yumuşaktır; polenler perdenin üstünde de yükselir (paletin çiçek renklerinde; isim yeşil).
  2. Perde kapanırken polenler aşağıdan süzülüp ekranın ortasında gidilen sayfanın ismini yazar (HOME / ABOUT / GALLERY);
     isim yerine oturunca rüzgarla dalgalanır, okunacak kadar durur. Bu sırada sayfa perdenin altında değişir ve kaydırma
     konumu verilir (site içi linkte en üst, geri/ileride bırakılan yer). İsmi tanımlı olmayan sayfada isim yazılmaz.
  3. Açılış: perde yükselmeye devam edip üstten çıkar, yeni sayfa alttan üste açılır; isim dağılır, polenler yükselerek söner.
  - Linkler TransitionLink ile (Link onNavigate), tarayıcının geri/ileri tuşları popstate yakalanarak geçişe girer.
  - Polenler FooterPollen'in mantığının kopyasıdır (derinlik, sprite'lar, dalgalanma, salınım, parıldama); rüzgar alttan üste eser.
  - Boşta hiçbir iş yapılmaz: katman gizli, canvas boş (0x0), ticker'da fonksiyon yok.
*/

// ---------- Perde ----------

const BAND = 0.06; // perdenin üst ve alt yumuşak kenarı (ekran yüksekliğinin oranı); sınıflardaki top-[-6%] / h-[112%] ile aynı
const OFFSCREEN = 1 + BAND; // perdenin tamamen ekranın altında (başta) / üstünde (sonda) olduğu kayma (ekran yüksekliği cinsinden)
const COVER_DURATION = 0.75;
const MIN_HOLD = 0.15; // isim yazılmayacaksa perde kapalıyken en az bekleme (sn)
const REVEAL_DURATION = 0.85;
// Yeni sayfanın giriş animasyonları açılışın bu oranında başlar (sayfa alttan açılır: hero rozeti erken görünür)
const PAGE_REVEAL_AT = 0.2;
const EASE = "power3.inOut";
const PATH_TIMEOUT = 8000; // yeni sayfa gelmezse perde en fazla bu kadar bekler (ms)

// ---------- Sayfa ismi ----------

const PAGE_NAMES = { "/": "HOME", "/about": "ABOUT", "/gallery": "GALLERY" };
const FORM_AT = 0.55; // polenler kapanışın bu oranında isme doğru süzülmeye başlar
const FORM_STAGGER = 0.2; // polenler bu süreye yayılarak yola çıkar (sn)
const FORM_DURATION = 0.65; // her polenin yerine varma süresi (sn)
const NAME_READ = 0.5; // isim tamamlandıktan sonra okunacak kadar durur (sn)
// Kapanış bittikten sonra ismin tamamlanıp okunması için gereken bekleme
const NAME_HOLD = COVER_DURATION * FORM_AT + FORM_STAGGER + FORM_DURATION + NAME_READ - COVER_DURATION;
// Yazı: sayfa başlıkları gibi (Outfit, kalın, büyük harf, -0.02em harf aralığı); ekranın ortasında
const NAME_WEIGHT = 700;
const NAME_TRACKING = -0.02;
const NAME_MAX_WIDTH = 0.8; // ekran genişliğinin en fazla bu oranı
const NAME_MAX_SIZE = 0.2; // font boyutu ekran yüksekliğinin en fazla bu oranı
// Harfleri dolduran polenler: aralık font boyutuna göre (her ekranda harfler aynı yoğunlukta dolar)
const LETTER_STEP = 0.033; // polenler arası mesafe, font boyutunun oranı
const MIN_LETTER_STEP = 2.2; // px
const MAX_LETTER_POLLEN = 1500;
const LETTER_SIZE_FONT = 160; // harf polenlerinin tam boyutta olduğu font boyutu (px); küçük ekranda polenler de küçülür
const MIN_LETTER_SIZE_SCALE = 0.6;
const NAME_COLOR = 2; // isim tek ve güçlü renkle yazılır: yeşil #496D4A (COLORS sırası)
/*
  İsmin rüzgarla dalgalanması: harflerin içinden alttan üste ilerleyen esinti dalgaları.
  Polenler yana savrulur ve esintide hafifçe yukarı kalkar; esinti zamanla güçlenip zayıflar.
  Ölçüler font boyutuna göredir (her ekranda aynı oranda dalgalanır, isim okunur kalır).
*/
const NAME_SWAY = 0.075; // yana savrulma, font boyutunun oranı
const NAME_LIFT = 0.045; // yukarı kalkma, font boyutunun oranı
const NAME_WAVE = 1.6; // esinti dalgasının boyu, font boyutu cinsinden
const NAME_WAVE_SPEED = 4; // dalganın ilerleme hızı (rad/sn)
/*
  İsmin kayboluşu (açılışta): isim rüzgarla dalgalanmaya devam eder, esinti güçlenir;
  polenler sırayla kopup hızlanarak yükselir, böylece isim birden dağılmaz ve hareketi hiç durmaz.
  Diğer polenlerden ayrı ve daha uzun sürede söner.
*/
const NAME_RELEASE_RISE = [0.02, 0.1]; // kopan polenin ilk yükseliş hızı (ekran yüksekliği / sn)
const NAME_DISSOLVE_ACCEL = [0.05, 0.25]; // rüzgarla hızlanması (ekran yüksekliği / sn²)
const NAME_DISSOLVE_STAGGER = 0.35; // polenler bu süreye yayılarak kopar (sn)
const NAME_DISSOLVE_GUST = 1; // kopan polende dalgalanma bu oranda güçlenir (1 sn içinde)
const NAME_DRIFT_RISE = [0.03, 0.09]; // serbest kalan isim poleninin sakin yükseliş hızı (ekran yüksekliği / sn)
const NAME_RELEASE_SPREAD = 0.015; // yana savrulma hızı, ekran genişliğinin oranı (en çok)
const NAME_FADE_AT = 0.5; // açılışın bu oranında isim sönmeye başlar
const NAME_FADE_OUT = 1.3; // sn

// ---------- Polen (FooterPollen'den) ----------

// Renkler: paletin çiçek renkleri, beyaz perdede canlı durur; her polen bunlardan birini eşit olasılıkla alır
const COLORS = [
  "255, 200, 0", // #FFC800 sarı
  "211, 113, 44", // #D3712C turuncu
  "73, 109, 74", // #496D4A yeşil
  "119, 46, 155", // #772E9B mor
  "2, 72, 170", // #0248AA mavi
];

/*
  Beyaz perdede bulanık iri polen leke gibi durur: polenlerin çoğu nettir;
  sadece çok yakındakiler yumuşaktır, onlar da küçük ve açık çizilir (derinlik hissi)
*/
const POLLEN_SIZE = [1.6, 6.5]; // px: en küçük + derinliğe göre eklenen
const SOFT_DEPTH = 0.85; // bundan yakın polenler yumuşak
const SOFT_SIZE = 0.6;
const SOFT_ALPHA = 0.5;

// Yoğunluk: ekran alanına göre en fazla polen sayısı, sınırlarla
const PIXELS_PER_POLLEN = 333;
const MIN_POLLEN = 600;
const MAX_POLLEN = 2700;

// Sakin yükseliş hızı: ekran yüksekliğinin saniyedeki oranı (uzak → yakın)
const RISE_FAR = 0.05;
const RISE_NEAR = 0.16;

/*
  Perde kenarının rüzgarı (kapanış): kenarın arkasında ve önünde bu mesafelerde (ekran yüksekliğinin oranı)
  polenleri kenarla birlikte yukarı taşır; kenardan uzaklaştıkça etkisi söner.
  Her polenin taşınma payı (kenar hızına oranı) farklıdır:
  - öndekiler (> 1) kenarın önüne geçip polen cephesini oluşturur,
  - kenardakiler (~1) kenarla birlikte gider (tozlu kenar),
  - geridekiler (< 1) geride kalıp perdenin üstünde yükselir.
*/
const COVER_ZONE = [0.22, 0.35]; // [arka (perdenin üstü, kenarın altı), ön (sayfanın üstü, kenarın üstü)]

// Taşınma payı dağılımı: [oran, en az, en çok]
const FRONT_CARRY = [
  [0.45, 1.1, 1.8], // önde
  [0.25, 0.95, 1.05], // kenarda
  [0.3, 0.5, 0.9], // geride
];

// Doğum: en fazla polen sayısının oranı olarak
const FRONT_START = 0.35; // kapanış başında perde kenarında
const FRONT_DENSITY = 0.6; // kapanışta kenar bir ekran boyu ilerledikçe
const TRAIL_DENSITY = 0.45; // açılışta yükselen perdenin alt kenarından dökülen, kenar bir ekran boyu ilerledikçe
const TRAIL_KICK = 0.5; // perdenin kenarından dökülen polenlerin ilk yükseliş hızı (ekran yüksekliği / sn, en çok)
const HOLD_RATE = 0.15; // perde kapalıyken alttan, saniyede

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

// Kenarın rüzgar etkisi (0-1): u = polenin kenara uzaklığı / ekran yüksekliği (+ hareket yönünde, yani yukarıda önde)
const influence = (u, zone) => {
  const s = u < 0 ? 1 - clamp01(-u / zone[0]) : 1 - clamp01(u / zone[1]);
  return s * s * (3 - 2 * s);
};

/*
  Polen sprite'ları: her renk için 2 yumuşaklıkta radyal gradyan, bir kez çizilir.
  0 = net, 1 = yumuşak (çok yakın; alan derinliği)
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
];
// Yumuşak sprite aynı görünür boyut için daha büyük çizilir
const SPRITE_SCALE = [1, 1.6];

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
    let formCall = null; // isim yazımının zamanlayıcısı
    const positions = new Map(); // sayfa yolu → bırakılan kaydırma konumu (geri/ileri için)

    // pos: perdenin kayması (ekran yüksekliği cinsinden): OFFSCREEN (altta) → 0 (kapalı) → -OFFSCREEN (üstte)
    // fade: polenlerin, nameFade: dağılan isim polenlerinin sönmesi
    const state = { pos: OFFSCREEN, fade: 1, nameFade: 1 };
    const setCurtainY = gsap.quickSetter(curtain, "yPercent");
    const renderCurtain = () => setCurtainY((state.pos / (1 + 2 * BAND)) * 100);

    // Gezinmenin varacağı sayfanın yolu (geri/ileride adres zaten değişmiştir)
    const requestPath = (request) => (request.type === "link" ? request.path : window.location.pathname);

    // ---------- Polen sistemi ----------

    let width = 0;
    let height = 0;
    let maxPollen = MIN_POLLEN;
    let lightweight = false;
    let sprites = null;
    const pool = [];
    let time = 0;
    let spawnDebt = 0;
    let lastEdge = null;

    const spawn = (pollen, x, y, edge, edgeSpeed, zone, carry, kick) => {
      const depth = Math.random() ** 1.6; // uzak polenler daha çok
      pollen.active = true;
      pollen.fromName = false;
      pollen.x = x;
      pollen.y = y;
      pollen.vx = 0;
      pollen.depth = depth;
      pollen.softness = depth > SOFT_DEPTH ? 1 : 0;
      pollen.size =
        (POLLEN_SIZE[0] + depth ** 1.5 * POLLEN_SIZE[1]) * random(0.8, 1.1) * (pollen.softness ? SOFT_SIZE : 1);
      // Kenarın rüzgarıyla taşınma payı; yakın polenler biraz daha çok taşınır (derinlik hissi)
      const share = carry ? pickCarry(carry) : 0;
      pollen.carry = share * (0.92 + 0.16 * depth);
      pollen.color = Math.floor(Math.random() * COLORS.length);
      pollen.alpha = (0.6 + 0.4 * depth) * (pollen.softness ? SOFT_ALPHA : 1);
      pollen.rise = RISE_FAR + (RISE_NEAR - RISE_FAR) * depth;
      pollen.phase = random(0, Math.PI * 2);
      pollen.frequency = random(0.6, 1.6);
      pollen.wobble = random(2, 6); // dönerek süzülme: küçük dairesel salınım
      pollen.twinklePhase = random(0, Math.PI * 2);
      pollen.twinkleFrequency = random(1.5, 4);
      pollen.twinkleAmount = 0.25;
      pollen.age = 0;
      // Doğduğu yerdeki rüzgar hızıyla başlar (kenarın gerisinde kalıp yığılmasın); yukarı yön eksi
      const k = zone ? influence((edge - y) / height, zone) : 0;
      pollen.vy = -pollen.rise * height + k * edgeSpeed * pollen.carry - random(0.3, 1) * kick * height;
    };

    const spawnMany = (count, minY, maxY, edge, edgeSpeed, zone, carry, kick) => {
      spawnDebt += count;
      for (let i = 0; i < pool.length && spawnDebt >= 1; i++) {
        if (!pool[i].active) {
          spawn(pool[i], random(0, width), random(minY, maxY), edge, edgeSpeed, zone, carry, kick);
          spawnDebt--;
        }
      }
      spawnDebt = Math.min(spawnDebt, 1); // havuz doluysa borç birikmez
    };

    const resize = () => {
      const rect = root.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, lightweight ? 1 : MAX_DPR);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      maxPollen = Math.max(MIN_POLLEN, Math.min(MAX_POLLEN, Math.round((width * height) / PIXELS_PER_POLLEN)));
      if (lightweight) maxPollen = Math.round(maxPollen * 0.4);
      if (!drawing && pool.length > maxPollen) pool.length = maxPollen;
      while (pool.length < maxPollen) pool.push({ active: false });
    };

    // ---------- Sayfa ismi: harfleri dolduran polenler ----------

    const letters = []; // harf polenleri (havuz, yeniden kullanılır)
    let letterCount = 0;
    let formTime = 0;
    let dissolving = false; // açılışta isim rüzgarla dağılıyor
    let dissolveTime = 0;
    let nameSize = 0; // ismin font boyutu (px)
    let textCanvas = null;

    // İsmi gizli bir canvas'a yazıp harflerin içinden polen noktaları seçer (ekranın ortasında)
    const sampleName = (name) => {
      if (!textCanvas) textCanvas = document.createElement("canvas");
      const text = textCanvas.getContext("2d", { willReadFrequently: true });
      const family = getComputedStyle(document.body).fontFamily;
      const setFont = (size) => {
        text.font = `${NAME_WEIGHT} ${size}px ${family}`;
        text.letterSpacing = `${NAME_TRACKING * size}px`;
      };
      setFont(100);
      const size = Math.min(height * NAME_MAX_SIZE, ((width * NAME_MAX_WIDTH) / text.measureText(name).width) * 100);
      setFont(size);
      const metrics = text.measureText(name);
      const ascent = metrics.actualBoundingBoxAscent;
      const inkHeight = ascent + metrics.actualBoundingBoxDescent;
      const pad = 4;
      textCanvas.width = Math.ceil(metrics.width + pad * 2);
      textCanvas.height = Math.ceil(inkHeight + pad * 2);
      setFont(size); // canvas boyutu değişince ayarlar sıfırlanır
      text.fillStyle = "#fff";
      text.fillText(name, pad, pad + ascent);
      // Düşük çözünürlükte ince harflerin polenleri kesintiye uğramasın.
      if (lightweight) {
        text.lineWidth = size * 0.045;
        text.strokeText(name, pad, pad + ascent);
      }
      const { data, width: textWidth, height: textHeight } = text.getImageData(0, 0, textCanvas.width, textCanvas.height);
      const inside = (x, y) => {
        const px = Math.round(x);
        const py = Math.round(y);
        return px >= 0 && py >= 0 && px < textWidth && py < textHeight && data[(py * textWidth + px) * 4 + 3] > 128;
      };

      const step = Math.max(MIN_LETTER_STEP, size * LETTER_STEP);
      const left = (width - textWidth) / 2;
      const top = (height - textHeight) / 2;
      const points = [];
      for (let y = step / 2; y < textHeight; y += step) {
        for (let x = step / 2; x < textWidth; x += step) {
          const px = x + random(-0.35, 0.35) * step;
          const py = y + random(-0.35, 0.35) * step;
          if (inside(px, py)) points.push([left + px, top + py]);
        }
      }
      // Fazlası rastgele elenir
      const limit = lightweight ? 900 : MAX_LETTER_POLLEN;
      while (points.length > limit) points.splice(Math.floor(Math.random() * points.length), 1);
      return { points, size };
    };

    // Polenler aşağıdan süzülüp harflerin yerine oturur
    const formName = (name) => {
      releaseLetters();
      const { points, size } = sampleName(name);
      const sizeScale = Math.max(MIN_LETTER_SIZE_SCALE, Math.min(1, size / LETTER_SIZE_FONT));
      nameSize = size;
      formTime = 0;
      dissolving = false;
      letterCount = points.length;
      for (let i = 0; i < letterCount; i++) {
        if (!letters[i]) letters[i] = {};
        const p = letters[i];
        const [targetX, targetY] = points[i];
        p.targetX = targetX;
        p.targetY = targetY;
        p.startX = Math.min(width, Math.max(0, targetX + random(-0.25, 0.25) * width));
        p.startY = targetY + random(0.35, 0.8) * height;
        p.x = p.startX;
        p.y = p.startY;
        p.windX = 0; // rüzgarın o anki savurması (dağılırken konuma katılır)
        p.windY = 0;
        p.gust = random(0.7, 1.3); // her polen rüzgara biraz farklı kapılır (harfler katı bir şekil gibi bükülmez)
        // Açılışta kopuş: ne zaman koptuğu, yana kayması, yükselişi ve hızlanması
        p.dissolveDelay = random(0, NAME_DISSOLVE_STAGGER);
        p.driftVX = random(-1, 1) * NAME_RELEASE_SPREAD * width;
        p.driftRise = random(...NAME_RELEASE_RISE) * height;
        p.driftAccel = random(...NAME_DISSOLVE_ACCEL) * height;
        p.driftX = 0;
        p.driftY = 0;
        p.delay = random(0, FORM_STAGGER);
        p.curve = random(-1, 1) * 0.08 * width; // yol boyunca yana savrulma
        // Harfler okunaklı olsun: küçük, net, tek renk polen
        p.size = random(2.2, 4) * sizeScale * (lightweight ? 1.2 : 1);
        p.softness = 0;
        p.color = NAME_COLOR;
        p.alpha = random(0.8, 1);
        p.phase = random(0, Math.PI * 2);
        p.frequency = random(0.6, 1.6);
        p.wobble = random(0.6, 1.6);
        p.twinklePhase = random(0, Math.PI * 2);
        p.twinkleFrequency = random(1.5, 4);
        p.twinkleAmount = 0.15;
      }
    };

    /*
      Harf polenleri serbest polene döner (aynı konum ve salınımla, sıçramadan) ve rüzgarla yavaşça yükselir:
      perde kapalıyken başka bir sayfa istenip isim değişince, ya da isim sönmeden yeni geçiş başlayınca
      (o anki sönüklüğüyle: fade).
    */
    const releaseLetters = (fade = 1) => {
      let cursor = 0;
      for (let i = 0; i < letterCount; i++) {
        const letter = letters[i];
        while (cursor < pool.length && pool[cursor].active) cursor++;
        if (cursor === pool.length) pool.push({ active: false });
        const p = pool[cursor];
        const depth = random(0.2, 0.7);
        p.active = true;
        p.fromName = true;
        p.x = letter.x + letter.driftX + letter.windX;
        p.y = letter.y + letter.driftY + letter.windY;
        p.vx = random(-1, 1) * NAME_RELEASE_SPREAD * width;
        p.vy = -random(...NAME_RELEASE_RISE) * height;
        p.depth = depth;
        p.rise = random(...NAME_DRIFT_RISE);
        p.carry = 0;
        p.size = letter.size;
        p.softness = letter.softness;
        p.color = letter.color;
        p.alpha = letter.alpha * fade;
        p.phase = letter.phase;
        p.frequency = letter.frequency;
        p.wobble = letter.wobble;
        p.twinklePhase = letter.twinklePhase;
        p.twinkleFrequency = letter.twinkleFrequency;
        p.twinkleAmount = letter.twinkleAmount;
        p.age = FADE_IN;
      }
      letterCount = 0;
    };

    const draw = (p, x, y, alpha) => {
      const size = p.size * SPRITE_SCALE[p.softness];
      context.globalAlpha = alpha;
      context.drawImage(sprites[p.color][p.softness], x - size / 2, y - size / 2, size, size);
    };

    const tick = (_time, deltaMs) => {
      const dt = Math.min(deltaMs / 1000, 0.05);
      time += dt;

      // Perdenin kenarı: kapanışta üst kenar alttan yükselir (rüzgarı polenleri taşır),
      // açılışta alt kenar yükselip sayfayı alttan üste açar
      const edge = phase === "cover" ? height * state.pos : phase === "reveal" ? height * (1 + state.pos) : null;
      const zone = phase === "cover" ? COVER_ZONE : null;
      const edgeSpeed = edge !== null && lastEdge !== null && dt > 0 ? (edge - lastEdge) / dt : 0;
      const travel = edge !== null && lastEdge !== null ? Math.abs(edge - lastEdge) / height : 0;

      // Kapanışta kenar ilerledikçe kenarda polen doğar; açılışta yükselen alt kenardan polen dökülür;
      // perde kapalıyken alttan seyrek yükselir
      if (phase === "cover" && travel) {
        const maxY = edge + height * 0.08;
        spawnMany(FRONT_DENSITY * maxPollen * travel, edge - height * 0.06, maxY, edge, edgeSpeed, zone, FRONT_CARRY, 0);
      } else if (phase === "reveal" && travel && edge > 0) {
        const maxY = edge + height * 0.03;
        spawnMany(TRAIL_DENSITY * maxPollen * travel, edge - height * 0.01, maxY, null, 0, null, null, TRAIL_KICK);
      } else if (phase === "hold") {
        spawnMany(HOLD_RATE * maxPollen * dt, height + 4, height + 12, null, 0, null, null, 0);
      }
      lastEdge = edge;

      context.clearRect(0, 0, width, height);

      for (let i = 0; i < pool.length; i++) {
        const p = pool[i];
        if (!p.active) continue;
        p.age += dt;

        // Rüzgar (alttan üste): kapanışta kenara yakın polenler kenarla taşınır, diğerleri sakin yükselir.
        // Hız rüzgara ani değil, savrularak uyar.
        const k = zone ? influence((edge - p.y) / height, zone) : 0;
        const target = -p.rise * height + k * edgeSpeed * p.carry;
        p.vy += (target - p.vy) * (1 - Math.exp(-dt * (3 + 9 * k)));
        p.vx *= Math.exp(-dt * 2); // dağılırken yana savrulma söner

        // Akış gürültüsü (yatayda): dalgalanma, kıvrılma; esintide daha çok savrulur
        const depthScale = 0.5 + p.depth;
        const flowX =
          Math.sin(p.y * 0.003 + time * 0.6 + p.phase) * 14 + Math.sin(p.y * 0.007 - time * 0.9 + p.x * 0.012) * 8;
        p.x += (flowX * depthScale * (1 + 2.5 * k) + Math.sin(time * 0.7 + p.phase) * 6 + p.vx) * dt;
        p.y += p.vy * dt;

        if (p.y < -40) {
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
        const twinkle = 1 - p.twinkleAmount + p.twinkleAmount * Math.sin(time * p.twinkleFrequency + p.twinklePhase);
        const fade = p.fromName ? state.nameFade : state.fade;
        const alpha = p.alpha * twinkle * clamp01(p.age / FADE_IN) * fade;
        if (alpha > 0.01) draw(p, x, y, alpha);
      }

      /*
        Sayfa ismi: harf polenleri yollarında süzülür, yerlerine yavaşlayarak oturur ve rüzgarla dalgalanır.
        Esinti dalgaları harflerin içinden alttan üste geçer (dalganın evresi y + zamanla ilerler);
        polen yerine yaklaştıkça rüzgara kapılır, böylece yoldan dalgaya sıçramadan geçer.
        Açılışta dalgalanma sürer ve güçlenir; polenler sırayla kopup hızlanarak yükselir (hareket hiç durmaz).
      */
      if (letterCount) {
        formTime += dt;
        if (dissolving) dissolveTime += dt;
        const waveNumber = (Math.PI * 2) / (nameSize * NAME_WAVE);
        const sway = nameSize * NAME_SWAY;
        const lift = nameSize * NAME_LIFT;
        const strength = 0.7 + 0.3 * Math.sin(time * 1.1) * Math.sin(time * 0.43 + 1); // esinti güçlenip zayıflar
        for (let i = 0; i < letterCount; i++) {
          const p = letters[i];
          const t = clamp01((formTime - p.delay) / FORM_DURATION);
          const eased = 1 - (1 - t) ** 3;
          p.x = p.startX + (p.targetX - p.startX) * eased + Math.sin(eased * Math.PI) * p.curve;
          p.y = p.startY + (p.targetY - p.startY) * eased;
          let boost = 1;
          if (dissolving) {
            const s = Math.max(0, dissolveTime - p.dissolveDelay);
            p.driftX = p.driftVX * s;
            p.driftY = -(p.driftRise * s + 0.5 * p.driftAccel * s * s);
            boost = 1 + Math.min(s, 1) * NAME_DISSOLVE_GUST;
          }
          const wave = p.y * waveNumber + p.x * waveNumber * 0.35 + time * NAME_WAVE_SPEED;
          const gust = strength * p.gust * eased * boost;
          p.windX = (Math.sin(wave) * 0.75 + Math.sin(wave * 2.3 + p.phase) * 0.25) * sway * gust;
          p.windY = -(0.5 + 0.5 * Math.sin(wave + 1.2)) * lift * gust;
          const swirl = time * p.frequency + p.phase;
          const x = p.x + p.driftX + p.windX + Math.sin(swirl * 1.3) * p.wobble;
          const y = p.y + p.driftY + p.windY + Math.cos(swirl) * p.wobble;
          const twinkle = 1 - p.twinkleAmount + p.twinkleAmount * Math.sin(time * p.twinkleFrequency + p.twinklePhase);
          const alpha = p.alpha * twinkle * clamp01(t / 0.3) * state.nameFade;
          if (alpha > 0.01) draw(p, x, y, alpha);
        }
      }
      context.globalAlpha = 1;

      // Açılış bitti, polenler ve isim söndü: geçiş katmanı tamamen kapanır
      if (phase === "idle" && state.fade <= 0 && state.nameFade <= 0) finish();
    };

    // ---------- Katman ----------

    const show = () => {
      // Perde açıkken çözünürlüğü ve harflerin yoğunluğunu değiştirme.
      if (!drawing) lightweight = getFrameProfile() === "limited";
      if (!sprites) sprites = createSprites();
      resize();
      gsap.killTweensOf(state);
      // Önceki geçişin ismi sönmeden yeni geçiş başladıysa o anki sönüklüğüyle serbest kalıp yükselir
      if (letterCount) releaseLetters(state.nameFade);
      dissolving = false;
      state.fade = 1;
      state.nameFade = 1;
      state.pos = OFFSCREEN;
      renderCurtain();
      lastEdge = null;
      gsap.set(root, { visibility: "visible", pointerEvents: "auto" });
      // Kapanış başında polen cephesi perde kenarında (ekranın hemen altında) doğar
      const edge = height * state.pos;
      spawnMany(FRONT_START * maxPollen, edge - height * 0.15, edge + height * 0.15, edge, 0, COVER_ZONE, FRONT_CARRY, 0);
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
      letterCount = 0;
      dissolving = false;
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
      // 1. Kapanış; perde kapanırken polenler gidilecek sayfanın ismini yazmaya başlar
      phase = "cover";
      setPageCovered(true);
      positions.set(pathRef.current, window.scrollY);
      lenisRef.current?.stop();
      show();
      let name = null;
      formCall = gsap.delayedCall(COVER_DURATION * FORM_AT, () => {
        name = PAGE_NAMES[requestPath(pending)] ?? null;
        if (name) formName(name);
      });
      await gsap.to(state, { pos: 0, duration: COVER_DURATION, ease: EASE, onUpdate: renderCurtain });
      if (disposed) return;

      // 2. Ekran kapalı: sayfa değişir (bu sırada yeni bir gezinme istenirse ona da gidilir).
      // Önce en üste çıkılır: yeni sayfa eski kaydırma konumunda gösterilirse footer gibi kalıcı öğeler
      // ekrana kayar ve tarayıcı bunu yerleşim kayması (CLS) sayar; kaydırma ise sayılmaz.
      phase = "hold";
      scrollToY(0);
      let request;
      let hold = name ? NAME_HOLD : MIN_HOLD;
      do {
        request = pending;
        pending = null;
        const path = navigate(request);
        // Bu arada başka bir sayfa istendiyse isim ona göre yeniden yazılır
        const nextName = PAGE_NAMES[path] ?? null;
        if (nextName !== name) {
          name = nextName;
          if (name) formName(name);
          else releaseLetters();
          hold = name ? FORM_STAGGER + FORM_DURATION + NAME_READ : MIN_HOLD;
        }
        await Promise.all([waitForPath(path), wait(hold)]);
        await nextFrames(2); // yeni sayfa çizildi
        if (disposed) return;
        hold = MIN_HOLD;
      } while (pending);
      scrollToY(request.type === "history" ? (positions.get(pathRef.current) ?? 0) : 0);

      // 3. Açılış: perde yükselmeye devam edip üstten çıkar (sayfa alttan üste açılır); isim rüzgarla dalgalanmayı
      // sürdürerek dağılır ve yükselir; yeni sayfanın giriş animasyonları perde açılırken başlar
      phase = "reveal";
      dissolving = true;
      dissolveTime = 0;
      let pageRevealed = false;
      const revealPage = () => {
        if (pageRevealed) return;
        pageRevealed = true;
        setPageCovered(false);
        emitPageReveal();
      };
      gsap.to(state, { fade: 0, duration: FADE_OUT, delay: REVEAL_DURATION * FADE_OUT_AT, ease: "power1.in" });
      gsap.to(state, { nameFade: 0, duration: NAME_FADE_OUT, delay: REVEAL_DURATION * NAME_FADE_AT, ease: "power1.in" });
      await gsap.to(state, {
        pos: -OFFSCREEN,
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
      formCall?.kill();
      gsap.killTweensOf(state);
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!reduced && phase !== "idle") lenisRef.current?.start();
      setPageCovered(false);
      finish();
      pathListeners.clear();
      pathListenersRef.current = null;
      // Tercih perde kapanırken değişirse tıklamayı veya geri/ileri isteğini kaybetme.
      if (pending && reduced) {
        if (pending.type === "link") routerRef.current.push(pending.href);
        else navigate(pending);
      }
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
      <div
        ref={curtainRef}
        className="page-transition__curtain absolute inset-x-0 top-[-6%] h-[112%] bg-[linear-gradient(to_bottom,rgb(255_255_255/0)_0%,rgb(255_255_255/0.156)_1.34%,rgb(255_255_255/0.5)_2.68%,rgb(255_255_255/0.844)_4.02%,var(--color-background)_5.36%,var(--color-background)_94.64%,rgb(255_255_255/0.844)_95.98%,rgb(255_255_255/0.5)_97.32%,rgb(255_255_255/0.156)_98.66%,rgb(255_255_255/0)_100%)]"
      />
      <canvas ref={canvasRef} width={0} height={0} className="page-transition__pollen absolute inset-0 size-full" />
    </div>
  );
}
