// Saytın öz ünvanı — bir yerdə.
//
// 2026-11-27-yə qədər `jamalzadeh.inmytime.me` idi və dörd faylda (layout,
// sitemap, robots, cv-docx) ayrıca yazılmışdı; köçəndə dördü də əl ilə
// tapılmalı oldu. Köhnə ad hostda yeni ada 301 verir, yəni köhnə linklər
// işləyir, amma kanonik ünvan, sitemap və sənəd metadatası bunu göstərir.
//
// Apex kanonikdir; `www.` apex-ə yönləndirilir.
export const SITE_URL = 'https://jamalzadeh.me';

/** `https://jamalzadeh.me` -> `jamalzadeh.me` — ekranda və sənəd metadatasında. */
export const SITE_HOST = new URL(SITE_URL).host;
