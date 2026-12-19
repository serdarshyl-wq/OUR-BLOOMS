/*
  Sayfa geçişinin ortak durumu (introState.js deseni).
  - Linkler (TransitionLink) geçişi startPageTransition ile başlatır; geçiş bileşeni (PageTransition) kendini kaydeder.
  - Perde kapalıyken gösterilen sayfaların giriş animasyonları perde açılırken başlar (onPageReveal).
*/
let transitionHandler = null;
let pageCovered = false; // perde kapanmaya başladı, henüz açılmadı
const revealListeners = new Set();

export function registerPageTransition(handler) {
  transitionHandler = handler;
  return () => {
    if (transitionHandler === handler) transitionHandler = null;
  };
}

// true dönerse geçiş başladı: Link'in kendi gezinmesi durdurulur (gezinmeyi geçiş yapar)
export function startPageTransition(href) {
  return transitionHandler ? transitionHandler(href) : false;
}

export function isPageCovered() {
  return pageCovered;
}

export function setPageCovered(covered) {
  pageCovered = covered;
}

export function onPageReveal(listener) {
  revealListeners.add(listener);
  return () => revealListeners.delete(listener);
}

export function emitPageReveal() {
  revealListeners.forEach((listener) => listener());
}
