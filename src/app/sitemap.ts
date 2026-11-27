import type { MetadataRoute } from 'next';

import { getCredentials, getExperience, getProjects } from '@/lib/site-data';
import { SITE_URL } from '@/lib/site-url';

// `sitemap.xml`.
//
// ⚠️ `force-dynamic` BURADA DA LAZIMDIR. Next sitemap-ı defolt olaraq QURMA
// VAXTI yaradır, bu funksiya isə bazanı oxuyur — CI-da baza yoxdur və qurma
// `ECONNREFUSED` ilə düşərdi. Kök layout-dakı `force-dynamic` bu route-a
// şamil OLUNMUR: `sitemap.ts` ayrıca fayl konvensiyasıdır, layout ağacının
// altında deyil.
//
// Bu, layihədə eyni tələnin ikinci halıdır — birincisi `/_not-found`
// səhifəsində baş vermişdi.
export const dynamic = 'force-dynamic';

const BASE = SITE_URL;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const [projects, experience, credentials] = await Promise.all([
        getProjects(),
        getExperience(),
        getCredentials(),
    ]);

    const items = [...projects, ...experience, ...credentials.items];

    return [
        { url: BASE, changeFrequency: 'monthly', priority: 1 },
        { url: `${BASE}/projects`, changeFrequency: 'monthly', priority: 0.8 },
        { url: `${BASE}/experience`, changeFrequency: 'monthly', priority: 0.8 },
        { url: `${BASE}/academic`, changeFrequency: 'monthly', priority: 0.6 },
        // 2026-09-22-də əlavə olunan iki səhifə. `/cv` arxivdir (bütün
        // variantlar), `/sites` isə canlı saytların siyahısı.
        { url: `${BASE}/cv`, changeFrequency: 'monthly', priority: 0.7 },
        { url: `${BASE}/sites`, changeFrequency: 'monthly', priority: 0.6 },
        ...items.map((item) => ({
            url: `${BASE}${item.href}`,
            // `updated_at` sütunu var, amma bu oxuma qatı onu gətirmir.
            // Tarix kimi elementin ÖZ tarixi verilir; bot üçün "bu səhifə nə
            // vaxt dəyişdi" sualına yaxın cavabdır və yanlış deyil.
            changeFrequency: 'yearly' as const,
            priority: item.type === 'project' ? 0.7 : 0.5,
        })),
    ];
}
