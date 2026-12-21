"use client";

import { useSyncExternalStore } from "react";

const query = "(prefers-reduced-motion: no-preference)";

function subscribe(notify) {
  const media = window.matchMedia(query);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

const motionAllowed = () => window.matchMedia(query).matches;
const serverSnapshot = () => false;

// Yalnızca efekt bileşenlerini bağla. Tercih değiştiğinde sayfa ve içerik
// yerinde kalır, efektlerin kendi temizleme işlevleri çalışır.
export default function MotionOnly({ children }) {
  const enabled = useSyncExternalStore(subscribe, motionAllowed, serverSnapshot);
  return enabled ? children : null;
}
