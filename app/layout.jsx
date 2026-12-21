import localFont from "next/font/local";
import "lenis/dist/lenis.css";
import "./globals.css";
import LenisProvider from "@/components/LenisProvider";
import MotionOnly from "@/components/MotionOnly";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PageTransition from "@/components/PageTransition";

// Tüm metinler
const outfit = localFont({
  src: "../public/fonts/Outfit_Complete/Outfit_Complete/Fonts/WEB/fonts/Outfit-Variable.woff2",
  weight: "100 900",
  variable: "--font-outfit",
  display: "swap",
});

// Sadece logo
const caprasimo = localFont({
  src: "../public/fonts/Caprasimo/Caprasimo-Regular.woff2",
  weight: "400",
  variable: "--font-caprasimo",
  display: "swap",
});

export const metadata = {
  title: "Our Blooms",
  description: "Our Blooms",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${outfit.variable} ${caprasimo.variable} h-full antialiased scrollbar-none [&::-webkit-scrollbar]:hidden`}
    >
      <body className="min-h-full flex flex-col font-sans">
        <Header />
        <MotionOnly>
          <LenisProvider>
            <PageTransition />
          </LenisProvider>
        </MotionOnly>
        {children}
        <Footer />
      </body>
    </html>
  );
}
