import { readFile } from 'node:fs/promises';
import path from 'node:path';

import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, PDFString, rgb, type PDFFont, type PDFPage } from 'pdf-lib';

import type { CvSnapshot } from '@/lib/cv-data';
import type { Lang } from '@/lib/lang-shared';
import { upperCase } from '@/lib/text-case';

// CV-nin PDF variantı. SERVERDƏ yaradılır, sorğu anında.
//
// ---------------------------------------------------------------------------
// 0004-DƏKİ QƏRAR DƏYİŞDİ — VƏ NİYƏ
// ---------------------------------------------------------------------------
//
// `db/migrations/0004_cv.sql` yazırdı: "PDF-i SERVER YARATMIR", çünki
// Puppeteer/Chromium bu hostun yaddaş tavanına (192m) sığmır və
// `@react-pdf/renderer` ikinci runtime asılılığı olardı. Seçim brauzerin çap
// funksiyası idi.
//
// Sahib 2026-09-22-də tələbi dəyişdi: "cv generasiya olunanda mutleq onun hem
// docx formasi hemde pdf formasi olmalidir". Əl ilə çap edib geri yükləmək bu
// tələbi ödəmir — hər generasiya üçün iki əl əməliyyatı deməkdir və unudulan
// addım saytda yarımçıq CV qoyur.
//
// Rədd edilən variantlar EYNİ SƏBƏBLƏ rədd olunmuş qalır: Chromium (+300 MB
// image, ~200 MB RAM) və `@react-pdf/renderer` (yoga/wasm layout mühərriki).
// Buradakı yol üçüncüsüdür: `pdf-lib` — saf JavaScript, native asılılıq yox,
// wasm yox. Düzülüş mühərriki yoxdur, ona görə sətir qırılması və səhifə
// bölgüsü AŞAĞIDA ƏL İLƏ yazılıb. CV-nin quruluşu sadədir (başlıq, sətir,
// maddə), yəni bu qiymət ödənə bilər.
//
// ---------------------------------------------------------------------------
// ŞRİFT
// ---------------------------------------------------------------------------
//
// PDF-in standart şriftləri (Helvetica, Times) WinAnsi kodlaşmasındadır və
// orada `ə`, `ğ`, `ı`, `ş` YOXDUR — azərbaycanca CV onlarla sözün hərfi
// mənasında deşik çıxardı. Ona görə şrift EMBED olunur: `src/fonts/`-dakı
// kəsilmiş Inter (hər çəki ~65 KB, bax `scripts/fonts.py`).
//
// `subset: true` ilə PDF-ə yalnız işlənən qliflər düşür — bir səhifəlik CV
// üçün bu, fayla ~20 KB əlavə edir, tam şrift isə 400 KB olardı.

const A4 = { width: 595.28, height: 841.89 };

// Kənarlar. Mənbə CV (`Compact - Elachi`) 0.5 sm yuxarı/aşağı, 1.2 sm yan
// saxlayır — bir səhifəyə çox şey yerləşdirmək üçün. Burada bir az boş yer
// buraxılır: mənbə sənəd əl ilə yığılıb, bu isə avtomatik qurulur və çox dar
// kənar ilk uzun başlıqda pozulur.
const M = { top: 40, bottom: 40, left: 42, right: 42 };
const CONTENT_WIDTH = A4.width - M.left - M.right;

// Rənglər saytın `globals.css`-indəki işıqlı tema dəyərləridir. Mənbə CV
// yaşıl işlədirdi; sayt isə terrakota vurğu ilə tanınır və CV saytın sənədidir.
const INK = rgb(0.09, 0.086, 0.102);        // #17161a
const MUTED = rgb(0.424, 0.408, 0.384);     // #6c6862
const FAINT = rgb(0.612, 0.588, 0.553);     // #9c968d
const ACCENT = rgb(0.698, 0.271, 0.122);    // #b2451f
const RULE = rgb(0.804, 0.78, 0.734);       // #cdc7bb

const SIZE = {
    name: 17,
    role: 9.5,
    contact: 8.5,
    section: 9.5,
    title: 9.5,
    meta: 8,
    body: 8.5,
};

const LEAD = 1.32;   // sətirlər arası — şrift ölçüsünə vurulur

let fontCache: Promise<{ regular: Buffer; semibold: Buffer }> | null = null;

function loadFonts() {
    // ⚠️ YOL `process.cwd()`-DƏN QURULUR, `import` İLƏ YOX — yəni Next-in
    // modul izləməsi bu faylı zəmanətlə götürmür.
    //
    // Ölçüldü (2026-09-22): faktiki olaraq götürür — `.next/standalone/src/fonts/`
    // qurmadan sonra yerindədir və GHCR image-ində də var. Bu, `@vercel/nft`-in
    // evristikasıdır, müqavilə deyil, ona görə Dockerfile-da ayrıca `COPY`
    // sətri saxlanılır. Evristika dəyişsə səhv YALNIZ produksiyada görünərdi.
    fontCache ??= (async () => {
        const dir = path.join(process.cwd(), 'src', 'fonts');
        const [regular, semibold] = await Promise.all([
            readFile(path.join(dir, 'Inter-Regular.subset.ttf')),
            readFile(path.join(dir, 'Inter-SemiBold.subset.ttf')),
        ]);
        return { regular, semibold };
    })();
    return fontCache;
}

/** Mətni verilən enə sığan sətirlərə bölür. */
function wrap(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
    const words = text.split(/\s+/).filter(Boolean);
    if (words.length === 0) return [];

    const lines: string[] = [];
    let current = words[0];

    for (const word of words.slice(1)) {
        const candidate = `${current} ${word}`;
        if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
            current = candidate;
        } else {
            lines.push(current);
            current = word;
        }
    }
    lines.push(current);
    return lines;
}

/**
 * Sənədin axını: kursor, səhifə dəyişməsi və link annotasiyaları.
 *
 * Sadə bir axın mühərrikidir — `pdf-lib`-də belə bir şey yoxdur, orada hər
 * mətn mütləq koordinata çəkilir. Səhifənin sonuna çatanda yeni səhifə açmaq
 * ƏL İLƏ edilməlidir, yoxsa mətn kənardan çıxır və PDF-də bu, heç bir xəta
 * vermədən sadəcə görünməz olur.
 */
class Flow {
    private doc: PDFDocument;
    private regular: PDFFont;
    private semibold: PDFFont;
    private page: PDFPage;
    private y: number;

    constructor(doc: PDFDocument, regular: PDFFont, semibold: PDFFont) {
        this.doc = doc;
        this.regular = regular;
        this.semibold = semibold;
        this.page = doc.addPage([A4.width, A4.height]);
        this.y = A4.height - M.top;
    }

    private ensure(height: number) {
        if (this.y - height >= M.bottom) return;
        this.page = this.doc.addPage([A4.width, A4.height]);
        this.y = A4.height - M.top;
    }

    gap(h: number) {
        this.y -= h;
    }

    /** Bir sətir mətn. Qaytarır: sətrin sol-alt küncü (link üçün lazımdır). */
    text(
        value: string,
        opts: {
            size: number;
            bold?: boolean;
            color?: ReturnType<typeof rgb>;
            x?: number;
            align?: 'left' | 'right';
        },
    ): { x: number; y: number; width: number; height: number } {
        const font = opts.bold ? this.semibold : this.regular;
        const width = font.widthOfTextAtSize(value, opts.size);
        const height = opts.size * LEAD;

        this.ensure(height);
        this.y -= height;

        const x = opts.align === 'right'
            ? A4.width - M.right - width
            : opts.x ?? M.left;

        this.page.drawText(value, {
            x,
            y: this.y + opts.size * 0.28,
            size: opts.size,
            font,
            color: opts.color ?? INK,
        });

        return { x, y: this.y + opts.size * 0.28, width, height };
    }

    /** Sətirlərə bölünən abzas. */
    paragraph(
        value: string,
        opts: { size: number; color?: ReturnType<typeof rgb>; x?: number; width?: number },
    ) {
        const x = opts.x ?? M.left;
        const width = opts.width ?? (A4.width - M.right - x);
        for (const line of wrap(value, this.regular, opts.size, width)) {
            this.text(line, { size: opts.size, color: opts.color, x });
        }
    }

    /**
     * Sol mətn + sağa dayanmış tarix, BİR sətirdə.
     *
     * Mənbə CV-nin əsas naxışı budur. Sol mətn uzun olsa tarixin üstünə
     * çıxardı, ona görə sol hissə tarixin enindən qalan yerə görə kəsilir —
     * kəsilmə yerinə "…" qoyulur ki, itən söz görünsün.
     */
    titleRow(left: string, right: string | null) {
        const rightWidth = right
            ? this.regular.widthOfTextAtSize(right, SIZE.meta) + 12
            : 0;
        const leftMax = CONTENT_WIDTH - rightWidth;

        let title = left;
        if (this.semibold.widthOfTextAtSize(title, SIZE.title) > leftMax) {
            while (title.length > 8
                && this.semibold.widthOfTextAtSize(`${title}…`, SIZE.title) > leftMax) {
                title = title.slice(0, -1);
            }
            title = `${title}…`;
        }

        const row = this.text(title, { size: SIZE.title, bold: true });

        if (right) {
            // Tarix EYNİ sətirdə olmalıdır, ona görə kursor geri qaytarılır.
            this.y += row.height;
            this.text(right, { size: SIZE.meta, color: FAINT, align: 'right' });
        }
    }

    /** Bölmə başlığı: böyük hərflərlə ad və altından xətt. */
    section(title: string, lang: Lang) {
        this.gap(10);
        this.ensure(SIZE.section * LEAD + 8);
        this.text(upperCase(title, lang), { size: SIZE.section, bold: true, color: ACCENT });

        this.y -= 3;
        this.page.drawLine({
            start: { x: M.left, y: this.y },
            end: { x: A4.width - M.right, y: this.y },
            thickness: 0.6,
            color: RULE,
        });
        this.y -= 6;
    }

    /** Maddə sətri — mənbə CV-dəki kimi qısa tire ilə. */
    bullet(value: string) {
        const indent = 10;
        const lines = wrap(value, this.regular, SIZE.body, CONTENT_WIDTH - indent);
        lines.forEach((line, i) => {
            if (i === 0) {
                const row = this.text('–', { size: SIZE.body, color: FAINT });
                this.y += row.height;
            }
            this.text(line, { size: SIZE.body, color: MUTED, x: M.left + indent });
        });
    }

    /** Klikləyəndə açılan link. PDF-də bu, mətn deyil, ayrıca annotasiyadır. */
    link(rect: { x: number; y: number; width: number; height: number }, url: string) {
        const annot = this.doc.context.obj({
            Type: 'Annot',
            Subtype: 'Link',
            Rect: [rect.x, rect.y - 2, rect.x + rect.width, rect.y + rect.height],
            // Sıfır enli çərçivə: PDF oxuyucuları defolt olaraq linkin ətrafına
            // qara düzbucaq çəkir və o, çap olunanda da qalır.
            Border: [0, 0, 0],
            A: {
                Type: 'Action',
                S: 'URI',
                URI: PDFString.of(url),
            },
        });
        this.page.node.addAnnot(this.doc.context.register(annot));
    }

    get cursor() {
        return this.y;
    }
}

/**
 * Snapshot-dan PDF qurur.
 *
 * Quruluş mənbə CV-dən (`portfolio/cvs/…Compact - Elachi`) götürülüb: ad,
 * bir sətirlik əlaqə zolağı, xətlə ayrılan bölmələr, hər yazı bir sətir
 * başlıq + sağda tarix.
 */
export async function renderCvPdf(snapshot: CvSnapshot): Promise<Uint8Array> {
    const { regular, semibold } = await loadFonts();

    const doc = await PDFDocument.create();
    doc.registerFontkit(fontkit);

    const fontRegular = await doc.embedFont(regular, { subset: true });
    const fontSemibold = await doc.embedFont(semibold, { subset: true });

    doc.setTitle(`${snapshot.name} — CV`);
    doc.setAuthor(snapshot.name);
    doc.setCreator('jamalzadeh.inmytime.me');
    doc.setLanguage(snapshot.lang);

    const flow = new Flow(doc, fontRegular, fontSemibold);

    flow.text(snapshot.name, { size: SIZE.name, bold: true });
    flow.text(snapshot.role, { size: SIZE.role, color: MUTED });

    if (snapshot.contact.length > 0) {
        flow.gap(4);
        // Əlaqə sətri: dəyərlər " · " ilə ayrılır və hər biri ayrıca linkdir.
        // Ona görə sətir bir dəfəyə çəkilmir — hər parça ayrıca çəkilir ki,
        // linkin düzbucağı düzgün yerə düşsün.
        let x = M.left;
        const parts = snapshot.contact;
        const size = SIZE.contact;

        // Bir sətirdə yerləşməyən əlaqə sahələri sonrakı sətrə keçir.
        for (let i = 0; i < parts.length; i += 1) {
            const value = parts[i].value;
            const width = fontRegular.widthOfTextAtSize(value, size);
            const sepWidth = fontRegular.widthOfTextAtSize('  ·  ', size);

            if (x + width > A4.width - M.right) {
                x = M.left;
                flow.gap(size * LEAD);
            }

            const row = flow.text(value, { size, color: MUTED, x });
            if (parts[i].href) flow.link(row, parts[i].href as string);

            // Növbəti parça eyni sətirdə: kursoru geri qaytarırıq.
            if (i < parts.length - 1) {
                flow.gap(-row.height);
                const sep = flow.text('·', { size, color: FAINT, x: x + width + 6 });
                flow.gap(-sep.height);
                x += width + sepWidth;
            }
        }
    }

    if (snapshot.summary) {
        flow.gap(8);
        flow.paragraph(snapshot.summary, { size: SIZE.body, color: MUTED });
    }

    for (const section of snapshot.sections) {
        flow.section(section.title, snapshot.lang);

        for (const entry of section.entries) {
            flow.titleRow(entry.title, entry.meta);
            flow.gap(1.5);

            const second = [entry.org, entry.note].filter(Boolean).join(' · ');
            if (second) flow.paragraph(second, { size: SIZE.meta, color: MUTED });

            for (const line of entry.lines) flow.bullet(line);

            if (entry.links.length > 0) {
                // Linklər bir sətirdə, yan-yana.
                let x = M.left;
                for (const link of entry.links) {
                    const width = fontRegular.widthOfTextAtSize(link.label, SIZE.meta);
                    if (x + width > A4.width - M.right) break;
                    const row = flow.text(link.label, { size: SIZE.meta, color: ACCENT, x });
                    flow.link(row, link.url);
                    flow.gap(-row.height);
                    x += width + 10;
                }
                flow.gap(SIZE.meta * LEAD);
            }

            if (entry.tags.length > 0) {
                flow.paragraph(entry.tags.join(' · '), { size: SIZE.meta, color: FAINT });
            }

            flow.gap(7);
        }
    }

    if (snapshot.skills.length > 0) {
        flow.section(snapshot.lang === 'az' ? 'Bacarıqlar' : 'Skills', snapshot.lang);
        flow.paragraph(snapshot.skills.join(' · '), { size: SIZE.body, color: MUTED });
    }

    return doc.save();
}
