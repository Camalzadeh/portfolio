// Teqə görə elementlər — `TagExplorer` paneli üçün.
//
// Panel yalnız teqə vurulanda açılır, ona görə datanı əvvəlcədən brauzerə
// göndərməyin mənası yoxdur. Dörd sahə qaytarılır: id, başlıq, kateqoriya və
// akademik alt-kateqoriya.

import { NextResponse } from 'next/server';
import { getItemsByTag } from '@/lib/portfolio-data';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
    const tag = new URL(request.url).searchParams.get('tag');
    if (!tag) return NextResponse.json({ items: [] });

    try {
        return NextResponse.json({ items: await getItemsByTag(tag) });
    } catch (err) {
        console.error('[api/items]', err);
        return NextResponse.json({ items: [], error: true }, { status: 200 });
    }
}
