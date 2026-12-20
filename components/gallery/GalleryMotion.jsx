"use client";

import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/*
  Scroll mesafeleri ekran yüksekliğinin oranıdır. Sabitleme (--gallery-pin, page.jsx) =
  0.6 + 0.2 x (ızgaranın ilk satırındaki kart sayısı - 1) ekran: yazının yolculuğu ve ilk satırın kartları bu aralığa sığar.
*/
const TEXT_END = 0.35; // GALLERY, ilk bu kadar scroll'da halkanın ortasından sol üstteki başlık yerine gider
const FLY = 0.45; // bir kartın halkadan yerine uçuşu
const PIN_STEP = 0.2; // ilk satırda kartların yerine oturması arası (sayfa sabitken)
const ROW_STEP = 0.15; // sonraki satırlarda aynı satırdaki kartların oturması arası
const MIN_STEP = 0.08; // ardışık iki kartın oturması arasındaki en az mesafe
const LAND_MARGIN = 0.06; // sonraki satırlarda satırın ilk kartı, yeri ekranın altından bu kadar yukarıdayken oturur
const TOP_MARGIN = 0.03; // satırın son kartı oturduğunda yeri header'ın en az bu kadar altındadır
const LIFT_MARGIN = 0.05; // uçan kart, yerine vardığında halkanın en öndeki noktasından bu kadar (kamera uzaklığı oranı) önde
const FADE_FROM = 0.75; // boyutu halka kartından farklı olan yerde (dikey tablette son kart) geçiş bu ilerlemeden sonra
const RISE_DURATION = 0.8; // ad + fiyat ve etiket kendi kutularının altından gelir (About başlığı ile aynı)
const SPIN_PERIOD = 40000; // halkanın bir turu (ms): globals.css ring-spin ile aynı
const flight = gsap.parseEase("power2.inOut");

const clamp01 = (value) => Math.min(1, Math.max(0, value));
const wrap180 = (deg) => ((((deg + 180) % 360) + 360) % 360) - 180;

/*
  Gallery scroll'u: halka statik görünüme döner (kullanıcı tarifi + seçimleri).
  - İlk aralıkta sayfa sabit durur (sticky, page.jsx): GALLERY halkanın ortasından sol üstteki başlık yerine gider,
    ilk satırın kartları sırayla yerine oturur.
  - Sonra sayfa kayar; halka ekranda sabit kalır (sticky iz, GalleryRing). Sonraki kartlar, yerleri ekrana
    girdikçe sırayla halkadan kalkıp yerine oturur. Son kart oturunca halka boşalır, iz biter.
  - Kart, kalktığı an halkada nerede duruyorsa oradan uçar; uçarken eğimi, dönüşü ve derinliği çözülür, yerine
    düz ve tam boyutunda oturur (halka kartı = ızgara kartı kutusu). Oturunca ızgaradaki görsel gösterilir, halka
    kartı gizlenir; adı ve fiyatı kendi kutusunun altından gelir. Etiket ilk kartla gelir.
  - Hepsi scroll'a bağlıdır: yukarı kaydırınca kartlar halkaya, yazı ortaya döner.
  Halka dönmeye devam eder: uçan kart yokken CSS animasyonu döndürür (compositor); uçan kart varken dönüşü bu
  bileşen sürer (animasyon duraklatılıp zamanı her karede ilerletilir), uçan kartlar halkayla aynı karede hesaplanır.
  Giriş öncesi durum CSS ile çizilir (pending:, data-entrance="pending"); burada devralınır.
  Sayfayı bulmak için görünmez bir işaret elemanı bırakır (main'in içindedir).
*/
export default function GalleryMotion() {
  const markerRef = useRef(null);

  useLayoutEffect(() => {
    const page = markerRef.current.parentElement;
    /*
      CSS'teki giriş öncesi durumu devral: işaret kaldırılır, aynı durum aşağıda kurulur (aynı karede, arada çizim
      olmaz). İşaret her durumda kaldırılır; kalırsa elemanlar gizli kalırdı.
    */
    page.removeAttribute("data-entrance");

    const track = page.querySelector(".gallery-ring__track");
    const frame = page.querySelector(".gallery-ring__frame");
    const tilt = page.querySelector(".gallery-ring__tilt");
    const spinner = page.querySelector(".gallery-ring__spin");
    const ringCards = [...page.querySelectorAll(".gallery-ring__card")];
    const ringTitle = page.querySelector(".gallery-ring__title");
    const title = page.querySelector(".gallery__title");
    const pinned = page.querySelector(".gallery__pinned");
    const pinSpace = page.querySelector(".gallery__pin-space");
    const label = page.querySelector(".seasonal__label-inner");
    const cells = [...page.querySelectorAll(".seasonal__image")];
    const heads = [...page.querySelectorAll(".seasonal__card-head-inner")];
    const headerRow = document.querySelector(".header__row");
    let spin = spinner.getAnimations()[0]; // CSS ring-spin

    let alive = true;
    let geo = null; // ölçüler ve zamanlama (refresh)
    let jsSpin = false; // uçan kart varken dönüşü bu bileşen sürer
    let spinTime = 0;
    let titleLanded = null;
    let ringShown = true;
    let pinDone = null;
    const landed = cells.map(() => null);
    const faded = cells.map(() => false);
    const turnBase = cells.map(() => null); // uçuş boyunca kartın öne dönüş yönü sabit (360° katı)

    // Giriş öncesi durum: başlık ve görseller gizli, ad + fiyat ve etiket kutularının altında
    title.style.opacity = "0";
    cells.forEach((cell) => (cell.style.opacity = "0"));

    let rises = [];
    let labelRise = null;
    const ctx = gsap.context(() => {
      gsap.set([label, ...heads], { yPercent: 100 });
      const rise = (element) =>
        gsap.timeline({ paused: true }).fromTo(
          element,
          { yPercent: 100 },
          {
            yPercent: 0,
            duration: RISE_DURATION,
            ease: "power3.out",
            immediateRender: false,
            onComplete: () => gsap.set(element, { clearProps: "transform" }),
          },
        );
      rises = heads.map(rise);
      labelRise = rise(label);
    });

    const setRise = (timeline, element, shown, instant) => {
      if (instant) {
        timeline.progress(shown ? 1 : 0);
        if (shown) gsap.set(element, { clearProps: "transform" });
      } else if (shown) timeline.play();
      else timeline.reverse();
    };

    /*
      Son kart da oturunca boş halka kaldırılır (display: none). Sayfanın altında dönen 3D katman kalırsa tarayıcı
      üstündeki bütün içeriği ayrı katmanlara alır (overlap) ve yazılar statik görünümden farklı (gri tonlu kenar
      yumuşatmayla) çizilir. CSS animasyonu kaldırılınca sıfırlanır: geri gelince dönüş kaldığı açıdan devam eder.
    */
    const setRingShown = (shown) => {
      if (shown === ringShown) return;
      ringShown = shown;
      if (shown) {
        track.style.removeProperty("display");
        spin = spinner.getAnimations()[0];
        if (spin) spin.currentTime = spinTime;
      } else {
        if (spin) spinTime = spin.currentTime || 0;
        track.style.display = "none";
      }
    };

    // Ölçüler ve zamanlama: açılışta, boyut değişince ve fontlar yüklenince
    const refresh = () => {
      const vh = window.innerHeight;
      const scroll = window.scrollY;
      const pin = pinSpace.getBoundingClientRect().height;

      // Halka ve sabitleme CSS'teki haline döner (render yeniden kurar)
      setRingShown(true);
      pinDone = null;
      pinned.style.removeProperty("position");
      pinned.style.removeProperty("top");

      // JS'in yazdığı dönüşümler ölçmeden önce kaldırılır (halka kartı ve yazı CSS'teki yerine döner)
      ringCards.forEach((card) => card.style.removeProperty("transform"));
      ringTitle.style.removeProperty("transform");

      // İçerik (başlık + ızgara) sabitken scroll kadar aşağı kaymış görünür: sabitlenmemiş haliyle scroll 0'daki konum
      const contentTop = (rect) => rect.top + scroll - Math.min(scroll, pin);
      const cellRects = cells.map((cell) => cell.getBoundingClientRect());
      const tops = cellRects.map(contentTop);

      // Satır / sütun (aynı üst kenar = aynı satır)
      const grid = [];
      let row = -1;
      let col = 0;
      let rowTop = -Infinity;
      tops.forEach((top) => {
        if (Math.abs(top - rowTop) > 1) {
          row += 1;
          col = 0;
          rowTop = top;
        } else col += 1;
        grid.push({ row, col });
      });
      const firstRow = grid.filter((cell) => cell.row === 0).length;
      const maxCols = Math.max(...grid.map((cell) => cell.col)) + 1;

      /*
        Zamanlama (her kartın yerine oturduğu scroll değeri):
        - İlk satır sayfa sabitken, PIN_STEP arayla oturur; son kartı sabitlemenin sonunda.
        - Sonraki satırlarda satırın ilk kartı, yeri ekranın altından LAND_MARGIN yukarıdayken (tamamı görünür),
          diğerleri ROW_STEP arayla oturur (satır yukarı kaydıkça).
      */
      const cardHeight = cellRects[0].height;
      const landLine = vh - cardHeight - LAND_MARGIN * vh;
      const headerBottom = headerRow.getBoundingClientRect().bottom;
      const rowStep =
        maxCols > 1
          ? Math.max(0, Math.min(ROW_STEP * vh, (landLine - headerBottom - TOP_MARGIN * vh) / (maxCols - 1)))
          : 0;
      let previous = -Infinity;
      const schedule = grid.map(({ row: r, col: c }, i) => {
        let land = r === 0 ? pin - (firstRow - 1 - c) * PIN_STEP * vh : pin + tops[i] - landLine + c * rowStep;
        land = Math.max(land, previous + MIN_STEP * vh);
        previous = land;
        return land;
      });

      // Halka izi: halka son kart yerine oturana kadar ekranda sabit kalır
      const hold = schedule[schedule.length - 1];
      track.style.height = `${vh + hold}px`;
      // Halka sabitken (scroll <= hold) ekran konumları
      const ringShift = scroll - Math.min(scroll, hold);
      const frameRect = frame.getBoundingClientRect();
      const fx = frameRect.left + frameRect.width / 2;
      const fy = frameRect.top + ringShift + frameRect.height / 2;
      const ringTitleRect = ringTitle.getBoundingClientRect();
      const titleRect = title.getBoundingClientRect();

      // Halkanın duruşu: translateZ(-derinlik) rotateZ(yatıklık) rotateX(bakış) (GalleryRing)
      const tiltStyle = getComputedStyle(tilt);
      const tiltMatrix = new DOMMatrix(tiltStyle.transform);
      const camera = parseFloat(getComputedStyle(frame).perspective); // kamera, halka merkezinin bu kadar önünde
      const firstCard = new DOMMatrix(getComputedStyle(ringCards[0]).transform);
      const radius = Math.hypot(firstCard.m41, firstCard.m43);

      /*
        Halkanın kameraya en yakın noktası (dönerken ön sıradaki kartın kenarı). Geniş ekranda sayfa düzleminin
        (z = 0, yerine oturan kart) önüne geçer: uçan kart yaklaşırken onu örter, kart oturunca (ızgara görseli
        halkanın üstündedir) arkasında kalır. Bunu önlemek için uçan kart kameraya doğru öne alınır (flyMatrix).
      */
      const halfW = ringCards[0].offsetWidth / 2;
      const halfH = ringCards[0].offsetHeight / 2;
      let front = -Infinity;
      for (let a = 0; a < 360; a += 5) {
        const place = tiltMatrix.multiply(new DOMMatrix().rotateSelf(0, a, 0).translateSelf(0, 0, radius));
        [-1, 1].forEach((u) =>
          [-1, 1].forEach((v) => {
            front = Math.max(front, place.transformPoint(new DOMPoint(u * halfW, v * halfH, 0)).z);
          }),
        );
      }

      geo = {
        vh,
        pin,
        fx,
        fy,
        titleDx: titleRect.left - ringTitleRect.left,
        titleDy: contentTop(titleRect) - (ringTitleRect.top + ringShift),
        tiltInverse: tiltMatrix.inverse(),
        depth: -tiltMatrix.m43,
        camera,
        lift: (Math.max(front, 0) + LIFT_MARGIN * camera) / camera,
        tilt: parseFloat(tiltStyle.getPropertyValue("--ring-tilt")),
        pitch: parseFloat(tiltStyle.getPropertyValue("--ring-pitch")),
        cards: ringCards.map((card, i) => {
          const cardStyle = getComputedStyle(card);
          const cardMatrix = new DOMMatrix(cardStyle.transform); // rotateY(açı) translateZ(yarıçap)
          return {
            angle: parseFloat(cardStyle.getPropertyValue("--ring-a")),
            radius: Math.hypot(cardMatrix.m41, cardMatrix.m43),
            cx: cellRects[i].left + cellRects[i].width / 2,
            cy: tops[i] + cardHeight / 2,
            land: schedule[i],
            start: schedule[i] - FLY * vh,
            // Yeri halka kartından farklı boyutta (dikey tablette tam genişlik son kart): sonda geçişle değişir
            mismatch: Math.abs(cellRects[i].width - card.offsetWidth) > 1,
            faces: [...card.children],
          };
        }),
      };
    };

    // Halkanın o anki dönüşü (derece): ring-spin 0'dan -360'a
    const spinAngle = () =>
      spin ? (-360 * (((jsSpin ? spinTime : spin.currentTime) || 0) % SPIN_PERIOD)) / SPIN_PERIOD : 0;

    /*
      Uçan kartın dönüşümü. Halkadaki duruşu ile ızgaradaki duruşu arasında parametreler geçiş yapar:
      halkada: translateZ(-derinlik) rotateZ(yatıklık) rotateX(bakış) rotateY(dönüş + açı) translateZ(yarıçap)
      yerinde: translate(yerin halka merkezine uzaklığı), eğim / dönüş / derinlik sıfır (perspektifte tam boyut).
      Kart dönen halkanın içinde olduğu için halkanın o anki duruşunun tersiyle çarpılır.
      Öne alma: kart kameraya doğru, kamera merkezli küçültülerek yaklaştırılır (s = 1 - lift x q). Ekrandaki görüntüsü
      hiç değişmez (perspektifte her nokta kendi görüş çizgisi üzerinde kayar), sadece derinlik sırası değişir: yerine
      yaklaştıkça halkanın bütün kartlarının önünde kalır.
    */
    const flyMatrix = (card, q, angle, base, scroll) => {
      const k = 1 - q;
      const gx = card.cx - geo.fx;
      const gy = card.cy - scroll + Math.min(scroll, geo.pin) - geo.fy;
      const turn = angle + card.angle + base;
      const pose = new DOMMatrix()
        .translateSelf(gx * q, gy * q, -geo.depth * k)
        .rotateSelf(0, 0, geo.tilt * k)
        .rotateSelf(geo.pitch * k, 0, 0)
        .rotateSelf(0, turn * k, 0)
        .translateSelf(0, 0, card.radius * k);
      const s = 1 - geo.lift * q;
      const toward = new DOMMatrix()
        .translateSelf(0, 0, geo.camera)
        .scaleSelf(s, s, s)
        .translateSelf(0, 0, -geo.camera);
      return new DOMMatrix()
        .rotateSelf(0, -angle, 0)
        .multiplySelf(geo.tiltInverse)
        .multiplySelf(toward)
        .multiplySelf(pose);
    };

    const tick = (time, deltaTime) => {
      spinTime += deltaTime;
      spin.currentTime = spinTime;
      render();
    };

    // Uçan kart varken dönüşü bu bileşen sürer; yokken CSS animasyonu kaldığı yerden devam eder
    const setJsSpin = (on) => {
      if (!spin || on === jsSpin) return;
      jsSpin = on;
      if (on) {
        spinTime = spin.currentTime || 0;
        spin.pause();
        gsap.ticker.add(tick);
      } else {
        gsap.ticker.remove(tick);
        spin.currentTime = spinTime;
        spin.play();
      }
    };

    const render = (instant = false) => {
      if (!geo) return;
      const scroll = window.scrollY;
      const { vh } = geo;

      // GALLERY: halkanın ortasından başlık yerine; varınca sayfanın başlığı gösterilir
      const t = flight(clamp01(scroll / (TEXT_END * vh)));
      const titleIn = t >= 1;
      if (titleIn !== titleLanded) {
        titleLanded = titleIn;
        title.style.opacity = titleIn ? "1" : "0";
        ringTitle.style.visibility = titleIn ? "hidden" : "";
      }
      if (t > 0 && !titleIn) ringTitle.style.transform = `translate(${geo.titleDx * t}px, ${geo.titleDy * t}px)`;
      else ringTitle.style.removeProperty("transform");

      // Kartlar
      const progress = geo.cards.map((card) => clamp01((scroll - card.start) / (card.land - card.start)));
      const allLanded = progress.every((p) => p >= 1);
      if (!allLanded) setRingShown(true);
      setJsSpin(progress.some((p) => p > 0 && p < 1));
      const angle = spinAngle();

      geo.cards.forEach((card, i) => {
        const p = progress[i];
        const ringCard = ringCards[i];
        if (p > 0 && p < 1) {
          /*
            Kart kalktığı an halkada durduğu yerden kısa yoldan öne döner; yön uçuş boyunca sabit kalır (halka dönerken
            kart arkadan geçse de yön değişip ters dönmez).
          */
          if (turnBase[i] === null) turnBase[i] = wrap180(angle + card.angle) - (angle + card.angle);
          ringCard.style.transform = flyMatrix(card, flight(p), angle, turnBase[i], scroll).toString();
        } else {
          turnBase[i] = null;
          ringCard.style.removeProperty("transform");
        }

        // Boyutu farklı yer: uçuşun sonunda halka kartı söner, yer belirir
        if (card.mismatch) {
          const fade = p > 0 && p < 1 ? clamp01((p - FADE_FROM) / (1 - FADE_FROM)) : 0;
          if (fade > 0 || faded[i]) {
            faded[i] = fade > 0;
            card.faces.forEach((face) => (face.style.opacity = fade > 0 ? String(1 - fade) : ""));
            if (p < 1) cells[i].style.opacity = String(fade);
          }
        }

        const isLanded = p >= 1;
        if (isLanded === landed[i]) return;
        landed[i] = isLanded;
        ringCard.style.visibility = isLanded ? "hidden" : "";
        cells[i].style.opacity = isLanded ? "1" : card.mismatch && faded[i] ? cells[i].style.opacity : "0";
        setRise(rises[i], heads[i], isLanded, instant);
        if (i === 0) setRise(labelRise, label, isLanded, instant);
      });
      if (allLanded) setRingShown(false);

      /*
        Sabitleme bitince içerik sticky yerine aynı yerde relative durur (sticky sonu: boşluk kadar aşağıda). Görünüm
        aynıdır; sticky eleman ayrı katmana alındığı için yazılar statik görünümden farklı çizilirdi.
      */
      const pinOver = scroll >= geo.pin;
      if (pinOver !== pinDone) {
        pinDone = pinOver;
        if (pinOver) {
          pinned.style.position = "relative";
          pinned.style.top = `${geo.pin}px`;
        } else {
          pinned.style.removeProperty("position");
          pinned.style.removeProperty("top");
        }
      }
    };

    ctx.add(() => {
      ScrollTrigger.create({
        start: 0,
        end: "max",
        onUpdate: () => render(),
        onRefresh: () => {
          refresh();
          render();
        },
      });
    });

    refresh();
    render(true);
    document.fonts?.ready.then(() => {
      if (!alive) return;
      refresh();
      render();
    });

    return () => {
      alive = false;
      gsap.ticker.remove(tick);
      if (spin && jsSpin && spin.playState !== "idle") {
        spin.currentTime = spinTime;
        spin.play();
      }
      ctx.revert();
      [...ringCards, ringTitle].forEach((element) => {
        element.style.removeProperty("transform");
        element.style.removeProperty("visibility");
      });
      ringCards.forEach((card) => [...card.children].forEach((face) => face.style.removeProperty("opacity")));
      cells.forEach((cell) => cell.style.removeProperty("opacity"));
      title.style.removeProperty("opacity");
      track.style.removeProperty("height");
      track.style.removeProperty("display");
      pinned.style.removeProperty("position");
      pinned.style.removeProperty("top");
    };
  }, []);

  return <span ref={markerRef} hidden />;
}
