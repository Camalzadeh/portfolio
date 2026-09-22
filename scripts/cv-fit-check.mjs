// `src/lib/cv-fit.ts` təxminçisini MƏLUM CAVABLARA qarşı işlədir.
//
// ---------------------------------------------------------------------------
// MƏLUM CAVABLAR HARADAN GƏLİR
// ---------------------------------------------------------------------------
//
// 2026-09-23-də serverdəki PDF mühərriki (`src/lib/cv-pdf.ts`, pdf-lib) silindi
// — PDF artıq brauzerin çapından çıxır. SİLİNMƏZDƏN ƏVVƏL o mühərrik sahibin
// real CV-si və ondan süni şəkildə böyüdülmüş yeddi variant üzərində
// işlədildi, cavabları `fixtures/cv-fit-known-answers.json`-a yazıldı: hər hal
// üçün səhifə sayı, seçilmiş miqyas və sığmama bayrağı.
//
// Onlar HƏQİQİ ölçülərdir (şrift metrikası ilə). Bu skript təxminçinin onlara
// nə qədər yaxın düşdüyünü göstərir.
//
//   node scripts/cv-fit-check.mjs            # cədvəl və yekun
//   node scripts/cv-fit-check.mjs --sweep    # AVG_CHAR-ı kalibrləmək üçün
//
// ⚠️ NODE 22.18+ VƏ YA 24 LAZIMDIR — skript `.ts` faylını birbaşa idxal edir
// və bu, Node-un tip-soyma (type stripping) imkanına söykənir. Layihənin
// qurulmasına aid deyil, yalnız bu yoxlama üçündür.
//
// ⚠️ TƏXMİN BİR PİLLƏ SƏHV DÜŞƏ BİLƏR və bu, qəbul edilir. Bir pillə 4-5%
// şrift ölçüsüdür; Word sənədi bir az böyük və ya kiçik çıxar, məzmun itmir.
// Skript pilləni sayır və ikidən çox pillə fərqi XƏTA sayılır.

import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE = path.join(HERE, 'fixtures', 'cv-fit-known-answers.json');

const SCALES = [1, 0.95, 0.91, 0.87, 0.83, 0.78];
const stepOf = (scale) => {
    const i = SCALES.indexOf(scale);
    return i === -1 ? SCALES.length : i;
};

const cases = JSON.parse(readFileSync(FIXTURE, 'utf8'));
const { estimateCvFit } = await import('../src/lib/cv-fit.ts');

// --- kalibrləmə süpürgəsi ---------------------------------------------------
//
// `AVG_CHAR`-ı bir-bir dəyişib hər dəyərin neçə məlum cavabı tutduğunu yazır.
// Modulun mənbəyi oxunur, sabit əvəz olunur və nüsxə müvəqqəti fayl kimi
// idxal edilir — `cv-fit.ts`-in özündə "sınaq üçün" arxa qapı açmamaq üçün.
async function sweep() {
    const source = path.join(HERE, '..', 'src', 'lib', 'cv-fit.ts');
    const raw = readFileSync(source, 'utf8');
    const dir = mkdtempSync(path.join(tmpdir(), 'cv-fit-sweep-'));

    for (const avg of [0.30, 0.34, 0.36, 0.38, 0.40, 0.43, 0.46, 0.48, 0.50, 0.52, 0.56, 0.60]) {
        const file = path.join(dir, `fit-${String(avg).replace('.', '')}.ts`);
        writeFileSync(file, raw.replace(/const AVG_CHAR = [\d.]+;/, `const AVG_CHAR = ${avg};`));

        const mod = await import(pathToFileURL(file).href);
        let exact = 0;
        let count = 0;
        let worst = 0;

        for (const c of cases) {
            for (const mode of ['compact', 'full']) {
                const want = c.expect[mode];
                if (!want) continue;
                const got = mod.estimateCvFit(c.snapshot, mode);
                count += 1;
                const drift = Math.abs(stepOf(got.scale) - stepOf(want.scale));
                if (drift === 0 && got.pages === want.pages) exact += 1;
                worst = Math.max(worst, drift, Math.abs(got.pages - want.pages));
            }
        }

        console.log(`AVG_CHAR=${avg.toFixed(2)}: ${exact}/${count} eyni, ən böyük sürüşmə ${worst}`);
    }

    rmSync(dir, { recursive: true, force: true });
}

if (process.argv.includes('--sweep')) {
    await sweep();
    process.exit(0);
}


let worstStep = 0;
let exact = 0;
let total = 0;
const rows = [];

for (const c of cases) {
    for (const mode of ['compact', 'full']) {
        const want = c.expect[mode];
        if (!want) continue;

        const got = estimateCvFit(c.snapshot, mode);
        const drift = Math.abs(stepOf(got.scale) - stepOf(want.scale));

        total += 1;
        if (drift === 0 && got.pages === want.pages) exact += 1;
        worstStep = Math.max(worstStep, drift);

        rows.push([
            `${c.id} (${c.entries} yazı)`.padEnd(18),
            mode.padEnd(8),
            `ölçülmüş ${want.pages}s/%${Math.round(want.scale * 100)}`.padEnd(22),
            `təxmin ${got.pages}s/%${Math.round(got.scale * 100)}`.padEnd(20),
            drift === 0 ? 'eyni' : `${drift} pillə`,
        ].join(' '));
    }
}

console.log(rows.join('\n'));
console.log(`\n${exact}/${total} tam üst-üstə düşdü, ən böyük sürüşmə: ${worstStep} pillə`);

if (worstStep > 2) {
    console.error('XƏTA: iki pillədən çox sürüşmə var — AVG_CHAR yenidən kalibrlənməlidir.');
    process.exit(1);
}
