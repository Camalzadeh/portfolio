// Dil — SERVER tərəfində.
//
// NİYƏ DƏYİŞDİ
//
// Köhnə saytda dil `LanguageContext`-də, yəni BRAUZERDƏ idi. Bunun üç ölçülə
// bilən nəticəsi vardı:
//
// 1. Hər səhifənin məzmunu müştəri komponenti olmalı idi, çünki `t()` yalnız
//    brauzerdə işləyirdi. `HomeClient`, `ProjectsClient`, `AcademicClient`,
//    `ExperienceClient` — hamısı bu səbəbdən var. Nəticədə səhifə həm HTML,
//    həm də RSC payload kimi iki dəfə göndərilirdi (ölçüldü: HTML 235 KB,
//    onun 30 KB-ı RSC payload).
//
// 2. Axtarış motoru azərbaycanca məzmunu HEÇ VAXT görmürdü — o, ilk render-i
//    oxuyur, o isə həmişə ingiliscə idi.
//
// 3. `<html lang>` yanlış qalırdı.
//
// İNDİ dil cookie-dədir və serverdə oxunur. Səhifələr yenidən server
// komponentidir; brauzerə gedən yeganə şey dili dəyişən düymədir.
//
// SEO QEYDİ: iki dil eyni URL-dədir, ayrı `/az/…` yolu yoxdur. Bu, ideal
// deyil (kanonik ünvan dilə görə ayrılmır), amma hazırda 37 elementin heç
// birinin azərbaycanca başlığı yoxdur — yəni AZ səhifəsi hələ ingiliscə
// məzmun göstərir və onu ayrıca indeksləməyin mənası yoxdur. Tərcümələr
// yazılandan sonra bu yenidən baxılmalıdır.

import { cookies } from 'next/headers';

import { LANG_COOKIE, normaliseLang, type Lang } from '@/lib/lang-shared';
import { getUiTranslations } from '@/lib/portfolio-data';
import { defaultsFor } from '@/lib/site-copy';

// ⚠️ BU FAYL YALNIZ SERVER ÜÇÜNDÜR — `pg` zəncirini gətirir. Müştəri
// komponentinə lazım olan sabitlər `@/lib/lang-shared`-dədir; səbəbi orada
// yazılıb.
export type { Lang };

/** Cookie-dəki dil. Tanınmayan dəyər 'en'-ə düşür. */
export async function getLang(): Promise<Lang> {
    return normaliseLang((await cookies()).get(LANG_COOKIE)?.value);
}

export type Translate = (key: string) => string;

/**
 * Dil + tərcümə funksiyası.
 *
 * Sıra: baza sətri -> `site-copy.ts` defoltu -> açarın özü. Üçüncü hal
 * praktiki olaraq baş vermir və yalnız yazı səhvini görünən etmək üçündür.
 */
export async function getTranslator(): Promise<{ lang: Lang; t: Translate }> {
    const [lang, db] = await Promise.all([getLang(), getUiTranslations()]);
    const fallback = defaultsFor(lang);
    const fromDb = db[lang] ?? {};

    return {
        lang,
        t: (key: string) => fromDb[key] ?? fallback[key] ?? key,
    };
}
