import { NextResponse } from 'next/server';

import { getSession } from '@/lib/auth';
import {
    getActiveCvVersion, getCvVersion, normaliseMode,
    type CvMode, type CvVersion,
} from '@/lib/cv-data';
import { LANGS, normaliseLang } from '@/lib/lang-shared';

// CV-nin yüklənən variantları:
//
//   /cv/download/en/docx    -> ingiliscə AKTİV CV, Word
//   /cv/download/12/pdf     -> konkret versiya, PDF
//
// `[id]` həm dil kodu, həm də versiya nömrəsi ola bilər. İki ayrı route
// yazmaq olardı, amma onda hər dəyişiklik iki yerdə edilməli olardı və
// arxivdəki düymə ilə ana səhifədəki düymə eyni koddan keçməzdi.
//
// ---------------------------------------------------------------------------
// ⚠️ 2026-09-23 — PDF ARTIQ BURADA YARANMIR
// ---------------------------------------------------------------------------
//
// Server PDF mühərriki (`src/lib/cv-pdf.ts`) silindi; PDF-i brauzerin çapı
// yaradır. Ona görə bu route PDF üçün üç işdən birini görür:
//
//   1. saxlanılmış fayl varsa (sahibin yüklədiyi, və ya arxivdəki hazır CV)
//      -> həmin fayla yönləndirir
//   2. generasiya edilmiş versiyadırsa -> ÇAP SƏHİFƏSİNƏ yönləndirir
//      (`/cv/<id>`), çünki PDF orada, Ctrl+P ilə yaranır
//   3. heç biri deyilsə -> 404
//
// DOCX olduğu kimi qalır: brauzer .docx yarada bilmir, ona görə onu hələ də
// server qurur (`cv-docx.ts`).
//
// ---------------------------------------------------------------------------
// ⚠️ YÖNLƏNDİRMƏ NİSBİDİR — ÖLÇÜLMÜŞ QÜSUR (2026-09-23)
// ---------------------------------------------------------------------------
//
// Əvvəl belə yazılmışdı: `NextResponse.redirect(new URL(..., request.url))`.
// `request.url` konteynerin İÇİNDƏKİ ünvandan qurulur, ona görə canlı saytda
// `Location` başlığı belə çıxırdı:
//
//     https://0.0.0.0:3000/cv/humbat-jamalov-compact-elachi.pdf
//
// Brauzer ora çıxa bilmir. Nəticəsi: ana səhifədəki «CV» düyməsi və arxivdəki
// hər hazır CV ÖLÜ idi — fayl isə öz ünvanında (`/cv/<ad>.pdf`, 200, 183 KB)
// yerində dururdu. Ölçüldü: `curl -I https://jamalzadeh.inmytime.me/cv/download/2/pdf`.
//
// İndi `Location` nisbi verilir (`/cv/...`). RFC 7231-dən bəri nisbi
// `Location` qanunidir və brauzer onu sorğunun HƏQİQİ ünvanına görə həll edir
// — yəni proxy arxasında da doğru domen çıxır.

export const dynamic = 'force-dynamic';

type Format = 'pdf' | 'docx';

const DOCX_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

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

/** Nisbi `Location` ilə yönləndirmə — səbəb faylın başındadır. */
function redirectTo(location: string): NextResponse {
    return new NextResponse(null, {
        // 302: hədəf paneldən dəyişdirilə bilər, yəni bu yönləndirmə daimi deyil.
        status: 302,
        headers: { Location: location },
    });
}

async function resolveVersion(id: string): Promise<CvVersion | null> {
    if (LANGS.includes(id as (typeof LANGS)[number])) {
        return getActiveCvVersion(normaliseLang(id));
    }

    const numeric = Number(id);
    if (!Number.isInteger(numeric) || numeric <= 0) return null;

    const version = await getCvVersion(numeric);
    if (!version) return null;

    // ⚠️ YALNIZ SAYTDA GÖSTƏRİLMƏSİ SEÇİLMİŞ VERSİYALAR VERİLİR. Bu yoxlama
    // olmasaydı, nömrəni bir-bir artırmaqla paneldə hazırlanan, hələ
    // göstərilməyən CV-ləri yükləmək mümkün olardı.
    //
    // ---------------------------------------------------------------------
    // ⚠️ SAHİB İSTİSNADIR — ÖLÇÜLMÜŞ QÜSUR (2026-09-22)
    // ---------------------------------------------------------------------
    //
    // Əvvəl istisna yox idi və nəticəsi bu oldu: paneldə yeni versiya
    // yaradılan kimi onun «PDF ↓» və «Word ↓» düymələri 404 verirdi, çünki
    // təzə versiya nə `is_active`, nə də `is_public` olurdu. Sahibin sözü:
    // «pdf kimi bax basiram olmur docx kimide olmur nedense».
    //
    // (2026-09-23-dən təzə versiya ARTIQ arxivdə görünən yaradılır, yəni bu
    // hal nadirləşdi — amma yoxlama qalır: sahib onu paneldən söndürə bilər.)
    //
    // Yoxlama ZİYARƏTÇİ üçündür, sahib üçün yox. Sessiyası olan adam onsuz da
    // `/admin/cv/<id>` səhifəsində həmin versiyanın bütün məzmununu görür.
    if (!version.is_public && !version.is_active) {
        if (!(await getSession())) return null;
    }

    return version;
}

export async function GET(
    request: Request,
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
    // özünün yüklədiyi sənəd də bu yolla gəlir.
    if (stored) return redirectTo(encodeURI(`/${stored}`));

    if (version.kind === 'file') {
        return new NextResponse('Bu CV üçün həmin format yoxdur', { status: 404 });
    }

    // `?mode=` DÜZÜLÜŞÜ dəyişir, MƏZMUNU yox — `snapshot` dondurulmuş qalır.
    const requested = new URL(request.url).searchParams.get('mode');
    const mode: CvMode = requested ? normaliseMode(requested) : version.options.mode;

    // PDF = ÇAP SƏHİFƏSİ. Ünvan sxemi saxlanılır ki, arxivdəki düymələr və
    // köhnə linklər işləməyə davam etsin.
    if (format === 'pdf') return redirectTo(`/cv/${version.id}?mode=${mode}`);

    const filename = `humbat-jamalov-cv-${slug(version.label)}-${version.lang}.docx`;

    // Generasiya SORĞU ANINDA olur, fayl saxlanılmır.
    //
    // Səbəb: `snapshot` dondurulmuşdur (bax `0004_cv.sql`), yəni eyni
    // versiyadan həmişə eyni sənəd çıxır. Faylı diskdə saxlamaq ikinci bir
    // həqiqət mənbəyi yaradardı.
    const body = await (await import('@/lib/cv-docx')).renderCvDocx(version.snapshot, mode);

    return new NextResponse(new Uint8Array(body), {
        headers: {
            'Content-Type': DOCX_TYPE,
            'Content-Disposition': `attachment; filename="${filename}"`,
            // Məzmun versiyaya bağlıdır və versiya dəyişmir; bir saatlıq keş
            // təkrar sorğuları kəsir. Versiya silinsə, ünvan onsuz da 404 verir.
            //
            // ⚠️ PUBLİK OLMAYAN versiya `private`-dır: onu yalnız sahib görür,
            // yəni aradakı keş (Caddy, brauzer proxy-si) onu saxlayıb başqasına
            // verməməlidir.
            'Cache-Control': (version.is_public || version.is_active)
                ? 'public, max-age=3600'
                : 'private, no-store',
        },
    });
}
