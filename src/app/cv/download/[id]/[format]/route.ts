import { NextResponse } from 'next/server';

import { getActiveCvVersion, getCvVersion, type CvVersion } from '@/lib/cv-data';
import { LANGS, normaliseLang } from '@/lib/lang-shared';

// CV-nin yüklənən variantları:
//
//   /cv/download/en/pdf     -> ingiliscə AKTİV CV, PDF
//   /cv/download/az/docx    -> azərbaycanca AKTİV CV, Word
//   /cv/download/12/pdf     -> konkret versiya (arxivdəki sətirlər üçün)
//
// `[id]` həm dil kodu, həm də versiya nömrəsi ola bilər. İki ayrı route
// yazmaq olardı, amma onda hər dəyişiklik iki yerdə edilməli olardı və
// arxivdəki düymə ilə ana səhifədəki düymə eyni koddan keçməzdi.
//
// ---------------------------------------------------------------------------
// HAZIR FAYLLAR YENİDƏN YARADILMIR
// ---------------------------------------------------------------------------
//
// `kind = 'file'` olan sətirlər sahibin öz yazdığı CV-lərdir (`public/cv/`).
// Onların məzmunu bazada YOXDUR, ona görə generasiya mümkün deyil — sorğu
// faylın özünə yönləndirilir. Fayl Caddy-dən gəlir, Node-dan yox.
//
// Zəruri olmayan yönləndirmə deyil: arxiv səhifəsi hər iki növ üçün EYNİ
// ünvanı verir, yəni səhifə "bu sətir hansı növdür" sualını verməli deyil.

export const dynamic = 'force-dynamic';

type Format = 'pdf' | 'docx';

const CONTENT_TYPE: Record<Format, string> = {
    pdf: 'application/pdf',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

/** `Kompakt — Elachi` -> `kompakt-elachi`. Fayl adı ASCII qalmalıdır. */
function slug(value: string): string {
    const map: Record<string, string> = {
        ə: 'e', Ə: 'e', ğ: 'g', Ğ: 'g', ı: 'i', İ: 'i',
        ö: 'o', Ö: 'o', ş: 's', Ş: 's', ü: 'u', Ü: 'u', ç: 'c', Ç: 'c',
    };
    return value
        .replace(/[əƏğĞıİöÖşŞüÜçÇ]/g, (c) => map[c] ?? c)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        || 'cv';
}

async function resolveVersion(id: string): Promise<CvVersion | null> {
    if (LANGS.includes(id as (typeof LANGS)[number])) {
        return getActiveCvVersion(normaliseLang(id));
    }

    const numeric = Number(id);
    if (!Number.isInteger(numeric) || numeric <= 0) return null;

    const version = await getCvVersion(numeric);

    // ⚠️ YALNIZ SAYTDA GÖSTƏRİLMƏSİ SEÇİLMİŞ VERSİYALAR VERİLİR. Bu yoxlama
    // olmasaydı, nömrəni bir-bir artırmaqla paneldə hazırlanan, hələ
    // göstərilməyən CV-ləri yükləmək mümkün olardı.
    if (!version || (!version.is_public && !version.is_active)) return null;

    return version;
}

export async function GET(
    _request: Request,
    { params }: { params: Promise<{ id: string; format: string }> },
) {
    const { id, format } = await params;

    if (format !== 'pdf' && format !== 'docx') {
        return new NextResponse('Naməlum format', { status: 404 });
    }

    const version = await resolveVersion(id);
    if (!version) return new NextResponse('CV tapılmadı', { status: 404 });

    const stored = format === 'pdf' ? version.pdf_path : version.docx_path;

    // Hazır fayl varsa, o verilir — generasiya edilmiş versiyaya sahibin
    // özünün yüklədiyi PDF də bu yolla gəlir.
    if (stored) {
        return NextResponse.redirect(
            new URL(encodeURI(`/${stored}`), _request.url),
            // 302: fayl paneldən dəyişdirilə bilər, yəni bu yönləndirmə
            // daimi deyil.
            302,
        );
    }

    if (version.kind === 'file') {
        return new NextResponse('Bu CV üçün həmin format yoxdur', { status: 404 });
    }

    const filename = `humbat-jamalov-cv-${slug(version.label)}-${version.lang}.${format}`;

    // Generasiya SORĞU ANINDA olur, fayl saxlanılmır.
    //
    // Səbəb: `snapshot` dondurulmuşdur (bax `0004_cv.sql`), yəni eyni
    // versiyadan həmişə eyni sənəd çıxır. Faylı diskdə saxlamaq ikinci bir
    // həqiqət mənbəyi yaradardı — və snapshot dəyişməyən yerdə o fayl
    // köhnəlməzdi, amma silinən versiyadan sonra sahibsiz qalardı.
    const body = format === 'pdf'
        ? await (await import('@/lib/cv-pdf')).renderCvPdf(version.snapshot)
        : await (await import('@/lib/cv-docx')).renderCvDocx(version.snapshot);

    return new NextResponse(new Uint8Array(body), {
        headers: {
            'Content-Type': CONTENT_TYPE[format],
            'Content-Disposition': `attachment; filename="${filename}"`,
            // Məzmun versiyaya bağlıdır və versiya dəyişmir; bir saatlıq keş
            // təkrar sorğuları kəsir. Versiya silinsə, ünvan onsuz da 404 verir.
            'Cache-Control': 'public, max-age=3600',
        },
    });
}
