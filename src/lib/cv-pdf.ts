import { readFile } from 'node:fs/promises';
import path from 'node:path';

import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, PDFString, rgb, type PDFFont, type PDFPage } from 'pdf-lib';

import type { CvMode, CvSnapshot } from '@/lib/cv-data';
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


// ---------------------------------------------------------------------------
// İKİ REJİM
// ---------------------------------------------------------------------------
//
// TƏLƏB (2026-09-22): «cv yaradanda modlar qoy, compact mode olsun hansiki
// axirda 1 sehifeye sigisdirmalidir, full ise sabit olcude ne qeder oldusa
// yazir».
//
//   full    — ölçülər SABİTDİR. Nə qədər yazı varsa, o qədər səhifə.
//   compact — sənəd BİR SƏHİFƏYƏ sığana qədər hər şey nisbətdə kiçilir.
//
// `compact` necə işləyir: düzülüş bir neçə MİQYASLA ölçülür (1.00, 0.95 …
// 0.70) və bir səhifəyə sığan ən BÖYÜK miqyas seçilir. Ölçmə addımları heç nə
// çəkmir — `Flow` quru rejimdə yalnız səhifə sayır — yəni səkkiz cəhdin
// qiyməti bir neçə millisaniyədir, şrift isə bir dəfə embed olunur.
//
// ⚠️ SIĞMAYAN CV KƏSİLMİR. Ən kiçik miqyasda da iki səhifə çıxırsa, sənəd iki
// səhifə verilir. Alternativ — yazıları atmaq — sahibin görmədiyi yerdə məzmun
// itirmək olardı; paneldə bunun əvəzinə XƏBƏRDARLIQ göstərilir.

const A4 = { width: 595.28, height: 841.89 };

// Kənarlar rejimə görə dəyişir. `full` saytın rahat kənarlarını saxlayır;
// `compact` mənbə CV-yə (`Compact - Elachi`, 0.5 sm yuxarı/aşağı, 1.2 sm yan)
// yaxınlaşır, çünki bir səhifəyə sığdırmaq üçün ilk verilən şey boş yerdir.
const MARGINS: Record<CvMode, { top: number; bottom: number; left: number; right: number }> = {
    full: { top: 40, bottom: 40, left: 42, right: 42 },
    compact: { top: 32, bottom: 28, left: 36, right: 36 },
};

// Rənglər saytın `globals.css`-indəki işıqlı tema dəyərləridir. Mənbə CV
// yaşıl işlədirdi; sayt isə terrakota vurğu ilə tanınır və CV saytın sənədidir.
const INK = rgb(0.09, 0.086, 0.102);        // #17161a
const MUTED = rgb(0.424, 0.408, 0.384);     // #6c6862
const FAINT = rgb(0.612, 0.588, 0.553);     // #9c968d
const ACCENT = rgb(0.698, 0.271, 0.122);    // #b2451f
const RULE = rgb(0.804, 0.78, 0.734);       // #cdc7bb

const BASE_SIZE = {
    name: 17,
    role: 9.5,
    contact: 8.5,
    section: 9.5,
    title: 9.5,
    meta: 8,
    body: 8.5,
};

const BASE_LEAD = 1.32;   // sətirlər arası — şrift ölçüsünə vurulur

/**
 * Bir miqyasdakı bütün ölçülər.
 *
 * Hər şey BURADAN gəlir — `Flow`-un içində bir dənə də sabit rəqəm yoxdur.
 * Əvvəl belə deyildi və nəticəsi bu idi: bir ölçünü dəyişmək üçün faylda
 * səpələnmiş yeddi yerə toxunmaq lazım gəlirdi, `compact` isə ümumiyyətlə
 * mümkün olmazdı.
 */
interface Metrics {
    scale: number;
    size: typeof BASE_SIZE;
    lead: number;
    margin: { top: number; bottom: number; left: number; right: number };
    contentWidth: number;
    /** Boşluqlar da miqyaslanır — yalnız şrifti kiçiltmək sıx CV vermir. */
    step: (value: number) => number;
}

function metricsFor(mode: CvMode, scale: number): Metrics {
    const margin = MARGINS[mode];
    const size = Object.fromEntries(
        Object.entries(BASE_SIZE).map(([k, v]) => [k, v * scale]),
    ) as typeof BASE_SIZE;

    return {
        scale,
        size,
        // Sətir aralığı miqyasla TAM kiçilmir: 0.7-də 1.32 çox sıxdır və
        // sətirlər bir-birinə dəyir. Aşağı hədd 1.18-dir.
        lead: Math.max(1.18, BASE_LEAD * (0.55 + 0.45 * scale)),
        margin,
        contentWidth: A4.width - margin.left - margin.right,
        step: (value: number) => value * scale,
    };
}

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
 *
 * QURU REJİM (`drawing = false`): heç nə çəkilmir, səhifə yaradılmır, yalnız
 * `pages` sayılır. `compact` miqyası məhz bununla tapılır — ölçmək üçün sənəd
 * qurmaq lazım deyil, çünki eni hesablayan şey şriftdir, səhifə yox.
 */
class Flow {
    private doc: PDFDocument;
    private regular: PDFFont;
    private semibold: PDFFont;
    private page: PDFPage | null;
    private y: number;
    private m: Metrics;
    private drawing: boolean;

    /** Neçə səhifə oldu. `compact` axtarışının cavabı budur. */
    pages: number;

    constructor(
        doc: PDFDocument,
        regular: PDFFont,
        semibold: PDFFont,
        metrics: Metrics,
        drawing = true,
    ) {
        this.doc = doc;
        this.regular = regular;
        this.semibold = semibold;
        this.m = metrics;
        this.drawing = drawing;
        this.pages = 1;
        this.page = drawing ? doc.addPage([A4.width, A4.height]) : null;
        this.y = A4.height - metrics.margin.top;
    }

    /** Mətnin eni. Düzülüş kodu şriftə birbaşa toxunmasın deyə buradadır. */
    widthOf(value: string, size: number, bold = false): number {
        return (bold ? this.semibold : this.regular).widthOfTextAtSize(value, size);
    }

    private ensure(height: number) {
        if (this.y - height >= this.m.margin.bottom) return;
        this.pages += 1;
        if (this.drawing) this.page = this.doc.addPage([A4.width, A4.height]);
        this.y = A4.height - this.m.margin.top;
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
        const height = opts.size * this.m.lead;

        this.ensure(height);
        this.y -= height;

        const x = opts.align === 'right'
            ? A4.width - this.m.margin.right - width
            : opts.x ?? this.m.margin.left;

        if (this.drawing && this.page) {
            this.page.drawText(value, {
                x,
                y: this.y + opts.size * 0.28,
                size: opts.size,
                font,
                color: opts.color ?? INK,
            });
        }

        return { x, y: this.y + opts.size * 0.28, width, height };
    }

    /** Sətirlərə bölünən abzas. */
    paragraph(
        value: string,
        opts: { size: number; color?: ReturnType<typeof rgb>; x?: number; width?: number },
    ) {
        const x = opts.x ?? this.m.margin.left;
        const width = opts.width ?? (A4.width - this.m.margin.right - x);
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
            ? this.regular.widthOfTextAtSize(right, this.m.size.meta) + this.m.step(12)
            : 0;
        const leftMax = this.m.contentWidth - rightWidth;

        let title = left;
        if (this.semibold.widthOfTextAtSize(title, this.m.size.title) > leftMax) {
            while (title.length > 8
                && this.semibold.widthOfTextAtSize(`${title}…`, this.m.size.title) > leftMax) {
                title = title.slice(0, -1);
            }
            title = `${title}…`;
        }

        const row = this.text(title, { size: this.m.size.title, bold: true });

        if (right) {
            // Tarix EYNİ sətirdə olmalıdır, ona görə kursor geri qaytarılır.
            this.y += row.height;
            this.text(right, { size: this.m.size.meta, color: FAINT, align: 'right' });
        }
    }

    /** Bölmə başlığı: böyük hərflərlə ad və altından xətt. */
    section(title: string, lang: Lang) {
        this.gap(this.m.step(10));
        this.ensure(this.m.size.section * this.m.lead + this.m.step(8));
        this.text(upperCase(title, lang), {
            size: this.m.size.section, bold: true, color: ACCENT,
        });

        this.y -= this.m.step(3);
        if (this.drawing && this.page) {
            this.page.drawLine({
                start: { x: this.m.margin.left, y: this.y },
                end: { x: A4.width - this.m.margin.right, y: this.y },
                thickness: 0.6,
                color: RULE,
            });
        }
        this.y -= this.m.step(6);
    }

    /** Maddə sətri — mənbə CV-dəki kimi qısa tire ilə. */
    bullet(value: string) {
        const indent = this.m.step(10);
        const lines = wrap(value, this.regular, this.m.size.body, this.m.contentWidth - indent);
        lines.forEach((line, i) => {
            if (i === 0) {
                const row = this.text('–', { size: this.m.size.body, color: FAINT });
                this.y += row.height;
            }
            this.text(line, {
                size: this.m.size.body, color: MUTED, x: this.m.margin.left + indent,
            });
        });
    }

    /** Klikləyəndə açılan link. PDF-də bu, mətn deyil, ayrıca annotasiyadır. */
    link(rect: { x: number; y: number; width: number; height: number }, url: string) {
        if (!this.drawing || !this.page) return;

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
}

/**
 * Sənədin bütün məzmununu axına yazır.
 *
 * Həm ÇƏKMƏ, həm ÖLÇMƏ bu funksiyadan keçir — iki ayrı düzülüş kodu olsaydı,
 * ölçülən ilə çəkilən bir-birindən sürüşərdi və `compact` yanlış miqyas
 * seçərdi.
 */
function layout(flow: Flow, snapshot: CvSnapshot, m: Metrics) {
    flow.text(snapshot.name, { size: m.size.name, bold: true });
    flow.text(snapshot.role, { size: m.size.role, color: MUTED });

    if (snapshot.contact.length > 0) {
        flow.gap(m.step(4));
        // Əlaqə sətri: dəyərlər " · " ilə ayrılır və hər biri ayrıca linkdir.
        // Ona görə sətir bir dəfəyə çəkilmir — hər parça ayrıca çəkilir ki,
        // linkin düzbucağı düzgün yerə düşsün.
        let x = m.margin.left;
        const parts = snapshot.contact;
        const size = m.size.contact;

        for (let i = 0; i < parts.length; i += 1) {
            const value = parts[i].value;
            const width = flow.widthOf(value, size);
            const sepWidth = flow.widthOf('  ·  ', size);

            // Bir sətirdə yerləşməyən əlaqə sahələri sonrakı sətrə keçir.
            if (x + width > A4.width - m.margin.right) {
                x = m.margin.left;
                flow.gap(size * m.lead);
            }

            const row = flow.text(value, { size, color: MUTED, x });
            if (parts[i].href) flow.link(row, parts[i].href as string);

            // Növbəti parça eyni sətirdə: kursoru geri qaytarırıq.
            if (i < parts.length - 1) {
                flow.gap(-row.height);
                const sep = flow.text('·', { size, color: FAINT, x: x + width + m.step(6) });
                flow.gap(-sep.height);
                x += width + sepWidth;
            }
        }
    }

    if (snapshot.summary) {
        flow.gap(m.step(8));
        flow.paragraph(snapshot.summary, { size: m.size.body, color: MUTED });
    }

    for (const section of snapshot.sections) {
        flow.section(section.title, snapshot.lang);

        for (const entry of section.entries) {
            flow.titleRow(entry.title, entry.meta);
            flow.gap(m.step(1.5));

            const second = [entry.org, entry.note].filter(Boolean).join(' · ');
            if (second) flow.paragraph(second, { size: m.size.meta, color: MUTED });

            for (const line of entry.lines) flow.bullet(line);

            if (entry.links.length > 0) {
                // Linklər bir sətirdə, yan-yana.
                let x = m.margin.left;
                for (const link of entry.links) {
                    const width = flow.widthOf(link.label, m.size.meta);
                    if (x + width > A4.width - m.margin.right) break;
                    const row = flow.text(link.label, { size: m.size.meta, color: ACCENT, x });
                    flow.link(row, link.url);
                    flow.gap(-row.height);
                    x += width + m.step(10);
                }
                flow.gap(m.size.meta * m.lead);
            }

            if (entry.tags.length > 0) {
                flow.paragraph(entry.tags.join(' · '), { size: m.size.meta, color: FAINT });
            }

            flow.gap(m.step(7));
        }
    }

    if (snapshot.skills.length > 0) {
        flow.section(snapshot.lang === 'az' ? 'Bacarıqlar' : 'Skills', snapshot.lang);
        flow.paragraph(snapshot.skills.join(' · '), { size: m.size.body, color: MUTED });
    }
}

// Sınanan miqyaslar.
//
// ⚠️ AŞAĞI HƏDD ÖLÇÜLMÜŞDÜR, seçilməmişdir. Əvvəl 0.70 idi və şərhdə «ondan
// kiçiyi 6 punktdan az olar» yazılmışdı — sənəd yoxlananda məlum oldu ki, 0.70
// ÖZÜ 5.95 pt mətn verir (`8.5 × 0.70`), yəni hədd öz izahına zidd idi.
//
// İndi hədd 0.78-dir: mətn 6.63 pt, tarix və teqlər 6.24 pt. Bu, çap olunanda
// hələ oxunan ən kiçik ölçüdür. Daha aşağı düşmək əvəzinə sənəd İKİ SƏHİFƏ
// verilir — oxunmayan bir səhifə, oxunan iki səhifədən pisdir.
const SCALES = [1, 0.95, 0.91, 0.87, 0.83, 0.78];

export interface CvPdfResult {
    bytes: Uint8Array;
    /** Neçə səhifə oldu. */
    pages: number;
    /** Seçilmiş miqyas — `full`-da həmişə 1. */
    scale: number;
    /** `compact` istəndi, amma ən kiçik miqyasda da sığmadı. */
    overflowed: boolean;
}

/**
 * Bir səhifəyə sığan ən böyük miqyası tapır.
 *
 * `full`-da axtarış yoxdur — miqyas 1-dir və səhifə sayı nə olursa olsun.
 */
function findScale(
    doc: PDFDocument,
    regular: PDFFont,
    semibold: PDFFont,
    snapshot: CvSnapshot,
    mode: CvMode,
): { scale: number; overflowed: boolean } {
    if (mode !== 'compact') return { scale: 1, overflowed: false };

    let scale = 1;
    for (const candidate of SCALES) {
        const probe = metricsFor(mode, candidate);
        const dry = new Flow(doc, regular, semibold, probe, false);
        layout(dry, snapshot, probe);
        scale = candidate;
        if (dry.pages === 1) return { scale, overflowed: false };
    }
    return { scale, overflowed: true };
}

/**
 * Sənədi QURMADAN ölçür: neçə səhifə, hansı miqyas.
 *
 * Panel bunu səhifə açılanda çağırır — sahib «bir səhifəyə sığdı?» sualının
 * cavabını çap edəndə yox, ORADA görməlidir. Baytlar yaradılmır, yəni qiymət
 * yalnız hesablamadır.
 */
export async function measureCvFit(
    snapshot: CvSnapshot,
    mode: CvMode,
): Promise<{ pages: number; scale: number; overflowed: boolean }> {
    const { regular, semibold } = await loadFonts();
    const doc = await PDFDocument.create();
    doc.registerFontkit(fontkit);

    const fontRegular = await doc.embedFont(regular, { subset: true });
    const fontSemibold = await doc.embedFont(semibold, { subset: true });

    const { scale, overflowed } = findScale(doc, fontRegular, fontSemibold, snapshot, mode);

    const metrics = metricsFor(mode, scale);
    const dry = new Flow(doc, fontRegular, fontSemibold, metrics, false);
    layout(dry, snapshot, metrics);

    return { pages: dry.pages, scale, overflowed };
}

/**
 * DOCX tərəfi üçün eyni hesab.
 *
 * ⚠️ WORD-DƏ SƏHİFƏ SAYINI SERVER TƏYİN EDƏ BİLMİR — səhifələməni sənədi açan
 * Word özü edir. Ona görə `cv-docx.ts` burada tapılmış miqyası GÖTÜRÜR və eyni
 * nisbətdə kiçildir. İki sənəd eyni məzmundan, eyni ölçülərlə qurulduğuna görə
 * nəticə praktikada üst-üstə düşür, amma bu, ZƏMANƏT DEYİL: fərqli şrift
 * (Calibri), fərqli sətir qırılması. Sınandı, sözü verilmir.
 */
export async function measureCvScale(snapshot: CvSnapshot, mode: CvMode): Promise<number> {
    if (mode !== 'compact') return 1;

    const { regular, semibold } = await loadFonts();
    const doc = await PDFDocument.create();
    doc.registerFontkit(fontkit);

    const fontRegular = await doc.embedFont(regular, { subset: true });
    const fontSemibold = await doc.embedFont(semibold, { subset: true });

    return findScale(doc, fontRegular, fontSemibold, snapshot, mode).scale;
}

/**
 * Snapshot-dan PDF qurur və nəticə haqqında da məlumat verir.
 *
 * Quruluş mənbə CV-dən (`portfolio/cvs/…Compact - Elachi`) götürülüb: ad,
 * bir sətirlik əlaqə zolağı, xətlə ayrılan bölmələr, hər yazı bir sətir
 * başlıq + sağda tarix.
 */
export async function renderCvPdfDetailed(
    snapshot: CvSnapshot,
    mode: CvMode = 'compact',
): Promise<CvPdfResult> {
    const { regular, semibold } = await loadFonts();

    const doc = await PDFDocument.create();
    doc.registerFontkit(fontkit);

    const fontRegular = await doc.embedFont(regular, { subset: true });
    const fontSemibold = await doc.embedFont(semibold, { subset: true });

    // Miqyası TAPMAQ: quru gedişlər. Şrift artıq embed olunub, ona görə hər
    // gediş yalnız hesablamadır — səhifə yaradılmır, qlif yazılmır.
    const fit = findScale(doc, fontRegular, fontSemibold, snapshot, mode);
    const { scale, overflowed } = fit;

    doc.setTitle(`${snapshot.name} — CV`);
    doc.setAuthor(snapshot.name);
    doc.setCreator('jamalzadeh.inmytime.me');
    doc.setLanguage(snapshot.lang);

    const metrics = metricsFor(mode, scale);
    const flow = new Flow(doc, fontRegular, fontSemibold, metrics, true);
    layout(flow, snapshot, metrics);

    return {
        bytes: await doc.save(),
        pages: flow.pages,
        scale,
        overflowed,
    };
}

/** Yalnız baytlar lazım olanda. */
export async function renderCvPdf(
    snapshot: CvSnapshot,
    mode: CvMode = 'compact',
): Promise<Uint8Array> {
    return (await renderCvPdfDetailed(snapshot, mode)).bytes;
}
