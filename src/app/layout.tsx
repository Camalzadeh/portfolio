import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono, Source_Serif_4 } from 'next/font/google';
import { cookies } from 'next/headers';

import { LANG_COOKIE, normaliseLang } from '@/lib/lang-shared';
import { SITE_URL } from '@/lib/site-url';

import './globals.css';

// QURMA VAXTI BAZA YOXDUR — və bu, qəsdən belədir.
//
// Image GitHub Actions-da qurulur; CI isə hostdakı PostgreSQL-ə çata bilməz,
// çünki host baza portu açmır və açmamalıdır. Defolt davranışda Next
// səhifələri qurma zamanı prerender etməyə çalışır və qurma `ECONNREFUSED`
// ilə düşür — ölçüldü, `/_not-found` səhifəsində.
//
// `force-dynamic` KÖK layout-da təyin olunur və altındakı BÜTÜN route-lara —
// həm sayta, həm admin panelinə — şamil olunur. Bunun qiyməti hər sorğuda
// bazaya getmək deyil: saytın data oxunuşları `unstable_cache` ilə teqlənib,
// yəni baza yalnız keş köhnələndə və ya admin `updateTag` çağıranda oxunur.
export const dynamic = 'force-dynamic';

// Şriftlər `next/font` ilə gəlir, `@import` ilə yox.
//
// Köhnə `globals.css` iki şey edirdi və ikisi də ölçülən qiymətə malik idi:
// CSS-in içindən Google Fonts-a `@import` (render bloklayır, üçüncü tərəfə
// sorğu) və `public/Ysabeau_Office/`-dən TTF (18 fayl, 3.2 MB, ikisi
// işlənirdi). `next/font` qurma zamanı yükləyir, öz domenimizdən verir və
// `size-adjust` ilə düzülmə sıçrayışını azaldır.
//
// `latin-ext` alt çoxluğu AZƏRBAYCAN DİLİ ÜÇÜN ŞƏRTDİR — `ə` (U+0259) yalnız
// orada var. Yalnız `latin` götürülsəydi, azərbaycanca mətndə hər `ə` hərfi
// ehtiyat şriftdən gələrdi və sətir gözlə görünəcək qədər qarışardı.
const inter = Inter({
    subsets: ['latin', 'latin-ext'],
    variable: '--font-inter',
    display: 'swap',
});

const serif = Source_Serif_4({
    subsets: ['latin', 'latin-ext'],
    weight: ['400', '600'],
    variable: '--font-display',
    display: 'swap',
});

const mono = JetBrains_Mono({
    subsets: ['latin', 'latin-ext'],
    weight: ['400', '500'],
    variable: '--font-mono',
    display: 'swap',
});

export const metadata: Metadata = {
    // Şablon: alt səhifələr yalnız öz adını verir, "| Humbat Jamalov"
    // avtomatik əlavə olunur. Köhnə saytda hər səhifə eyni başlığı daşıyırdı,
    // yəni brauzer tabları və axtarış nəticələri ayırd edilə bilmirdi.
    title: {
        default: 'Humbat Jamalov — Full Stack Engineer & Researcher',
        template: '%s — Humbat Jamalov',
    },
    description:
        'Full stack engineer building AI agents and the products around them; research on '
        + 'efficient and safe LLM systems. Publications, experience and projects.',
    metadataBase: new URL(SITE_URL),
    openGraph: {
        type: 'profile',
        siteName: 'Humbat Jamalov',
        locale: 'en',
    },
    // Köhnə saytda `robots.txt` yox idi və "Project Not Found" səhifəsi 200
    // qaytarırdı, yəni axtarış motoru mövcud olmayan səhifələri indeksləyə
    // bilirdi. Birinci problem burada, ikincisi `not-found.tsx`-də həll olunur.
    robots: { index: true, follow: true },
};

// `themeColor` METADATA-DA YOX, `viewport`-dadır.
//
// Next 14-dən sonra `metadata.themeColor` köhnəlib və qurma zamanı xəbərdarlıq
// verir; dəyər eyni yerə (`<meta name="theme-color">`) çıxır. Bu teq telefonda
// brauzerin yuxarı zolağını boyayır və sayt "tətbiq kimi" açılanda status
// zolağının rəngini təyin edir — yəni PWA-nın görünən hissəsidir.
//
// İki variant verilir, çünki sayt hər iki temada işləyir və tək rəng yarısında
// yanlış olardı.
export const viewport: Viewport = {
    themeColor: [
        { media: '(prefers-color-scheme: light)', color: '#fbfaf8' },
        { media: '(prefers-color-scheme: dark)', color: '#131215' },
    ],
};

// Temanı İLK BOYAMADAN ƏVVƏL qoyan skript.
//
// `ThemeProvider` bunu `useEffect`-də edirdi, yəni səhifə əvvəl DEFOLT tema
// ilə boyanır, sonra dəyişirdi — qaranlıq rejimi seçmiş istifadəçi hər
// keçiddə ağ sıçrayış görürdü. Bu blok `<head>`-dədir və sinxron işləyir,
// deməli boyamadan əvvəl bitir.
//
// `try/catch` şərtdir: `localStorage` gizli rejimdə və ya sayt datası
// bloklananda ATA BİLİR, və atılan xəta burada bütün səhifəni dayandırardı.
const THEME_SCRIPT = `
try {
  var t = localStorage.getItem('theme');
  if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
} catch (e) {}
`;

// Kök layout yalnız `<html>`, `<body>` və qlobal stildən ibarətdir.
//
// Navbar, Footer və brauzer kontekstləri BURADA DEYİL, `(site)` qrupundadır.
// Səbəb admin panelidir: o, saytın naviqasiyasını daşımamalıdır və hər admin
// səhifəsində `getNavData()` sorğusu getməməlidir.
export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    // `<html lang>` cookie-dən gəlir, sabit "en" deyil.
    //
    // Bu, kosmetik deyil: atribut ekran oxuyucuya hansı dildə oxuyacağını,
    // axtarış motoruna səhifənin dilini, brauzerə isə tərcümə təklif edib
    // etməyəcəyini deyir. Üstəlik CSS-in `text-transform: uppercase` qaydası
    // dilə baxır — azərbaycanca `i` hərfi `İ` olmalıdır, `I` yox.
    const lang = normaliseLang((await cookies()).get(LANG_COOKIE)?.value);

    return (
        <html lang={lang} className={`${inter.variable} ${serif.variable} ${mono.variable}`}>
            <head>
                <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
            </head>
            <body>{children}</body>
        </html>
    );
}
