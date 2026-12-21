import gsap from "gsap";

const ua = typeof navigator === "undefined" ? "" : navigator.userAgent;
const safari = /AppleWebKit.*Version\/.*Safari\//.test(ua) && !/Chrome|Chromium|Android/.test(ua);
// İlk ölçümden önce gereksiz bir WebGL bağlamı oluşturma.
let profile = safari ? "measuring" : "normal";
const listeners = new Set();

export function getFrameProfile() {
  return profile;
}

export function subscribeFrameRate(notify) {
  listeners.add(notify);
  return () => listeners.delete(notify);
}

// Safari pil modunu bildirmez. Mevcut GSAP döngüsünde gerçek kare sürelerini
// ölçerek düşük hız kalıcıysa yükü azalt, hız toparlanınca geri dön.
export function monitorSafariFrames(onChange) {
  if (!safari) return;

  let elapsed = 0;
  let frames = 0;
  let streak = 0;

  function reset() {
    elapsed = frames = streak = 0;
  }

  function setProfile(next) {
    if (profile === next) return;
    profile = next;
    onChange(next === "limited");
    listeners.forEach((notify) => notify());
  }

  function sample(_, deltaMs) {
    // Sekme değişikliği veya tek bir uzun duraklama ölçümü etkilemesin.
    if (document.hidden) return;
    elapsed += Math.min(deltaMs, 100);
    frames++;
    if (elapsed < 500) return;

    const fps = (frames * 1000) / elapsed;
    elapsed = frames = 0;
    // Yaklaşık 1 sn düşük hız, geri dönüş için 2 sn akıcı kareler.
    const limited = profile === "limited";
    if (profile === "measuring" && fps > 36) setProfile("normal");
    const switching = limited ? fps >= 48 : fps <= 36;
    streak = switching ? streak + 1 : 0;
    if (streak >= (limited ? 4 : 2)) {
      streak = 0;
      setProfile(limited ? "normal" : "limited");
    }
  }

  document.addEventListener("visibilitychange", reset);
  gsap.ticker.add(sample);
  return () => {
    gsap.ticker.remove(sample);
    document.removeEventListener("visibilitychange", reset);
    setProfile("measuring");
  };
}
