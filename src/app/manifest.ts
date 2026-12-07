import type { MetadataRoute } from 'next';

// `manifest.webmanifest` — telefonun "tətbiq kimi qur" düyməsinin şərti.
//
// ⚠️ ƏVVƏL BU FAYL YOX İDİ, ona görə Chrome "Qur" təklifini heç vaxt
// göstərmirdi. Sahib bunu sınayıb işləmədiyini görüb; səbəb buradadır, saytın
// özündə deyil.
//
// Chrome-un şərtləri (hamısı olmalıdır, biri çatmasa düymə çıxmır):
//   1. HTTPS                          — Caddy verir
//   2. `manifest` + `name`/`short_name`
//   3. `start_url` və `display: standalone`
//   4. ən azı 192 və 512 piksellik ikon — SVG SAYILMIR, ona görə PNG
//   5. `fetch` hadisəsini tutan service worker — `public/sw.js`
//
// `sitemap.ts`-dən fərqli olaraq burada `force-dynamic` LAZIM DEYİL: bu funksiya
// bazaya getmir, deməli qurma zamanı hesablanması problem yaratmır.
export default function manifest(): MetadataRoute.Manifest {
    return {
        name: 'Humbat Jamalov — Full Stack Engineer & Researcher',
        // Ana ekranda ikonun altında yazılan ad. On iki simvoldan sonrası
        // kəsilir, ona görə soyad yoxdur.
        short_name: 'Humbat J.',
        description:
            'Full stack engineer building AI agents and the products around them; research on efficient and safe LLM systems.',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        // Açılış ekranının fonu. Saytın işıqlı teması defolt olduğu üçün
        // `--paper` götürülür; qaranlıq tema seçmiş istifadəçi bir anlıq açıq
        // ekran görür və bu, tərsinin alternativindən (hamıya qara sıçrayış)
        // daha azdır.
        background_color: '#fbfaf8',
        theme_color: '#fbfaf8',
        orientation: 'portrait-primary',
        categories: ['productivity'],
        icons: [
            {
                src: '/icons/icon-192.png',
                sizes: '192x192',
                type: 'image/png',
                purpose: 'any',
            },
            {
                src: '/icons/icon-512.png',
                sizes: '512x512',
                type: 'image/png',
                purpose: 'any',
            },
            // Android ikonu maskaya kəsir. Ayrıca `maskable` faylı olmasa
            // sistem `any` ikonu kəsir və loqonun kənarları itir.
            {
                src: '/icons/maskable-512.png',
                sizes: '512x512',
                type: 'image/png',
                purpose: 'maskable',
            },
        ],
    };
}
