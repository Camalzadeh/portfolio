import Link from 'next/link';

import DeleteButton from '@/components/admin/DeleteButton';
import Pagination from '@/components/admin/Pagination';
import { listCategories, listTags, readPage } from '@/lib/admin-data';
import { requireSession } from '@/lib/auth';

import {
    deleteCategoryAction,
    deleteTagAction,
    moveTagsAction,
    saveCategoryAction,
    saveTagAction,
} from './actions';

export default async function TagsPage({
    searchParams,
}: {
    searchParams: Promise<{
        category?: string; q?: string; unused?: string; page?: string; error?: string;
    }>;
}) {
    await requireSession();

    const params = await searchParams;
    const page = readPage(params.page);

    // Süzgəc SQL-dədir. Əvvəl 182 teqin hamısı gətirilib burada `filter()` ilə
    // kəsilirdi — sayğac da o vaxt yalan danışırdı, çünki başlıqda ümumi say
    // yazılırdı, cədvəldə isə süzülmüş sətirlər.
    const [tagPage, categories] = await Promise.all([
        listTags({ category: params.category, q: params.q, unused: params.unused, page }),
        listCategories(),
    ]);
    const tags = tagPage.rows;

    // Süzgəc vəziyyəti URL-dədir, ona görə əməliyyatdan sonra eyni görünüşə
    // qayıtmaq üçün onu formalara ötürürük — köçürmədən sonra siyahının
    // başına atılmaq 45 teqi bir-bir köçürəndə əsəb yaradır.
    const backQuery = new URLSearchParams();
    if (params.category) backQuery.set('category', params.category);
    if (params.q) backQuery.set('q', params.q);
    if (params.unused) backQuery.set('unused', params.unused);
    if (page > 1) backQuery.set('page', String(page));
    const back = '/admin/tags' + (backQuery.toString() ? `?${backQuery}` : '');

    return (
        <div className="space-y-8">
            <h1 className="text-xl">Teqlər</h1>

            {params.error && (
                <p className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                    {params.error}
                </p>
            )}

            <section className="space-y-3">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-text-secondary">
                    Kateqoriyalar
                </h2>

                <table className="adm-table">
                    <thead>
                        <tr>
                            <th className="w-40">id</th>
                            <th>Ad</th>
                            <th className="w-32">İkon</th>
                            <th className="w-28">Rəng</th>
                            <th className="w-20">Sıra</th>
                            <th className="w-20">Teq</th>
                            <th className="w-32"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {categories.map((c) => (
                            <tr key={c.id}>
                                {/* Hər sətir öz formasıdır. Cədvəlin hamısını bir
                                    formaya salmaq bir kateqoriyanı dəyişəndə
                                    hamısını yazmaq demək olardı. */}
                                <td colSpan={6}>
                                    <form action={saveCategoryAction} className="flex flex-wrap items-center gap-2">
                                        <input type="hidden" name="current_id" value={c.id} />
                                        <input name="id" defaultValue={c.id} className="adm-input h-8 w-36 py-1 text-xs" />
                                        <input name="name" defaultValue={c.name} className="adm-input h-8 w-48 py-1 text-xs" />
                                        <input name="icon" defaultValue={c.icon ?? ''} placeholder="lucide ikon"
                                               className="adm-input h-8 w-32 py-1 text-xs" />
                                        <input name="color" defaultValue={c.color ?? ''} placeholder="#14b8a6"
                                               className="adm-input h-8 w-28 py-1 text-xs" />
                                        <input name="sort_index" defaultValue={c.sort_index}
                                               className="adm-input h-8 w-16 py-1 text-xs" />
                                        <span className="text-xs text-text-secondary">{c.tag_count} teq</span>
                                        <button type="submit" className="adm-btn px-2 py-1 text-xs">yaz</button>
                                    </form>
                                </td>
                                <td>
                                    <DeleteButton
                                        action={deleteCategoryAction}
                                        name="id"
                                        value={c.id}
                                        label="sil"
                                        confirmText={`"${c.name}" kateqoriyası silinsin?`}
                                    />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                <form action={saveCategoryAction} className="flex flex-wrap items-end gap-2 rounded-md border border-border p-3">
                    <span className="text-xs text-text-secondary">Yeni:</span>
                    <input name="id" placeholder="id" required className="adm-input h-8 w-36 py-1 text-xs" />
                    <input name="name" placeholder="ad" required className="adm-input h-8 w-48 py-1 text-xs" />
                    <input name="icon" placeholder="lucide ikon" className="adm-input h-8 w-32 py-1 text-xs" />
                    <input name="color" placeholder="#14b8a6" className="adm-input h-8 w-28 py-1 text-xs" />
                    <input name="sort_index" placeholder="0" className="adm-input h-8 w-16 py-1 text-xs" />
                    <button type="submit" className="adm-btn adm-btn-primary px-2 py-1 text-xs">əlavə et</button>
                </form>
            </section>

            <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-sm font-semibold uppercase tracking-wide text-text-secondary">
                        Teqlər
                    </h2>
                </div>

                <form className="flex flex-wrap items-end gap-3">
                    <div>
                        <label className="adm-label" htmlFor="category">Kateqoriya</label>
                        <select id="category" name="category" defaultValue={params.category ?? ''}
                                className="adm-select w-52">
                            <option value="">hamısı</option>
                            {categories.map((c) => (
                                <option key={c.id} value={c.id}>{c.name} ({c.tag_count})</option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="adm-label" htmlFor="q">Axtarış</label>
                        <input id="q" name="q" defaultValue={params.q ?? ''} className="adm-input w-56" />
                    </div>
                    <label className="flex items-center gap-2 pb-2 text-sm">
                        <input type="checkbox" name="unused" value="1"
                               defaultChecked={params.unused === '1'} />
                        yalnız işlənməyənlər
                    </label>
                    <button type="submit" className="adm-btn">Süz</button>
                    {(params.category || params.q || params.unused) && (
                        <Link href="/admin/tags" className="text-sm text-text-secondary hover:text-text-primary">
                            təmizlə
                        </Link>
                    )}
                </form>

                {/* Toplu köçürmə. Cədvəldəki checkbox-lar `form="bulk"` ilə bu
                    formaya bağlıdır — HTML forması iç-içə ola bilmir, amma
                    input formadan KƏNARDA olub ona aid edilə bilir. Bu olmasa
                    45 teqi bir-bir açıb redaktə etmək lazım gələrdi. */}
                <form
                    id="bulk"
                    action={moveTagsAction}
                    className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-surface p-3"
                >
                    <input type="hidden" name="back" value={back} />
                    <span className="text-sm text-text-secondary">Seçilmişləri köçür:</span>
                    <select name="category_id" className="adm-select w-52" required>
                        {categories.map((c) => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                    </select>
                    <button type="submit" className="adm-btn adm-btn-primary">köçür</button>
                </form>

                <table className="adm-table">
                    <thead>
                        <tr>
                            <th className="w-8"></th>
                            <th>Teq</th>
                            <th className="w-20">İstifadə</th>
                            <th className="w-20"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {tags.map((tag) => (
                            <tr key={tag.id}>
                                <td>
                                    <input type="checkbox" form="bulk" name="tags" value={tag.id} />
                                </td>
                                <td>
                                    <form action={saveTagAction} className="flex flex-wrap items-center gap-2">
                                        <input type="hidden" name="current_id" value={tag.id} />
                                        <input type="hidden" name="back" value={back} />
                                        <input name="id" defaultValue={tag.id}
                                               className="adm-input h-8 w-44 py-1 text-xs" />
                                        <input name="name" defaultValue={tag.name}
                                               className="adm-input h-8 w-48 py-1 text-xs" />
                                        <select name="category_id" defaultValue={tag.category_id}
                                                className="adm-select h-8 w-44 py-1 text-xs">
                                            {categories.map((c) => (
                                                <option key={c.id} value={c.id}>{c.name}</option>
                                            ))}
                                        </select>
                                        <input name="icon_path" defaultValue={tag.icon_path ?? ''}
                                               placeholder="tags/…" className="adm-input h-8 w-44 py-1 text-xs" />
                                        <button type="submit" className="adm-btn px-2 py-1 text-xs">yaz</button>
                                    </form>
                                </td>
                                <td className={tag.usage === 0 ? 'text-amber-400' : 'text-text-secondary'}>
                                    {tag.usage}
                                </td>
                                <td>
                                    <DeleteButton
                                        action={deleteTagAction}
                                        name="id"
                                        value={tag.id}
                                        label="sil"
                                        confirmText={
                                            `"${tag.name}" silinsin?\n\n` +
                                            `Bu teq ${tag.usage} elementdən də çıxarılacaq.`
                                        }
                                    />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                <Pagination
                    basePath="/admin/tags"
                    params={{ category: params.category, q: params.q, unused: params.unused }}
                    page={tagPage.page}
                    pages={tagPage.pages}
                    total={tagPage.total}
                    label="teq"
                />

                <form action={saveTagAction} className="flex flex-wrap items-end gap-2 rounded-md border border-border p-3">
                    <span className="text-xs text-text-secondary">Yeni teq:</span>
                    <input name="id" placeholder="id" required className="adm-input h-8 w-44 py-1 text-xs" />
                    <input name="name" placeholder="ad" required className="adm-input h-8 w-48 py-1 text-xs" />
                    <select name="category_id" className="adm-select h-8 w-44 py-1 text-xs">
                        {categories.map((c) => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                    </select>
                    <input name="icon_path" placeholder="tags/…" className="adm-input h-8 w-44 py-1 text-xs" />
                    <button type="submit" className="adm-btn adm-btn-primary px-2 py-1 text-xs">əlavə et</button>
                </form>
            </section>
        </div>
    );
}
