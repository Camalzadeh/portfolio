// `settings` cədvəlindəki sətirlərin forması və onları təhlükəsiz oxuyan
// funksiya.
//
// ⚠️ BU FAYL SERVER TƏRƏFİNDƏ ÇAĞIRILIR, ona görə `SettingsContext`-dən
// AYRIDIR. Əvvəl `readSettings()` həmin `"use client"` faylında idi və
// `(site)/layout.tsx` onu çağırırdı. İnkişaf rejimində işləyirdi; produksiya
// image-ində isə hər səhifə 500 verdi:
//
//   Attempted to call readSettings() from the server but readSettings is on
//   the client.
//
// Yəni səhv yalnız həqiqi image sınananda göründü — `npm run dev` və
// `next build` ikisi də susdu.

export interface SiteSettings {
    socials: { linkedin?: string; github?: string; email?: string };
    cv: { en?: string; az?: string };
}

export const EMPTY_SETTINGS: SiteSettings = { socials: {}, cv: {} };

/**
 * Bazadan gələn xam `settings` sətirlərini gözlənilən formaya salır.
 *
 * Dəyər `jsonb`-dir, yəni paneldən İSTƏNİLƏN JSON yazıla bilər — massiv,
 * sətir, hətta `null`. Forma burada yoxlanılır, yoxsa `socials.github` bir
 * yazı səhvindən sonra bütün səhifəni yıxardı.
 */
export function readSettings(raw: Record<string, unknown>): SiteSettings {
    const obj = (value: unknown): Record<string, string> => {
        if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
        return Object.fromEntries(
            Object.entries(value as Record<string, unknown>)
                .filter(([, v]) => typeof v === 'string')
                .map(([k, v]) => [k, v as string]),
        );
    };

    return { socials: obj(raw.socials), cv: obj(raw.cv) };
}
