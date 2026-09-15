// Axtarış endpoint-i.
//
// Bu route ona görə var ki, axtarış datası brauzerə getməsin: `SearchModal`
// əvvəllər bütün `portfolio.json`-u import edirdi və otuz yeddi elementin tam
// təsvirləri hər ziyarətçiyə gedirdi — hətta axtarış heç açılmasa da.

import { NextResponse } from 'next/server';
import { searchItems } from '@/lib/portfolio-data';

// Sorğu parametrindən asılıdır, ona görə statik render oluna bilməz.
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
    const q = new URL(request.url).searchParams.get('q') ?? '';

    // İki simvoldan qısa sorğu bazaya ümumiyyətlə çatmır: `%a%` praktiki olaraq
    // bütün cədvəli qaytarardı və hər klaviş basılışı bir sorğu olardı.
    if (q.trim().length < 2) return NextResponse.json({ results: [] });

    try {
        const results = await searchItems(q, 8);
        return NextResponse.json({ results });
    } catch (err) {
        // Baza düşəndə axtarış boş qaytarsın, 500 yox: modal saytın qalan
        // hissəsini bloklamamalıdır.
        console.error('[api/search]', err);
        return NextResponse.json({ results: [], error: true }, { status: 200 });
    }
}
