"use client";

import Link from "next/link";
import { startPageTransition } from "./pageTransitionState";

/*
  Sayfa geçişli link: site içi gezinmede önce perde kapanır, sayfa perdenin altında değişir (PageTransition).
  Yeni sekmede açma (Ctrl/Cmd + tık) gibi durumlarda onNavigate çalışmaz, link normal davranır.
*/
export default function TransitionLink({ href, onNavigate, ...props }) {
  return (
    <Link
      href={href}
      onNavigate={(event) => {
        onNavigate?.(event);
        if (startPageTransition(href)) event.preventDefault();
      }}
      {...props}
    />
  );
}
