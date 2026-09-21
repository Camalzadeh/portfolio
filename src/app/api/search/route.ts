// Axtarış endpoint-i.
//
// Bu route ona görə var ki, axtarış datası brauzerə getməsin: `SearchModal`
// əvvəllər bütün `portfolio.json`-u import edirdi və otuz yeddi elementin tam
// təsvirləri hər ziyarətçiyə gedirdi — hətta axtarış heç açılmasa da.
//
// Sorğunun özü `@/lib/site-search`-dədir; nəyin axtarıldığı və nəyin
// AXTARILMADIĞI orada yazılıb.

import { NextResponse } from 'next/server';

import { searchSite } from '@/lib/site-search';

// Sorğu parametrindən asılıdır, ona görə statik render oluna bilməz.
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
    const q = new URL(request.url).searchParams.get('q') ?? '';

    // İki simvoldan qısa sorğu bazaya ümumiyyətlə çatmır: `%a%` praktiki
    // olaraq bütün cədvəli qaytarardı və hər klaviş basılışı bir sorğu olardı.
    if (q.trim().length < 2) return NextResponse.json({ results: [] });

    try {
        return NextResponse.json({ results: await searchSite(q, 10) });
    } catch (err) {
        // Status 200 QALIR və `error: true` əlavə olunur.
        //
        // Səbəb: modal saytın qalan hissəsini bloklamamalıdır, amma panel
        // "tapılmadı" ilə "işləmir" arasındakı fərqi GÖSTƏRMƏLİDİR. Köhnə
        // variant ikisini eyni ekranla verirdi, yəni baza düşəndə sayt
        // sakitcə "heç nə tapılmadı" deyirdi.
        console.error('[api/search]', err);
        return NextResponse.json({ results: [], error: true }, { status: 200 });
    }
}
