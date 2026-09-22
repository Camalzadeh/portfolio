import Link from 'next/link';
import { notFound } from 'next/navigation';

import DeleteButton from '@/components/admin/DeleteButton';
import CvDocument from '@/components/cv/CvDocument';
import { requireSession } from '@/lib/auth';
import { getCvVersion } from '@/lib/cv-data';
import { estimateCvFit } from '@/lib/cv-fit';

import {
    activateCvVersionAction,
    attachCvDocxAction,
    attachCvPdfAction,
    deactivateCvVersionAction,
    deleteCvVersionAction,
    removeCvDocxAction,
    removeCvPdfAction,
    toggleCvPublicAction,
} from '../actions';

import '../../../../cv/cv.css';

const MODE_LABEL: Record<string, string> = {
    compact: 'Kompakt',
    full: 'Tam',
};

// Bir CV versiyası: önizləmə + saytda göstərmə + PDF.
//
// ÖNİZLƏMƏ HƏQİQİ SƏNƏDDİR — publik səhifə ilə eyni komponent və eyni CSS.
// Ayrı "admin görünüşü" olsaydı, ekranda gördüyün şeylə çap olunan şey
// arasında fərq yaranardı və bu fərq yalnız çap ediləndən sonra üzə çıxardı.

export default async function CvVersionPage({
    params,
    searchParams,
}: {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ saved?: string; error?: string }>;
}) {
    await requireSession();

    const [{ id }, query] = await Promise.all([params, searchParams]);
    const version = await getCvVersion(Number(id));
    if (!version) notFound();

    const entryCount = version.snapshot.sections.reduce((n, s) => n + s.entries.length, 0);

    // ⚠️ BU RƏQƏM ÖLÇÜ DEYİL, TƏXMİNDİR — 2026-09-23-də dəyişdi.
    //
    // Əvvəl sənəd həqiqətən qurulurdu (`cv-pdf.ts`, quru gediş, şrift
    // metrikası ilə) və səhifə sayı SAYILIRDI. Server PDF-i silindiyi üçün
    // sayacaq bir şey qalmadı: indi sətirlər orta qlif eni ilə təxmin edilir
    // (`cv-fit.ts`). Ekranda da «təxmin» sözü ilə yazılır — ölçünü itirib
    // cümləni saxlamaq, dəqiqliyi uydurmaq olardı.
    const fit = version.kind === 'generated'
        ? estimateCvFit(version.snapshot, version.options.mode)
        : null;

    const otherMode = version.options.mode === 'compact' ? 'full' : 'compact';

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
                <div>
                    <Link href="/admin/cv" className="font-mono text-xs text-ink-faint hover:text-accent">
                        ← CV
                    </Link>
                    <h1 className="adm-h1 mt-1">{version.label}</h1>
                </div>

                <div className="flex items-center gap-2">
                    <span className="adm-badge">{version.lang.toUpperCase()}</span>
                    <span className="adm-badge">{entryCount} yazı</span>
                    {version.is_active && <span className="adm-badge adm-badge-ok">saytda</span>}
                    {version.is_public && <span className="adm-badge">arxivdə</span>}
                    {version.kind === 'file'
                        ? <span className="adm-badge">hazır fayl</span>
                        : <span className="adm-badge">{MODE_LABEL[version.options.mode]}</span>}
                </div>
            </div>

            {query.error && <p className="adm-error">{query.error}</p>}
            {query.saved && <p className="adm-ok">Yadda saxlanıldı.</p>}

            {/* ------------------------------------------------- saytda göstər */}
            <section className="adm-card space-y-3">
                <h2 className="adm-h2">Saytda</h2>

                {version.is_active ? (
                    <>
                        <p className="text-sm text-ink-muted">
                            Bu versiya saytda görünür:{' '}
                            <Link
                                href={`/cv/${version.lang}`}
                                target="_blank"
                                className="text-accent underline underline-offset-4"
                            >
                                /cv/{version.lang} ↗
                            </Link>
                        </p>
                        <form action={deactivateCvVersionAction}>
                            <input type="hidden" name="id" value={version.id} />
                            <button type="submit" className="adm-btn adm-btn-sm">
                                Saytdan götür
                            </button>
                        </form>
                    </>
                ) : (
                    <>
                        <p className="text-sm text-ink-muted">
                            Bu versiya saytda görünmür. Aktiv etsən, həmin dildəki əvvəlki
                            versiya avtomatik söndürülür — <strong>hər dildə yalnız bir</strong>{' '}
                            versiya ola bilər (qayda bazadadır, kodda yox).
                        </p>
                        <form action={activateCvVersionAction}>
                            <input type="hidden" name="id" value={version.id} />
                            <button type="submit" className="adm-btn adm-btn-sm adm-btn-primary">
                                Saytda göstər
                            </button>
                        </form>
                    </>
                )}
            </section>

            {/* ------------------------------------------------------- arxivdə */}
            <section className="adm-card space-y-3">
                <h2 className="adm-h2">Arxivdə</h2>

                <p className="adm-hint">
                    <code className="adm-code">/cv</code> səhifəsində seçilmiş CV-lərin
                    hamısı siyahı kimi görünür. Bu, «saytda» seçimindən AYRIDIR: orada hər
                    dildə yalnız bir versiya ola bilər, burada isə istənilən sayda.
                </p>

                <form action={toggleCvPublicAction}>
                    <input type="hidden" name="id" value={version.id} />
                    <input type="hidden" name="value" value={version.is_public ? '0' : '1'} />
                    <button
                        type="submit"
                        className={'adm-btn adm-btn-sm' + (version.is_public ? '' : ' adm-btn-primary')}
                    >
                        {version.is_public ? 'Arxivdən çıxar' : 'Arxivdə göstər'}
                    </button>
                </form>
            </section>

            {/* ------------------------------------------------------- sənədlər */}
            <section className="adm-card space-y-4">
                <h2 className="adm-h2">Sənədlər</h2>

                <p className="adm-hint">
                    <strong>PDF-i brauzer yaradır.</strong> «Çap səhifəsi» düyməsi sənədi
                    açır, orada bir «PDF olaraq çap et» düyməsi var (Ctrl+P → «PDF olaraq
                    saxla»). Serverdə PDF mühərriki YOXDUR — 2026-09-23-də çıxarıldı.
                    {' '}<strong>Word-ü isə server qurur</strong>, dondurulmuş məzmundan,
                    sorğu anında; fayl saxlanılmır.
                    {' '}Yükləmək yalnız ƏVƏZLƏMƏK üçündür: yüklənmiş fayl varsa, sayt
                    generasiya edilənin yerinə onu verir.
                </p>

                {fit && (
                    <>
                        {/* Ölçmə nəticəsi. Rəqəm HESABLANIR, yazılmır — «bir
                            səhifəyə sığır» iddiasını yoxlamadan yazmaq, sahibin
                            onu yalnız çap edəndə öyrənməsi demək olardı. */}
                        <p className={fit.overflowed ? 'adm-error' : 'text-sm text-ink-muted'}>
                            {fit.overflowed
                                ? `Təxmin: kompakt rejim ${fit.pages} səhifə — ən kiçik ölçüdə `
                                  + 'də sığmır. Az element seç və ya «Tam» rejimi işlət; '
                                  + 'məzmun kəsilmir.'
                                : `Təxmin — ${MODE_LABEL[version.options.mode]} rejim: `
                                  + `${fit.pages} səhifə`
                                  + (fit.scale < 1 ? `, ölçü %${Math.round(fit.scale * 100)}` : '')}
                            {'. '}
                            <span className="text-ink-faint">
                                Həqiqi səhifə sayını brauzerin çap önizləməsi göstərir.
                            </span>
                        </p>

                        <div className="flex flex-wrap gap-2">
                            <a href={`/cv/${version.id}`} target="_blank" className="adm-btn adm-btn-sm adm-btn-primary">
                                Çap səhifəsi (PDF) ↗
                            </a>
                            <a href={`/cv/download/${version.id}/docx`} target="_blank" className="adm-btn adm-btn-sm adm-btn-primary">
                                Word ↓
                            </a>
                        </div>

                        {/* O biri rejim: versiyanı yenidən yaratmadan müqayisə
                            etmək üçün. `?mode=` yalnız DÜZÜLÜŞÜ dəyişir. */}
                        <p className="adm-hint">
                            O biri rejimdə görmək ({MODE_LABEL[otherMode]}):{' '}
                            <a href={`/cv/${version.id}?mode=${otherMode}`} target="_blank"
                               className="text-accent underline underline-offset-4">çap səhifəsi</a>
                            {' · '}
                            <a href={`/cv/download/${version.id}/docx?mode=${otherMode}`} target="_blank"
                               className="text-accent underline underline-offset-4">Word</a>
                            {' — '}məzmun eynidir, yalnız ölçü fərqlidir.
                        </p>
                    </>
                )}

                {version.kind === 'file' && (
                    <div className="flex flex-wrap gap-2">
                        {version.pdf_path && (
                            <a href={`/cv/download/${version.id}/pdf`} target="_blank" className="adm-btn adm-btn-sm">
                                PDF ↓
                            </a>
                        )}
                        {version.docx_path && (
                            <a href={`/cv/download/${version.id}/docx`} target="_blank" className="adm-btn adm-btn-sm">
                                Word ↓
                            </a>
                        )}
                    </div>
                )}

                <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                        <h3 className="adm-label">Yüklənmiş PDF</h3>
                        {version.pdf_path ? (
                            <div className="flex flex-wrap items-center gap-3">
                                <a
                                    href={encodeURI(`/${version.pdf_path}`)}
                                    target="_blank"
                                    className="text-sm text-accent underline underline-offset-4"
                                >
                                    {version.pdf_path.split('/').pop()} ↗
                                </a>
                                <form action={removeCvPdfAction}>
                                    <input type="hidden" name="id" value={version.id} />
                                    <button type="submit" className="adm-btn adm-btn-sm">Sil</button>
                                </form>
                            </div>
                        ) : (
                            <form action={attachCvPdfAction} className="flex flex-wrap items-end gap-2">
                                <input type="hidden" name="id" value={version.id} />
                                <input
                                    type="file" name="pdf" accept="application/pdf"
                                    className="adm-input max-w-[16rem]"
                                />
                                <button type="submit" className="adm-btn adm-btn-sm">Yüklə</button>
                            </form>
                        )}
                    </div>

                    <div className="space-y-2">
                        <h3 className="adm-label">Yüklənmiş Word</h3>
                        {version.docx_path ? (
                            <div className="flex flex-wrap items-center gap-3">
                                <a
                                    href={encodeURI(`/${version.docx_path}`)}
                                    target="_blank"
                                    className="text-sm text-accent underline underline-offset-4"
                                >
                                    {version.docx_path.split('/').pop()} ↗
                                </a>
                                <form action={removeCvDocxAction}>
                                    <input type="hidden" name="id" value={version.id} />
                                    <button type="submit" className="adm-btn adm-btn-sm">Sil</button>
                                </form>
                            </div>
                        ) : (
                            <form action={attachCvDocxAction} className="flex flex-wrap items-end gap-2">
                                <input type="hidden" name="id" value={version.id} />
                                <input
                                    type="file" name="docx"
                                    accept="application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                                    className="adm-input max-w-[16rem]"
                                />
                                <button type="submit" className="adm-btn adm-btn-sm">Yüklə</button>
                            </form>
                        )}
                    </div>
                </div>
            </section>

            {/* --------------------------------------------------------- silmə */}
            <section className="adm-card">
                <DeleteButton
                    action={deleteCvVersionAction}
                    name="id"
                    value={String(version.id)}
                    label="Versiyanı sil"
                    confirmText={
                        `"${version.label}" versiyası silinsin?\n\n`
                        + 'Dondurulmuş məzmun və yüklənmiş PDF də gedir. Geri qaytarmaq yolu yoxdur.'
                    }
                />
            </section>

            {/* ---------------------------------------------------- önizləmə */}
            {/* Hazır fayl üçün önizləmə YOXDUR: onun məzmunu bazada deyil,
                faylın içindədir — boş sənəd göstərmək yanıltardı. */}
            {version.kind === 'generated' && (
                <section>
                    <h2 className="adm-h2 mb-3">Önizləmə</h2>
                    <div className="overflow-x-auto rounded border border-rule bg-white">
                        <CvDocument snapshot={version.snapshot} />
                    </div>
                </section>
            )}
        </div>
    );
}
