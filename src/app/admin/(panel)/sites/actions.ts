'use server';

import { updateTag } from 'next/cache';
import { redirect } from 'next/navigation';

import { AdminError, describeDbError, requireText } from '@/lib/admin-data';
import { requireSession } from '@/lib/auth';
import { PORTFOLIO_TAG } from '@/lib/portfolio-data';
import { deleteSite, upsertSite } from '@/lib/sites-data';

// "Canlı saytlar" bölməsinin yazma əməliyyatları.
//
// Cədvəl və onun niyə ayrı olduğu: `db/migrations/0006_sites.sql`.

/** `InMyTime` -> `inmytime`. Yalnız YENİ sətir üçün — id sonradan dəyişmir. */
function slugify(value: string): string {
    const map: Record<string, string> = {
        ə: 'e', Ə: 'e', ğ: 'g', Ğ: 'g', ı: 'i', İ: 'i',
        ö: 'o', Ö: 'o', ş: 's', Ş: 's', ü: 'u', Ü: 'u', ç: 'c', Ç: 'c',
    };
    return value
        .replace(/[əƏğĞıİöÖşŞüÜçÇ]/g, (c) => map[c] ?? c)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

export async function saveSiteAction(formData: FormData): Promise<void> {
    await requireSession();

    try {
        const title = requireText(formData.get('title'), 'Ad');
        const url = requireText(formData.get('url'), 'Ünvan').trim();

        // Ünvan HƏQİQƏTƏN ünvan olmalıdır. Yoxlama olmasaydı, "maktap.inmytime.me"
        // kimi bir sətir saytda `/maktap.inmytime.me` nisbi linkinə çevrilərdi
        // və heç yerə aparmazdı.
        if (!/^https?:\/\//.test(url)) {
            throw new AdminError('Ünvan http:// və ya https:// ilə başlamalıdır.');
        }

        const id = String(formData.get('id') ?? '').trim() || slugify(title);
        if (!id) throw new AdminError('Slug hesablana bilmədi — adı dəyişdir.');

        // Texnologiyalar vergüllə yazılır. Boş parçalar atılır, yoxsa sondakı
        // vergül saytda boş bir nişan yaradırdı.
        const stack = String(formData.get('stack') ?? '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);

        await upsertSite({
            id,
            title,
            url,
            tagline_en: String(formData.get('tagline_en') ?? '').trim(),
            tagline_az: String(formData.get('tagline_az') ?? '').trim(),
            stack,
            sort_order: Number(formData.get('sort_order') ?? 100) || 100,
            is_public: formData.get('is_public') === 'on',
            note: String(formData.get('note') ?? '').trim() || null,
        });

        updateTag(PORTFOLIO_TAG);
    } catch (err) {
        redirect(`/admin/sites?error=${encodeURIComponent(describeDbError(err))}`);
    }

    redirect('/admin/sites?saved=1');
}

export async function deleteSiteAction(formData: FormData): Promise<void> {
    await requireSession();

    const id = String(formData.get('id') ?? '');
    if (!id) return;

    await deleteSite(id);
    updateTag(PORTFOLIO_TAG);
    redirect('/admin/sites?saved=1');
}
