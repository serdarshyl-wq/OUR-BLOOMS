/*
  Intro ile hero animasyonlarının ortak durumu.

  Intro sadece ana sayfa tarayıcıda doğrudan açıldığında (ilk giriş / yenileme) oynar.
  Site içi geçişle ana sayfaya gelince oynamaz. Ölçüt: tarayıcının yüklediği belgenin adresi
  (navigation kaydı); site içi geçişler bu adresi değiştirmez.
*/
let introFinished = false; // bu belgede intro bir kez bittiyse site içi dönüşte tekrar oynamaz
let introRunning = false; // intro şu an oynuyor (hero girişleri intro'nun işaretini bekler)
const heroRevealListeners = new Set();

export function shouldPlayIntro() {
  if (typeof window === "undefined") return true; // sunucu: intro HTML'de gelir, ilk karede örter
  if (introFinished) return false;
  const [navigation] = performance.getEntriesByType("navigation");
  const documentUrl = navigation ? navigation.name : window.location.href;
  return new URL(documentUrl).pathname === "/";
}

export function isIntroFinished() {
  return introFinished;
}

export function isIntroRunning() {
  return introRunning;
}

export function setIntroRunning(running) {
  introRunning = running;
}

export function markIntroFinished() {
  introFinished = true;
  introRunning = false;
}

// Intro geçişi sırasında hero girişlerinin başlama anı
export function onIntroHeroReveal(listener) {
  heroRevealListeners.add(listener);
  return () => heroRevealListeners.delete(listener);
}

export function emitIntroHeroReveal() {
  heroRevealListeners.forEach((listener) => listener());
}
