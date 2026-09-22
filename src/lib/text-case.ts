import type { Lang } from '@/lib/lang-shared';

/**
 * Bölmə başlıqları üçün böyük hərf çevirməsi.
 *
 * ⚠️ `toUpperCase()` AZƏRBAYCANCA SƏHVDİR: "Təhsil" -> "TƏHSIL" verir, doğrusu
 * "TƏHSİL"-dir. Səbəb `i` hərfidir — ingiliscə onun böyüyü `I`, azərbaycanca
 * `İ`-dir. Ölçüldü (Node 24): `'Təhsil'.toUpperCase()` -> `TƏHSIL`,
 * `'Təhsil'.toLocaleUpperCase('az')` -> `TƏHSİL`.
 *
 * Eyni tələ saytın CSS-ində də var və orada `<html lang>` atributu ilə həll
 * olunur (`layout.tsx`). Sənəd generasiyasında CSS yoxdur, ona görə burada.
 */
export function upperCase(value: string, lang: Lang): string {
    return value.toLocaleUpperCase(lang === 'az' ? 'az-AZ' : 'en-US');
}
