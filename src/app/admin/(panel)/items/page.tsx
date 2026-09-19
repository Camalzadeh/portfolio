import Link from 'next/link';

import { listItems } from '@/lib/admin-data';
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

export default async function ItemsPage({
    searchParams,
}: {
    searchParams: Promise<{ type?: string; q?: string; deleted?: string }>;
}) {
    await requireSession();

    const params = await searchParams;
    const items = await listItems({ type: params.type, q: params.q });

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
                yenilənəndə və ya link paylaşılanda eyni siyahı açılır. */}
            <form className="flex flex-wrap items-end gap-3">
                <div>
                    <label className="adm-label" htmlFor="type">Növ</label>
                    <select id="type" name="type" defaultValue={params.type ?? ''} className="adm-select w-44">
                        <option value="">hamısı</option>
                        <option value="project">Layihə</option>
                        <option value="experience">Təcrübə</option>
                        <option value="academic">Akademik</option>
                    </select>
                </div>
                <div>
                    <label className="adm-label" htmlFor="q">Axtarış</label>
                    <input id="q" name="q" defaultValue={params.q ?? ''} className="adm-input w-64"
                           placeholder="başlıq və ya id" />
                </div>
                <button type="submit" className="adm-btn">Süz</button>
                {(params.type || params.q) && (
                    <Link href="/admin/items" className="text-sm text-text-secondary hover:text-text-primary">
                        təmizlə
                    </Link>
                )}
            </form>

            <p className="text-sm text-text-secondary">{items.length} element</p>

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
                    {items.map((item) => (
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

            {items.length === 0 && (
                <p className="text-sm text-text-secondary">Uyğun element tapılmadı.</p>
            )}
        </div>
    );
}
