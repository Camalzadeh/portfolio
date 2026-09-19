import Link from 'next/link';

import Pagination from '@/components/admin/Pagination';
import { listAllTags, listItems, listSubtypes, readPage } from '@/lib/admin-data';
import { requireSession } from '@/lib/auth';

import { togglePublishedAction } from './actions';

const TYPE_LABELS: Record<string, string> = {
    project: 'Layihə',
    experience: 'Təcrübə',
    academic: 'Akademik',
};

function formatDate(year: number | null, month: number | null): string {
    if (!year) return '—';
    return month ? `${year}-${String(month).padStart(2, '0')}` : String(year);
}

interface Params {
    type?: string;
    subtype?: string;
    q?: string;
    state?: string;
    tag?: string;
    missingAz?: string;
    sort?: string;
    page?: string;
    deleted?: string;
}

export default async function ItemsPage({
    searchParams,
}: {
    searchParams: Promise<Params>;
}) {
    await requireSession();

    const params = await searchParams;
    const page = readPage(params.page);

    // Teq süzgəcinin açılan siyahısı SƏHİFƏLƏNMİR — `listAllTags()` çağırılır.
    // Səhifələnmiş variantla ilk 60 teq görünərdi və qalanlarına görə süzmək
    // mümkün olmazdı; üstəlik səbəbi ekranda heç nə ilə bildirilməzdi.
    const [items, subtypes, allTags] = await Promise.all([
        listItems({ ...params, page }),
        listSubtypes(),
        listAllTags(),
    ]);

    const subtypeOptions = params.type
        ? subtypes.filter((s) => s.type === params.type)
        : subtypes;

    const filtered = Boolean(
        params.type || params.subtype || params.q || params.state ||
        params.tag || params.missingAz || params.sort,
    );

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-xl">Elementlər</h1>
                <Link href="/admin/items/new" className="adm-btn adm-btn-primary">
                    Yeni element
                </Link>
            </div>

            {params.deleted && (
                <p className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-text-secondary">
                    <code>{params.deleted}</code> silindi.
                </p>
            )}

            {/* Süzgəc adi GET formasıdır — vəziyyət URL-dədir, yəni səhifə
                yenilənəndə və ya link paylaşılanda eyni siyahı açılır.
                `page` sahəsi QƏSDƏN YOXDUR: süzgəci dəyişəndə birinci səhifəyə
                qayıtmaq lazımdır, yoxsa iki nəticə qalanda "7-ci səhifə" boş
                görünər və adam nəticə yoxdur sanar. */}
            <form className="grid gap-3 rounded-md border border-border bg-surface p-4 md:grid-cols-4">
                <div className="md:col-span-2">
                    <label className="adm-label" htmlFor="q">Axtarış</label>
                    <input id="q" name="q" defaultValue={params.q ?? ''} className="adm-input"
                           placeholder="başlıq, id və ya təsvir" />
                </div>

                <div>
                    <label className="adm-label" htmlFor="type">Növ</label>
                    <select id="type" name="type" defaultValue={params.type ?? ''} className="adm-select">
                        <option value="">hamısı</option>
                        <option value="project">Layihə</option>
                        <option value="experience">Təcrübə</option>
                        <option value="academic">Akademik</option>
                    </select>
                </div>

                <div>
                    <label className="adm-label" htmlFor="subtype">Alt-kateqoriya</label>
                    <select id="subtype" name="subtype" defaultValue={params.subtype ?? ''} className="adm-select">
                        <option value="">hamısı</option>
                        {subtypeOptions.map((s) => (
                            <option key={`${s.type}/${s.subtype}`} value={s.subtype}>
                                {s.subtype} ({s.count})
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label className="adm-label" htmlFor="state">Vəziyyət</label>
                    <select id="state" name="state" defaultValue={params.state ?? ''} className="adm-select">
                        <option value="">hamısı</option>
                        <option value="published">dərc olunub</option>
                        <option value="draft">qaralama</option>
                    </select>
                </div>

                <div>
                    <label className="adm-label" htmlFor="tag">Teq</label>
                    <select id="tag" name="tag" defaultValue={params.tag ?? ''} className="adm-select">
                        <option value="">hamısı</option>
                        {allTags
                            .filter((t) => t.usage > 0)
                            .map((t) => (
                                <option key={t.id} value={t.id}>{t.name} ({t.usage})</option>
                            ))}
                    </select>
                </div>

                <div>
                    <label className="adm-label" htmlFor="sort">Sıralama</label>
                    <select id="sort" name="sort" defaultValue={params.sort ?? ''} className="adm-select">
                        <option value="">saytdakı sıra</option>
                        <option value="title">başlığa görə</option>
                        <option value="updated">son dəyişilən</option>
                    </select>
                </div>

                <div className="flex items-end gap-3">
                    <label className="flex items-center gap-2 pb-2 text-sm">
                        <input type="checkbox" name="missingAz" value="1"
                               defaultChecked={params.missingAz === '1'} />
                        AZ-ı yoxdur
                    </label>
                </div>

                <div className="flex items-end gap-3 md:col-span-4">
                    <button type="submit" className="adm-btn">Süz</button>
                    {filtered && (
                        <Link href="/admin/items" className="text-sm text-text-secondary hover:text-text-primary">
                            təmizlə
                        </Link>
                    )}
                </div>
            </form>

            <table className="adm-table">
                <thead>
                    <tr>
                        <th>Başlıq</th>
                        <th className="w-28">Növ</th>
                        <th className="w-24">Tarix</th>
                        <th className="w-16">Teq</th>
                        <th className="w-16">Media</th>
                        <th className="w-16">AZ</th>
                        <th className="w-28">Vəziyyət</th>
                    </tr>
                </thead>
                <tbody>
                    {items.rows.map((item) => (
                        <tr key={item.id}>
                            <td>
                                <Link href={`/admin/items/${item.id}`} className="font-medium hover:text-accent">
                                    {item.title}
                                </Link>
                                <div className="text-xs text-text-secondary">
                                    {item.id}
                                    {item.subtype && <> · {item.subtype}</>}
                                </div>
                            </td>
                            <td className="text-text-secondary">{TYPE_LABELS[item.type] ?? item.type}</td>
                            <td className="text-text-secondary">{formatDate(item.date_year, item.date_month)}</td>
                            <td className={item.tag_count === 0 ? 'text-amber-400' : 'text-text-secondary'}>
                                {item.tag_count}
                            </td>
                            <td className="text-text-secondary">{item.media_count}</td>
                            <td>
                                {item.has_az
                                    ? <span className="text-text-secondary">✓</span>
                                    : <span className="text-amber-400" title="azərbaycanca başlıq yoxdur">—</span>}
                            </td>
                            <td>
                                {/* Dərc vəziyyətini dəyişmək üçün formanı açmaq
                                    lazım deyil — bu, ən tez-tez edilən əməliyyatdır. */}
                                <form action={togglePublishedAction}>
                                    <input type="hidden" name="id" value={item.id} />
                                    <input type="hidden" name="published" value={item.published ? '0' : '1'} />
                                    <button
                                        type="submit"
                                        className={
                                            'rounded border px-2 py-0.5 text-xs transition-colors ' +
                                            (item.published
                                                ? 'border-border text-text-secondary hover:text-text-primary'
                                                : 'border-amber-500/40 text-amber-400')
                                        }
                                    >
                                        {item.published ? 'dərc olunub' : 'qaralama'}
                                    </button>
                                </form>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>

            {items.rows.length === 0 && (
                <p className="text-sm text-text-secondary">Uyğun element tapılmadı.</p>
            )}

            {/* `deleted` linklərə KÖÇÜRÜLMÜR: o, birdəfəlik bildirişdir,
                səhifə dəyişəndə "silindi" mesajı yenidən çıxmamalıdır. */}
            <Pagination
                basePath="/admin/items"
                params={{
                    q: params.q, type: params.type, subtype: params.subtype,
                    state: params.state, tag: params.tag,
                    missingAz: params.missingAz, sort: params.sort,
                }}
                page={items.page}
                pages={items.pages}
                total={items.total}
                label="element"
            />
        </div>
    );
}
