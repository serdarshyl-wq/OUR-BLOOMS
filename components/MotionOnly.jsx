"use client";

import { useSyncExternalStore } from "react";
import { getFrameProfile, subscribeFrameRate } from "./safariPower";

const query = "(prefers-reduced-motion: no-preference)";

function subscribe(notify) {
  const media = window.matchMedia(query);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

const motionAllowed = () => window.matchMedia(query).matches;
const fullEffectsAllowed = () => motionAllowed() && getFrameProfile() === "normal";
const serverSnapshot = () => false;

function subscribeFullEffects(notify) {
  const unsubscribeMotion = subscribe(notify);
  const unsubscribeFrames = subscribeFrameRate(notify);
  return () => {
    unsubscribeMotion();
    unsubscribeFrames();
  };
}

// Yalnızca efekt bileşenlerini bağla. Tercih değiştiğinde sayfa ve içerik
// yerinde kalır, efektlerin kendi temizleme işlevleri çalışır.
export default function MotionOnly({ children, fullEffects = false }) {
  const enabled = useSyncExternalStore(
    fullEffects ? subscribeFullEffects : subscribe,
    fullEffects ? fullEffectsAllowed : motionAllowed,
    serverSnapshot,
  );
  return enabled ? children : null;
}
