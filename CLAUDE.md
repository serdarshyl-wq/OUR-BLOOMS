# Our Blooms — Proje Kuralları

Bu bir **Figma to Code** projesidir. Tasarım hazırdır; görev tasarımı birebir koda dökmektir.

## Kesin kural: Kapsam dışına çıkma

- Sadece istenen yapılır. İstenmeyen hiçbir şey eklenmez.
- Daha iyi bir fikrin varsa **onay almadan uygulama**. Önce öner, onay gelirse yap.
- Kendi kafana göre bölüm, içerik, efekt, renk, font, boşluk, ikon veya bileşen ekleme.

## Teknoloji

- Next.js (App Router), **JavaScript / JSX** (TypeScript yok). Sayfa ve bileşen dosyaları `.jsx`.
- **Tailwind CSS v4**: tüm stiller Tailwind ile yazılır. Inline style yazılmaz. Gerekli global değerler (font, renk vb.) `app/globals.css` içindeki `@theme` ile tanımlanır.
- **Responsive**: bileşenlerdeki Tailwind sınıfları desktop (1280px) içindir. Mobile ve tablet stilleri `styles/responsive/` klasöründe ayrı CSS dosyalarında, Tailwind `@apply` ile yazılır ve `app/globals.css` içine import edilir. Bileşenler bu dosyalarda semantik sınıf adlarıyla (örn. `hero__title`) hedeflenir. Her sayfanın kendi dosyaları vardır: `styles/responsive/<sayfa>-mobile.css` ve `<sayfa>-tablet.css` (örn. `homepage-mobile.css`, `gallery-mobile.css`). Mobile: `max-md:` (< 768px). Tablet: dikey tablet `md:max-lg:` (768–1023px) mobil düzeni, yatay tablet `lg:max-xl:` (1024–1279px) desktop düzenini temel alır. Desktop: 1280px ve üstü.
- **Font boyutları clamp ile** yazılır: cihazlar arasında farklı olan her boyut `app/globals.css` `@theme` içinde `--text-*` token'ı olarak tanımlanır (375px'te mobil değer, 1280px'te desktop değer, arada doğrusal). Satır yüksekliği de `--text-*--line-height` ile birlikte verilir. Bileşenlerde `text-h1`, `text-h2` gibi kullanılır; responsive CSS dosyalarında font boyutu ezilmez.
- Animasyon kütüphaneleri: `gsap` (+ ScrollTrigger), `motion`, `lenis`.
- Yumuşak kaydırma: `components/LenisProvider.jsx`. Bu bileşen `app/layout.jsx` içinde tüm sayfayı sarar ve GSAP ticker'ı ile senkron çalışır.

## Tasarım referansları

Referanslar `public/referanslar/` altındadır. Her sayfanın desktop, tablet ve mobile varyasyonu vardır:

| Sayfa   | Klasör                                    |
| ------- | ----------------------------------------- |
| Home    | `public/referanslar/sweet-flower-home/`    |
| About   | `public/referanslar/sweet-flower-about/`   |
| Gallery | `public/referanslar/sweet-flower-gallery/` |

Dosya adları `<sayfa>-desktop.png`, `<sayfa>-tablet.png` ve `<sayfa>-mobile.png` şeklindedir.

- **Fontlar** (`next/font/local` ile `app/layout.jsx` içinde yüklenir):
  - **Outfit** → tüm metinler. Varsayılan font budur (`font-sans`, body'de tanımlı). Dosyası `public/fonts/Outfit_Complete/.../WEB/fonts/Outfit-Variable.woff2` (variable, 100–900).
  - **Caprasimo** → **sadece logo**. Kullanımı: `font-logo`. Dosyası `public/fonts/Caprasimo/Caprasimo-Regular.woff2`. Logo dışında hiçbir yerde kullanılmaz.
- **Renk paleti** (`app/globals.css` içinde tanımlı). Palet dışında renk kullanılmaz:
  - Figma paleti (9 renk):
    - `#FFFFFF` (pure beyaz) → `bg-background`. Arka plan.
    - `#000000` (pure siyah) → `text-foreground`. Metin, body'de varsayılan.
    - `#000000` %30 → `black-30` (örn. `bg-black-30`)
    - `#000000` %10 → `black-10` (örn. `bg-black-10`)
    - `#496D4A` → `green`
    - `#0248AA` → `blue`
    - `#772E9B` → `purple`
    - `#D3712C` → `orange`
    - `#FFC800` → `bg-button`. Buton ve rozet rengi.
  - Logo / menü / buton yazısı: `#2C2825` → `text-logo`.
  - Ayırıcı çizgi (Figma: Divider/Divider): `#ACACAC` → `border-line` (header alt çizgisi).
  - Başlık metni (Figma: Text/Heading): `#171615` → `text-heading`
  - Üst etiket metni (Figma: Text/Caption): `#575757` → `text-caption`
  - What We Do ayırıcı çizgileri (referanstan): `#595959` → `bg-divider`
  - Gallery fiyat metni (referanstan, Figma adı muhtemelen Text/Body 2): `#666666` → `text-body-2`
- Global bilgiler (fontlar, renkler, tipografi ölçüleri) ve layout yerleşimleri **referanstaki gibi** olacak.
- Her breakpoint ilgili referans görseline göre yapılır: mobile, tablet ve desktop ayrı ayrı kontrol edilir.
- Referansta olmayan hiçbir şey eklenmez.

## Animasyonlar

- Animasyonlar referansta yoktur; **animasyonları biz tasarlayıp biz yapacağız**.
- Kullanıcı tarif etmeden hiçbir animasyon ekleme. Ne yapılacağını kullanıcı söyler.
- Statik sayfayı animasyona çekerken elemanların yapısı değiştirilebilir. Örneğin border yerine ayrı bir çizgi elemanı, maske/sarmalayıcı katmanı veya harflere bölünmüş başlık kullanılabilir. Şart, görünürde hiçbir şeyin değişmemesidir: animasyon öncesi ve sonrası statik görünüm piksel piksel aynı kalır. Bu, ekran görüntüsü karşılaştırmasıyla doğrulanır.
- Yapı, animasyonun her karesinde de temiz görünecek şekilde kurulur: kesikli/parçalı çizgi, bulanık ya da düşük çözünürlüklü kare olmamalı. Örneğin ince çizgiler `scale` ile açılmaz, kutusu içinde kaydırılarak açılır.

## Erişilebilirlik: Reduced Motion

- `prefers-reduced-motion: reduce` **her animasyonda** desteklenir.
- GSAP için `gsap.matchMedia()` kullanılır, Motion için `useReducedMotion` / `MotionConfig reducedMotion="user"` kullanılır, Tailwind için `motion-safe:` / `motion-reduce:` kullanılır.
- Reduced motion açıkken Lenis yumuşak kaydırması devre dışı bırakılır ve normal kaydırmaya dönülür.
- İçerik, animasyon olmadan da tam görünür ve kullanılabilir olmalıdır.

## Safari pil tasarrufu (Low Power Mode)

Low Power Mode açıkken Safari şunları yapar: `requestAnimationFrame` hızını yaklaşık 30fps'e düşürür, video otomatik oynatmayı engeller ve bazı animasyonları kısar. Site buna özel olarak ele alınır:

- Otomatik oynatılan videolarda `play()` reddedilirse poster görseli gösterilir; kırık veya donuk bir görüntü bırakılmaz.
- rAF'e bağlı animasyonlar (GSAP, Lenis) düşük fps'te de bozulmadan çalışmalı veya düşük güç modu algılandığında sadeleştirilmelidir.
- Yapılan ayarlar site özelinde belirlenir; uygulanacak davranış kullanıcıyla netleştirilir.

## Performans hedefi (Lighthouse)

- **Mobile: 95+**
- **Desktop: 100**

Bunun için:

- Görseller `next/image` ile verilir: doğru `sizes`, modern format, LCP görseline `priority`, diğerlerine lazy load.
- Fontlar `next/font` ile yüklenir.
- Gereksiz client JS yazılmaz: `"use client"` sadece gereken bileşenlerde kullanılır.
- Layout shift (CLS) olmamalı: görsel ve medya alanları boyutlu olmalıdır.
- Animasyonlarda sadece `transform` ve `opacity` kullanılır.

## Komutlar

- `npm run dev`: geliştirme sunucusunu başlatır (http://localhost:3000).
- `npm run build`: production build alır.
- `npm run lint`: ESLint çalıştırır.
