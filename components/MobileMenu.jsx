"use client";

import TransitionLink from "@/components/TransitionLink";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";

/**
 * Mobil menü (Figma mobil önizlemesi): açılınca header tam genişlikte beyaz alana dönüşür,
 * ekran yüksekliğinin %50'sini kaplar; ikon X olur, header çizgisi gizlenir.
 * Linkler logo ile aynı hizada, alt alta, büyük yazı (text-h1 token'ı).
 * Kapanma: X'e basınca, linke tıklayınca, Escape ile veya sayfa değişince.
 * Görünürlük (hangi genişlikte var olduğu): styles/responsive/*.css (header__menu)
 * Animasyon yok.
 */
const MenuContext = createContext(null);

export function MobileMenuProvider({ children }) {
  const pathname = usePathname();
  // Menü açıldığı sayfaya bağlı: sayfa değişince kendiliğinden kapanır
  const [openPath, setOpenPath] = useState(null);
  const open = openPath === pathname;

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setOpenPath(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const value = {
    open,
    toggle: () => setOpenPath(open ? null : pathname),
    close: () => setOpenPath(null),
  };
  return <MenuContext.Provider value={value}>{children}</MenuContext.Provider>;
}

export function MobileMenuButton() {
  const { open, toggle } = useContext(MenuContext);
  return (
    <button
      type="button"
      aria-label={open ? "Close menu" : "Open menu"}
      aria-expanded={open}
      aria-controls="mobile-menu"
      onClick={toggle}
      className="header__menu hidden size-8 items-center justify-center text-foreground"
    >
      {open ? (
        // Kapat ikonu (Figma: 14x14, 2px çizgiler)
        <svg aria-hidden="true" viewBox="0 0 14 14" className="size-3.5 stroke-current" fill="none">
          <path d="M1 1l12 12M13 1L1 13" strokeWidth="2" />
        </svg>
      ) : (
        // Menü ikonu (referans: 24x17, 2px çizgiler)
        <svg aria-hidden="true" viewBox="0 0 24 17" className="h-4.25 w-6 fill-current">
          <rect y="0" width="24" height="2" />
          <rect y="7.5" width="24" height="2" />
          <rect y="15" width="24" height="2" />
        </svg>
      )}
    </button>
  );
}

export function MobileMenuPanel({ links }) {
  const { open, close } = useContext(MenuContext);
  if (!open) return null;
  // Header satırının altında; header'ın yatay boşluğu + satırla aynı px-4 ile linkler logo hizasında.
  // Beyaz alan (satır 71 + panel) ekranın %50'si; kısa ekranda linkler sığmazsa panel kendi içinde kayar.
  return (
    <nav
      id="mobile-menu"
      aria-label="Mobile"
      className="header__menu hidden h-[calc(50svh-4.4375rem)] flex-col overflow-y-auto px-4 pt-10"
    >
      <ul className="flex flex-col items-start gap-6 text-h1 font-semibold text-logo uppercase">
        {links.map(({ href, label }) => (
          <li key={href}>
            <TransitionLink href={href} onClick={close}>
              {label}
            </TransitionLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
