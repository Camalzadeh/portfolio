// YALNIZ YERLİ İNKİŞAF ÜÇÜN. Prod-da bu route heç vaxt işləmir.
//
// Hostda `/media/*` ünvanını Caddy verir: media volume-u ona read-only mount
// olunur və fayllar Node-a ümumiyyətlə toxunmadan gedir. Bu, qəsdən seçilmiş
// qərardır — 2.7 MB-lıq PDF-i Node-dan ötürmək yaddaş piki yaradır, statik
// fayl serveri isə bunu heç nəyə başa gəlmədən edir.
//
// Yerli maşında Caddy yoxdur, yəni bu route olmasa panelə yüklənən fayl
// yoxlanıla bilməzdi. Ona görə var — və ona görə də prod-da 404 qaytarır:
// gələcəkdə Caddy konfiqurasiyası səhvən silinsə, sayt sınıq şəkil göstərməli,
// səssizcə Node-dan verməyə keçməməlidir.

import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';

import { mediaRoot } from '@/lib/media-store';

export const dynamic = 'force-dynamic';

const CONTENT_TYPES: Record<string, string> = {
    '.pdf': 'application/pdf',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.avif': 'image/avif',
    '.mp4': 'video/mp4',
    '.webm': 'video/webm',
};

export async function GET(
    _request: Request,
    { params }: { params: Promise<{ path: string[] }> },
) {
    if (process.env.NODE_ENV === 'production') {
        return new Response('Bu ünvanı Caddy verir.', { status: 404 });
    }

    const { path: segments } = await params;

    const root = path.resolve(mediaRoot());
    const target = path.resolve(root, ...segments);

    // Seqmentlər URL-dən gəlir, yəni `..` daxil ola bilər. Həll olunmuş yol
    // anbarın içində qalmalıdır.
    if (!target.startsWith(root + path.sep)) {
        return new Response('Yol anbarın xaricindədir.', { status: 403 });
    }

    let size: number;
    try {
        const info = await stat(target);
        if (!info.isFile()) return new Response('Tapılmadı', { status: 404 });
        size = info.size;
    } catch {
        return new Response('Tapılmadı', { status: 404 });
    }

    const type = CONTENT_TYPES[path.extname(target).toLowerCase()] ?? 'application/octet-stream';

    // Axın: fayl bütövlükdə yaddaşa oxunmur. Bu route inkişaf üçündür, amma
    // eyni səhvi burada etmək sonra "prod-da niyə fərqlidir?" sualını yaradır.
    const stream = Readable.toWeb(createReadStream(target)) as ReadableStream;

    return new Response(stream, {
        headers: {
            'content-type': type,
            'content-length': String(size),
            // İnkişafda keş olmasın — faylı əvəz edib səhifəni yeniləmək
            // dərhal yeni məzmunu göstərməlidir.
            'cache-control': 'no-store',
        },
    });
}
