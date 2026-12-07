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
    /**
     * `scholar`, `orcid`, `researchgate` — tədqiqatçı profilləri (0013,
     * 2026-12-07). Ana səhifədə e-poçtla yanaşı əlaqə sətrində görünür.
     */
    socials: {
        linkedin?: string; github?: string; email?: string;
        scholar?: string; orcid?: string; researchgate?: string;
    };
    cv: { en?: string; az?: string };
    /**
     * Ana səhifədəki portret.
     *
     * ⚠️ BU AÇAR NİYƏ VAR. Şəkil əvvəl `public/IMG_8616.jpg` idi və 2026-09-21-də
     * saytın yenidən qurulması onu hero-dan çıxardı — fayl repoda qaldı, amma
     * heç bir yerdən çağırılmırdı (2.7 MB ölü yük). Geri qaytarmağın iki yolu
     * vardı: yenə kodda sabit yol, ya da baza. Sabit yol şəkli dəyişdirməyi
     * hər dəfə commit + deploy-a çevirir, ona görə BAZADADIR.
     *
     * `photo` media anbarına nisbi yoldur (`media/…`), yəni fayl paneldən
     * yüklənir və Caddy verir. Boş olsa hero şəkilsiz qalır — səhifə sınmır.
     */
    profile: { photo?: string; alt?: string };
}

export const EMPTY_SETTINGS: SiteSettings = { socials: {}, cv: {}, profile: {} };

/**
 * Baza boş olanda işlənən portret — image-in içindəki fayl.
 *
 * NİYƏ DEFOLT VAR. Baza yalnız hostdadır: defolt olmasaydı, yerli inkişafda və
 * yeni qurulan mühitdə ana səhifə şəkilsiz qalardı və "niyə görünmür"
 * sualının cavabı hər dəfə yenidən axtarılardı.
 *
 * Fayl 640×640, 83 KB-dır. Əvvəlki `IMG_8616.jpg` 2.7 MB idi və heç bir yerdən
 * çağırılmırdı — image-də ölü yük kimi qalmışdı.
 */
export const DEFAULT_PROFILE_PHOTO = 'profile.jpg';

/** Saytda göstəriləsi portretin yolu. Bazadakı dəyər defoltu ƏVƏZLƏYİR. */
export function profilePhoto(settings: SiteSettings): string {
    return settings.profile.photo || DEFAULT_PROFILE_PHOTO;
}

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

    return { socials: obj(raw.socials), cv: obj(raw.cv), profile: obj(raw.profile) };
}
