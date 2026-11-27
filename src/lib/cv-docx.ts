import {
    BorderStyle,
    Document,
    ExternalHyperlink,
    Packer,
    Paragraph,
    TabStopType,
    TextRun,
} from 'docx';

import type { CvMode, CvSnapshot } from '@/lib/cv-data';
import type { Lang } from '@/lib/lang-shared';
import { estimateCvScale } from '@/lib/cv-fit';
import { SITE_HOST } from '@/lib/site-url';
import { upperCase } from '@/lib/text-case';

// CV-nin DOCX variantı.
//
// NİYƏ DOCX DA LAZIMDIR
//
// Sahibin öz arxivindəki hər CV-nin iki forması var (`portfolio/cvs/words/` və
// `categorised/`) və səbəb praktikdir: iş elanlarının bir hissəsi Word sənədi
// istəyir, bəziləri isə CV-ni öz sisteminə "parse" edir — PDF-dən çıxarılan
// mətn sütun və tab-larda qarışır, DOCX-də isə quruluş sənədin özündədir.
//
// ---------------------------------------------------------------------------
// ŞRİFT VƏ ÖLÇÜLƏR — MƏNBƏ CV-DƏN
// ---------------------------------------------------------------------------
//
// Ölçülər `portfolio/cvs/words/Humbat Jamalov - Compact - Elachi.docx`
// faylından oxunub (`word/styles.xml`):
//
//     Normal       9 pt          (sz 18 — yarım-punktdur, ona görə 2 dəfə çox)
//     Heading 1    16 pt, qalın  -> ad
//     Heading 2    11 pt, qalın  -> bölmə başlığı, altından xətt
//     Heading 3     8 pt, qalın  -> yazı başlığı
//     kənarlar     0.5 sm / 1.2 sm
//
// ⚠️ ŞRİFT ADI VERİLİR, FAYL YOX. DOCX şrifti embed etmir (etmək olar, amma
// Word onu yalnız icazə verilən halda işlədir) — sənəd açılan maşındakı
// şriftdən istifadə edir. Mənbə CV Calibri-dədir və Word olan hər maşında o
// var; Inter yoxdur. Yəni burada saytın şrifti İŞLƏNMİR və bu, qəsdəndir:
// olmayan şriftin yerinə Word öz seçdiyini qoyar və sənəd gözlənilməz görünər.
const FONT = 'Calibri';

// `docx` ölçüləri YARIM-PUNKTLA verir (Word-ün öz vahidi).
const BASE_SIZE = {
    name: 32,       // 16 pt
    role: 20,       // 10 pt
    contact: 17,    // 8.5 pt
    section: 22,    // 11 pt
    title: 18,      // 9 pt
    body: 17,       // 8.5 pt
    meta: 16,       // 8 pt
};

// ---------------------------------------------------------------------------
// REJİMLƏR — VƏ WORD-DƏ NƏYİN SÖZÜ VERİLMİR
// ---------------------------------------------------------------------------
//
// `full` sabit ölçüdür. `compact` isə TƏXMİN EDİLMİŞ miqyası götürür
// (`estimateCvScale`) və hər şeyi həmin nisbətdə kiçildir.
//
// ⚠️ 2026-09-23-DƏN BU RƏQƏM ÖLÇÜ DEYİL, TƏXMİNDİR. Əvvəl `cv-pdf.ts` sənədi
// həqiqi şrift metrikası ilə yığıb səhifələri sayırdı; həmin fayl silindi
// (PDF-i artıq brauzerin çapı yaradır). İndi sətirlər orta qlif eni ilə
// sayılır — `src/lib/cv-fit.ts`, silinmiş mühərrikin 16 cavabına qarşı
// yoxlanılıb.
//
// ⚠️ «BİR SƏHİFƏ» WORD-DƏ ONSUZ DA ZƏMANƏT DEYİLDİ. Səhifələməni sənədi açan
// Word edir, server yox. Üstəlik şrift də fərqlidir (Calibri, Inter deyil),
// yəni sətir qırılması bir az başqa düşür. Ona görə burada «sığdırılır» deyil,
// «eyni nisbətdə kiçildilir» yazılıb və panel də istifadəçiyə bunu belə deyir.

interface DocxMetrics {
    scale: number;
    size: typeof BASE_SIZE;
    marginX: number;
    marginY: number;
    /** Abzas aralıqları — yalnız şrifti kiçiltmək sıx sənəd vermir. */
    step: (value: number) => number;
}

function metricsFor(mode: CvMode, scale: number): DocxMetrics {
    const size = Object.fromEntries(
        // Word yarım-punktu TAM ədəd gözləyir; kəsr yazılsa bəzi versiyalarda
        // abzas ümumiyyətlə render olunmur.
        Object.entries(BASE_SIZE).map(([k, v]) => [k, Math.max(12, Math.round(v * scale))]),
    ) as typeof BASE_SIZE;

    return {
        scale,
        size,
        marginX: mode === 'compact' ? 600 : 680,
        marginY: mode === 'compact' ? 227 : 284,
        step: (value: number) => Math.round(value * scale),
    };
}

// Rənglər PDF variantı ilə eynidir — iki fayl eyni sənədin iki formasıdır.
const COLOR = {
    ink: '17161A',
    muted: '6C6862',
    faint: '9C968D',
    accent: 'B2451F',
};

// A4 eni 11906 twip. Sağa dayanan tarix üçün tab dayanacağı məhz məzmunun sağ
// kənarında olmalıdır — kənar rejimə görə dəyişdiyinə görə o da hesablanır.
const PAGE_WIDTH = 11906;

function contentWidth(m: DocxMetrics): number {
    return PAGE_WIDTH - m.marginX * 2;
}

function run(text: string, opts: { size: number; bold?: boolean; color?: string }) {
    return new TextRun({
        text,
        bold: opts.bold,
        size: opts.size,
        color: opts.color ?? COLOR.ink,
        font: FONT,
    });
}

/**
 * Başlıq + sağa dayanmış tarix, bir abzasda.
 *
 * Tarix AYRI ABZAS OLA BİLMƏZ: Word-də iki abzas iki sətirdir və CV iki dəfə
 * uzanar. Tab dayanacağı ilə eyni sətirdə qalır — mənbə CV-də də belədir.
 */
function titleRow(m: DocxMetrics, title: string, meta: string | null) {
    const children = [run(title, { size: m.size.title, bold: true })];

    if (meta) {
        children.push(new TextRun({ text: '\t', font: FONT }));
        children.push(run(meta, { size: m.size.meta, color: COLOR.faint }));
    }

    return new Paragraph({
        children,
        tabStops: [{ type: TabStopType.RIGHT, position: contentWidth(m) }],
        spacing: { before: m.step(120), after: m.step(20) },
        // Başlıq səhifənin son sətri olmamalıdır — altındakı maddələr o biri
        // səhifəyə düşsə, yazı iki yerə bölünür və oxunmur.
        keepNext: true,
    });
}

function sectionHeading(m: DocxMetrics, title: string, lang: Lang) {
    return new Paragraph({
        children: [run(upperCase(title, lang), { size: m.size.section, bold: true, color: COLOR.accent })],
        spacing: { before: m.step(200), after: m.step(60) },
        border: {
            bottom: { style: BorderStyle.SINGLE, size: 4, space: 1, color: 'CDC7BB' },
        },
        keepNext: true,
    });
}

/** Snapshot-dan DOCX qurur və baytları qaytarır. */
export async function renderCvDocx(
    snapshot: CvSnapshot,
    mode: CvMode = 'compact',
): Promise<Buffer> {
    // Miqyas PDF tərəfindən gəlir — bax yuxarıdakı xəbərdarlıq.
    const m = metricsFor(mode, estimateCvScale(snapshot, mode));
    const children: Paragraph[] = [];

    children.push(new Paragraph({
        children: [run(snapshot.name, { size: m.size.name, bold: true })],
        spacing: { after: m.step(20) },
    }));

    children.push(new Paragraph({
        children: [run(snapshot.role, { size: m.size.role, color: COLOR.muted })],
        spacing: { after: m.step(60) },
    }));

    if (snapshot.contact.length > 0) {
        // Əlaqə sətri: hər dəyər ayrıca link, aralarında nöqtə.
        const parts: (TextRun | ExternalHyperlink)[] = [];
        snapshot.contact.forEach((c, i) => {
            if (i > 0) parts.push(run('   ·   ', { size: m.size.contact, color: COLOR.faint }));
            parts.push(c.href
                ? new ExternalHyperlink({
                    link: c.href,
                    children: [run(c.value, { size: m.size.contact, color: COLOR.accent })],
                })
                : run(c.value, { size: m.size.contact, color: COLOR.muted }));
        });

        children.push(new Paragraph({ children: parts, spacing: { after: m.step(80) } }));
    }

    if (snapshot.summary) {
        children.push(new Paragraph({
            children: [run(snapshot.summary, { size: m.size.body, color: COLOR.muted })],
            spacing: { after: m.step(60) },
        }));
    }

    for (const section of snapshot.sections) {
        children.push(sectionHeading(m, section.title, snapshot.lang));

        for (const entry of section.entries) {
            children.push(titleRow(m, entry.title, entry.meta));

            const second = [entry.org, entry.note].filter(Boolean).join(' · ');
            if (second) {
                children.push(new Paragraph({
                    children: [run(second, { size: m.size.meta, color: COLOR.muted })],
                    spacing: { after: m.step(20) },
                }));
            }

            for (const line of entry.lines) {
                children.push(new Paragraph({
                    children: [run(line, { size: m.size.body, color: COLOR.muted })],
                    bullet: { level: 0 },
                    spacing: { after: m.step(10) },
                }));
            }

            if (entry.links.length > 0) {
                const parts: (TextRun | ExternalHyperlink)[] = [];
                entry.links.forEach((link, i) => {
                    if (i > 0) parts.push(run('   ·   ', { size: m.size.meta, color: COLOR.faint }));
                    parts.push(new ExternalHyperlink({
                        link: link.url,
                        children: [run(link.label, { size: m.size.meta, color: COLOR.accent })],
                    }));
                });
                children.push(new Paragraph({ children: parts, spacing: { after: m.step(20) } }));
            }

            if (entry.tags.length > 0) {
                children.push(new Paragraph({
                    children: [run(entry.tags.join(' · '), { size: m.size.meta, color: COLOR.faint })],
                    spacing: { after: m.step(40) },
                }));
            }
        }
    }

    if (snapshot.skills.length > 0) {
        children.push(sectionHeading(m, snapshot.lang === 'az' ? 'Bacarıqlar' : 'Skills', snapshot.lang));
        children.push(new Paragraph({
            children: [run(snapshot.skills.join(' · '), { size: m.size.body, color: COLOR.muted })],
        }));
    }

    const doc = new Document({
        creator: snapshot.name,
        title: `${snapshot.name} — CV`,
        description: SITE_HOST,
        styles: {
            default: {
                document: {
                    run: { font: FONT, size: m.size.body, color: COLOR.ink },
                    // Word-ün defolt abzas aralığı 8 pt-dir və CV-ni bir
                    // səhifədən çıxarır. Aralıq hər abzasda ayrıca verilir.
                    paragraph: { spacing: { line: 240, after: 0 } },
                },
            },
        },
        sections: [{
            properties: {
                page: {
                    margin: {
                        top: m.marginY,
                        bottom: m.marginY,
                        left: m.marginX,
                        right: m.marginX,
                    },
                },
            },
            children,
        }],
    });

    // `toBuffer` Node-da işləyir; `toBlob` brauzer üçündür.
    return Packer.toBuffer(doc);
}
