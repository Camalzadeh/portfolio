import Link from 'next/link';

import DeleteButton from '@/components/admin/DeleteButton';
import Pagination from '@/components/admin/Pagination';
import {
    countMissingAzKeys,
    listUiTranslations,
    listUnoverriddenCopyKeys,
    readPage,
} from '@/lib/admin-data';
import { requireSession } from '@/lib/auth';
import { SITE_COPY, SITE_COPY_KEYS } from '@/lib/site-copy';

import { deleteUiTranslationAction, saveUiTranslationAction } from './actions';

export default async function TranslationsPage({
    searchParams,
}: {
    searchParams: Promise<{ missing?: string; q?: string; page?: string; error?: string }>;
}) {
    await requireSession();

    const params = await searchParams;
    const page = readPage(params.page);

    // Say AYRICA sorğudur və süzgəcdən asılı deyil: başlıqdakı "neçə açarın AZ
    // qarşılığı yoxdur" rəqəmi süzgəc açıq olanda da ÜMUMİ mənzərəni
    // göstərməlidir, yoxsa süzgəci açan kimi rəqəm özü-özünə "düzəlmiş" kimi
    // görünərdi.
    const [keyPage, missingCount, unoverridden] = await Promise.all([
        listUiTranslations({ q: params.q, missing: params.missing, page }),
        countMissingAzKeys(),
        listUnoverriddenCopyKeys(SITE_COPY_KEYS),
    ]);
    const rows = keyPage.rows;

    const backQuery = new URLSearchParams();
    if (params.missing) backQuery.set('missing', params.missing);
    if (params.q) backQuery.set('q', params.q);
    if (page > 1) backQuery.set('page', String(page));
    const back = '/admin/translations' + (backQuery.toString() ? `?${backQuery}` : '');

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h1 className="adm-h1">İnterfeys mətnləri</h1>
                <span className="text-sm text-ink-muted">
                    {missingCount} açarın AZ qarşılığı yoxdur
                </span>
            </div>

            {params.error && (
                <p className="adm-error">
                    {params.error}
                </p>
            )}

            <p className="adm-help">
                Bunlar menyu, düymə və başlıq mətnləridir — komponentlərdəki <code>t(&apos;açar&apos;)</code>
                çağırışları buradan oxuyur. <strong>Elementlərin</strong> öz başlıq və təsvirləri isə
                elementin öz formasındadır;{' '}
                <Link href="/admin/items" className="text-accent">Elementlər</Link> bölməsində AZ sütunu
                hansının çatışmadığını göstərir.
            </p>

            <form className="flex flex-wrap items-end gap-3">
                <div>
                    <label className="adm-label" htmlFor="q">Açar və ya mətn</label>
                    <input id="q" name="q" defaultValue={params.q ?? ''} className="adm-input w-64" />
                </div>
                <label className="flex items-center gap-2 pb-2 text-sm">
                    <input type="checkbox" name="missing" value="1" defaultChecked={params.missing === '1'} />
                    yalnız AZ-ı olmayanlar
                </label>
                <button type="submit" className="adm-btn">Süz</button>
                {(params.q || params.missing) && (
                    <Link href="/admin/translations" className="text-sm text-ink-muted hover:text-ink">
                        təmizlə
                    </Link>
                )}
            </form>

            <div className="adm-table-wrap"><table className="adm-table">
                <thead>
                    <tr>
                        <th className="w-56">Açar</th>
                        <th>EN</th>
                        <th>AZ</th>
                        <th className="w-20"></th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row) => (
                        <tr key={row.key}>
                            <td colSpan={3}>
                                <form action={saveUiTranslationAction} className="flex flex-wrap items-center gap-2">
                                    <input type="hidden" name="key" value={row.key} />
                                    <input type="hidden" name="back" value={back} />
                                    <code className="w-56 shrink-0 truncate text-xs text-ink-muted">
                                        {row.key}
                                    </code>
                                    <input name="en" defaultValue={row.en ?? ''}
                                           className="adm-input h-8 flex-1 py-1 text-xs" />
                                    <input name="az" defaultValue={row.az ?? ''}
                                           placeholder="tərcümə yoxdur"
                                           className={
                                               'adm-input h-8 flex-1 py-1 text-xs ' +
                                               (row.az ? '' : 'border-warn')
                                           } />
                                    <button type="submit" className="adm-btn px-2 py-1 text-xs">yaz</button>
                                </form>
                            </td>
                            <td>
                                <DeleteButton
                                    action={deleteUiTranslationAction}
                                    name="key"
                                    value={row.key}
                                    label="sil"
                                    confirmText={
                                        `"${row.key}" açarı silinsin?\n\n` +
                                        'Açar saytda hələ işlənirsə, mətnin yerində açarın ADI görünəcək.'
                                    }
                                />
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table></div>

            {rows.length === 0 && <p className="text-sm text-ink-muted">Uyğun açar yoxdur.</p>}

            <Pagination
                basePath="/admin/translations"
                params={{ q: params.q, missing: params.missing }}
                page={keyPage.page}
                pages={keyPage.pages}
                total={keyPage.total}
                label="açar"
            />

            {/* --------------------------------------------------------------
                KODDA OLAN, BAZADA OLMAYAN ACARLAR

                Mərhələ 6-dan sonra mətn üç pilləlidir:

                    baza sətri  ->  `site-copy.ts` defoltu  ->  açarın özü

                Yəni aşağıdakı açarlar saytda DÜZGÜN görünür, sadəcə bazada
                sətirləri yoxdur. Onları burada göstərmək lazımdır, çünki əks
                halda "bu yazını haradan dəyişim?" sualının cavabı heç yerdə
                olmazdı — açar nə siyahıda, nə süzgəcdə çıxardı.

                Üstünə basıb yazmaq bazada sətir yaradır və defoltu üstələyir.
            -------------------------------------------------------------- */}
            {unoverridden.length > 0 && (
                <section>
                    <h2 className="adm-h2 mb-2">
                        Kodda olan defoltlar{' '}
                        <span className="text-ink-faint">({unoverridden.length})</span>
                    </h2>

                    <p className="adm-help mb-3">
                        Bu açarların bazada sətri yoxdur, ona görə sayt{' '}
                        <code className="adm-code">src/lib/site-copy.ts</code>-dəki defolt mətni
                        göstərir. <strong>Heç nə sınıq deyil</strong> — dəyişmək istəsən yaz,
                        yazdığın baza sətri defoltu üstələyəcək.
                    </p>

                        <div className="adm-table-wrap"><table className="adm-table">
                            <tbody>
                                {unoverridden.map((key) => (
                                    <tr key={key}>
                                        <td colSpan={2}>
                                            <form
                                                action={saveUiTranslationAction}
                                                className="flex flex-wrap items-center gap-2"
                                            >
                                                <input type="hidden" name="key" value={key} />
                                                <input type="hidden" name="back" value={back} />
                                                <code className="w-56 shrink-0 truncate font-mono text-xs text-ink-faint">
                                                    {key}
                                                </code>
                                                <input
                                                    name="en"
                                                    defaultValue={SITE_COPY[key]?.en ?? ''}
                                                    className="adm-input h-8 flex-1 py-1 text-xs"
                                                />
                                                <input
                                                    name="az"
                                                    defaultValue={SITE_COPY[key]?.az ?? ''}
                                                    className="adm-input h-8 flex-1 py-1 text-xs"
                                                />
                                                <button type="submit" className="adm-btn adm-btn-sm">
                                                    üstələ
                                                </button>
                                            </form>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table></div>
                </section>
            )}

            <form action={saveUiTranslationAction} className="flex flex-wrap items-end gap-2 rounded border border-rule p-3">
                <span className="text-xs text-ink-muted">Yeni açar:</span>
                <input name="key" placeholder="nav.projects" required className="adm-input h-8 w-56 py-1 text-xs" />
                <input name="en" placeholder="English" className="adm-input h-8 w-64 py-1 text-xs" />
                <input name="az" placeholder="Azərbaycanca" className="adm-input h-8 w-64 py-1 text-xs" />
                <button type="submit" className="adm-btn adm-btn-primary px-2 py-1 text-xs">əlavə et</button>
            </form>
        </div>
    );
}
