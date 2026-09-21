// Dil ilə bağlı, HƏM SERVERDƏ HƏM BRAUZERDƏ işlədilə bilən hissələr.
//
// ⚠️ BU FAYL NİYƏ AYRIDIR — ÖLÇÜLMÜŞ QÜSUR
//
// `LANG_COOKIE` sabiti əvvəlcə `@/lib/lang`-da idi. Həmin fayl `cookies()`
// və `getUiTranslations()` işlədir, sonuncu isə `portfolio-data` -> `db` ->
// `pg` zəncirini gətirir.
//
// `SiteHeader` müştəri komponentidir və ondan yalnız cookie ADINI istəyirdi.
// Nəticə: `next build` bütün zəncirlə birlikdə `pg`-ni BRAUZER paketinə
// salmağa çalışdı və düşdü:
//
//     ./node_modules/pg/lib/utils.js
//     Module not found: Can't resolve 'util/types'
//     Import trace: pg -> src/lib/db.ts -> portfolio-data.ts -> lang.ts
//                      -> SiteHeader.tsx [Client Component Browser]
//
// Bu, layihədə bu sinfin İKİNCİ halıdır: birincisi `readSettings()`-in
// `"use client"` faylında qalması idi və o da yalnız həqiqi produksiya
// build-ində göründü (`npm run dev` susdu).
//
// Qayda: müştəri komponentinin toxunduğu hər şey ya bu faylda, ya da
// `site-copy.ts` kimi asılılıqsız bir faylda olmalıdır. Sərhədi TİP deyil,
// IMPORT ZƏNCİRİ müəyyən edir — bir sətirlik `type` importu belə bütün ağacı
// dartır, çünki fayl yenə də yüklənir.

export type Lang = 'en' | 'az';

export const LANGS: Lang[] = ['en', 'az'];

/** Dil seçiminin saxlandığı cookie. Server oxuyur, brauzer yazır. */
export const LANG_COOKIE = 'lang';

/** Tanınmayan dəyəri defolta salır. */
export function normaliseLang(value: string | undefined | null): Lang {
    return value === 'az' ? 'az' : 'en';
}
