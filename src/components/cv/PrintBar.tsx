'use client';

import { useState } from 'react';

// Çap zolağı: çap düyməsi + ölçü tənzimi.
//
// ---------------------------------------------------------------------------
// NİYƏ ÖLÇÜNÜ İNSAN SEÇİR
// ---------------------------------------------------------------------------
//
// 2026-09-23-ə qədər «kompakt» rejimin miqyasını SERVER tapırdı: sənəd altı
// ölçüdə quru rejimdə yığılır, bir səhifəyə sığan ən böyüyü seçilirdi. O
// mühərrik (`cv-pdf.ts`) silindi — PDF-i artıq brauzer çap edir.
//
// ⚠️ VƏ ÖLÇÜLDÜ Kİ, KÖHNƏ MİQYAS BRAUZERDƏ İŞLƏMİR. Eyni məzmun, köhnə
// mühərrikin seçdiyi 0.95 miqyası ilə brauzerdə çap ediləndə İKİ səhifə
// verdi (Edge headless, `--print-to-pdf`, A4). Səbəb sadədir: o rəqəm
// pdf-lib düzülüşü üçün tapılmışdı — başqa sətir aralığı, başqa boşluqlar.
// Ölməyən mühərrikin rəqəmini yaşayan düzülüşə vermək, dəqiqliyi uydurmaq
// olardı.
//
// İndi ölçünü insan seçir və NƏTİCƏNİ DƏRHAL GÖRÜR: brauzerin çap önizləməsi
// səhifə sayını özü yazır. Server təxmin edir, son sözü göz deyir.
//
// Dəyər `--cv-scale` CSS dəyişəninə yazılır (bax `cv.css`) və ünvana da
// düşür (`?scale=`), yəni seçilmiş ölçü ilə link göndərmək olur.

const MIN = 0.6;
const MAX = 1.0;
const STEP = 0.05;

export default function PrintBar({
    initialScale,
    az,
}: {
    initialScale: number;
    az: boolean;
}) {
    const [scale, setScale] = useState(initialScale);

    function apply(next: number) {
        const clamped = Math.min(MAX, Math.max(MIN, Math.round(next * 100) / 100));
        setScale(clamped);

        // Sənədin özünə birbaşa yazılır — səhifə yenilənmir, çünki çap
        // önizləməsini açıb-bağlamadan ölçü dəyişdirmək lazımdır.
        document.getElementById('cv-scope')?.style.setProperty('--cv-scale', String(clamped));

        // Ünvan da yenilənir ki, seçilmiş ölçü linkdə qalsın. `replaceState`
        // işlənir: hər addım brauzerin geri düyməsinə bir sətir əlavə
        // etməməlidir.
        const url = new URL(window.location.href);
        url.searchParams.set('scale', String(clamped));
        window.history.replaceState(null, '', url);
    }

    return (
        <div className="cv-bar">
            <button type="button" className="cv-print-btn" onClick={() => window.print()}>
                {az ? 'PDF olaraq çap et' : 'Print as PDF'}
            </button>

            <span className="cv-size">
                <button
                    type="button" className="cv-size-btn"
                    onClick={() => apply(scale - STEP)}
                    disabled={scale <= MIN}
                    aria-label={az ? 'Kiçilt' : 'Smaller'}
                >
                    −
                </button>
                <span className="cv-size-value">{Math.round(scale * 100)}%</span>
                <button
                    type="button" className="cv-size-btn"
                    onClick={() => apply(scale + STEP)}
                    disabled={scale >= MAX}
                    aria-label={az ? 'Böyüt' : 'Larger'}
                >
                    +
                </button>
            </span>
        </div>
    );
}
