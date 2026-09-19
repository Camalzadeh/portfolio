import Link from 'next/link';

import DeleteButton from '@/components/admin/DeleteButton';
import Pagination from '@/components/admin/Pagination';
import { countMissingAzKeys, listUiTranslations, readPage } from '@/lib/admin-data';
import { requireSession } from '@/lib/auth';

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
    const [keyPage, missingCount] = await Promise.all([
        listUiTranslations({ q: params.q, missing: params.missing, page }),
        countMissingAzKeys(),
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
                <h1 className="text-xl">İnterfeys mətnləri</h1>
                <span className="text-sm text-text-secondary">
                    {missingCount} açarın AZ qarşılığı yoxdur
                </span>
            </div>

            {params.error && (
                <p className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                    {params.error}
                </p>
            )}

            <p className="rounded-md border border-border bg-surface px-3 py-2 text-sm leading-relaxed text-text-secondary">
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
                    <Link href="/admin/translations" className="text-sm text-text-secondary hover:text-text-primary">
                        təmizlə
                    </Link>
                )}
            </form>

            <table className="adm-table">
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
                                    <code className="w-56 shrink-0 truncate text-xs text-text-secondary">
                                        {row.key}
                                    </code>
                                    <input name="en" defaultValue={row.en ?? ''}
                                           className="adm-input h-8 flex-1 py-1 text-xs" />
                                    <input name="az" defaultValue={row.az ?? ''}
                                           placeholder="tərcümə yoxdur"
                                           className={
                                               'adm-input h-8 flex-1 py-1 text-xs ' +
                                               (row.az ? '' : 'border-amber-500/40')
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
            </table>

            {rows.length === 0 && <p className="text-sm text-text-secondary">Uyğun açar yoxdur.</p>}

            <Pagination
                basePath="/admin/translations"
                params={{ q: params.q, missing: params.missing }}
                page={keyPage.page}
                pages={keyPage.pages}
                total={keyPage.total}
                label="açar"
            />

            <form action={saveUiTranslationAction} className="flex flex-wrap items-end gap-2 rounded-md border border-border p-3">
                <span className="text-xs text-text-secondary">Yeni açar:</span>
                <input name="key" placeholder="nav.projects" required className="adm-input h-8 w-56 py-1 text-xs" />
                <input name="en" placeholder="English" className="adm-input h-8 w-64 py-1 text-xs" />
                <input name="az" placeholder="Azərbaycanca" className="adm-input h-8 w-64 py-1 text-xs" />
                <button type="submit" className="adm-btn adm-btn-primary px-2 py-1 text-xs">əlavə et</button>
            </form>
        </div>
    );
}
