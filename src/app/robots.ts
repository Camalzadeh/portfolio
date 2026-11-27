import type { MetadataRoute } from 'next';

import { SITE_URL } from '@/lib/site-url';

// `robots.txt`.
//
// Əvvəl bu fayl YOX İDİ. Admin panelinin indeksləşməməsi yalnız
// `admin/layout.tsx`-dəki `robots: { index: false }` meta teqi ilə təmin
// olunurdu — o isə səhifə YÜKLƏNƏNDƏN sonra oxunur, yəni bot `/admin/login`-ə
// onsuz da gəlir.
//
// Burada qadağa sorğudan əvvəl verilir.
export default function robots(): MetadataRoute.Robots {
    return {
        rules: [
            {
                userAgent: '*',
                allow: '/',
                // `/api/` də bağlanır: axtarış endpoint-inin indekslənməsinin
                // heç bir faydası yoxdur və hər bot sorğusu bazaya gedir.
                disallow: ['/admin', '/api/'],
            },
        ],
        sitemap: `${SITE_URL}/sitemap.xml`,
    };
}
