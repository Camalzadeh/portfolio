import Link from 'next/link';

import DeleteButton from '@/components/admin/DeleteButton';
import Pagination from '@/components/admin/Pagination';
import { getTag, listCategories, listTags, readPage } from '@/lib/admin-data';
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
        category?: string; q?: string; unused?: string; page?: string;
        error?: string; edit?: string;
    }>;
}) {
    await requireSession();

    const params = await searchParams;
    const page = readPage(params.page);

    // Süzgəc SQL-dədir. Əvvəl 182 teqin hamısı gətirilib burada `filter()` ilə
    // kəsilirdi — sayğac da o vaxt yalan danışırdı, çünki başlıqda ümumi say
    // yazılırdı, cədvəldə isə süzülmüş sətirlər.
    const [tagPage, categories, editing] = await Promise.all([
        listTags({ category: params.category, q: params.q, unused: params.unused, page }),
        listCategories(),
        params.edit ? getTag(params.edit) : Promise.resolve(null),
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
            <h1 className="adm-h1">Teqlər</h1>

            {params.error && (
                <p className="adm-error">
                    {params.error}
                </p>
            )}

            <section className="space-y-3">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">
                    Kateqoriyalar
                </h2>

                <div className="adm-table-wrap"><table className="adm-table">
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
                                        <span className="text-xs text-ink-muted">{c.tag_count} teq</span>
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
                </table></div>

                <form action={saveCategoryAction} className="flex flex-wrap items-end gap-2 rounded border border-rule p-3">
                    <span className="text-xs text-ink-muted">Yeni:</span>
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
                    <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">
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
                        <Link href="/admin/tags" className="text-sm text-ink-muted hover:text-ink">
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
                    className="flex flex-wrap items-center gap-2 rounded border border-rule bg-paper-raised p-3"
                >
                    <input type="hidden" name="back" value={back} />
                    <span className="text-sm text-ink-muted">Seçilmişləri köçür:</span>
                    <select name="category_id" className="adm-select w-52" required>
                        {categories.map((c) => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                    </select>
                    <button type="submit" className="adm-btn adm-btn-primary">köçür</button>
                </form>

                {/* ---------------------------------------------------------
                    TEQLƏR ÇİPDİR, CƏDVƏL SƏTRİ DEYİL — ÖLÇÜLMÜŞ ŞİKAYƏT
                    ---------------------------------------------------------

                    Əvvəl hər teq bir cədvəl sətri idi və həmin sətrin içində
                    DÖRD input + select + düymə vardı. Yəni ekranda 60 teq
                    görmək üçün 60 forma render olunurdu; sahibin sözü: «sade
                    tagler ucun div boyda entity qoymusan».

                    İndi teq bir çipdir: ad + istifadə sayı. Redaktə YALNIZ
                    seçilən teq üçün açılır (`?edit=<id>`) və yuxarıda bir
                    forma kimi görünür. Nəticə: bir ekranda bütün səhifə
                    görünür, forma isə bir dənədir.

                    Toplu köçürmə saxlanılıb — checkbox çipin içindədir və
                    `form="bulk"` ilə yuxarıdakı formaya bağlıdır. */}

                {editing && (
                    <form
                        action={saveTagAction}
                        className="adm-card flex flex-wrap items-end gap-2 border-accent/40"
                    >
                        <input type="hidden" name="current_id" value={editing.id} />
                        <input type="hidden" name="back" value={back} />

                        <div>
                            <label className="adm-label">id</label>
                            <input name="id" defaultValue={editing.id}
                                   className="adm-input h-8 w-44 py-1 font-mono text-xs" />
                        </div>
                        <div>
                            <label className="adm-label">Ad</label>
                            <input name="name" defaultValue={editing.name}
                                   className="adm-input h-8 w-48 py-1 text-xs" />
                        </div>
                        <div>
                            <label className="adm-label">Kateqoriya</label>
                            <select name="category_id" defaultValue={editing.category_id}
                                    className="adm-select h-8 w-44 py-1 text-xs">
                                {categories.map((c) => (
                                    <option key={c.id} value={c.id}>{c.name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="adm-label">İkon</label>
                            <input name="icon_path" defaultValue={editing.icon_path ?? ''}
                                   placeholder="tags/…" className="adm-input h-8 w-44 py-1 text-xs" />
                        </div>

                        <button type="submit" className="adm-btn adm-btn-primary px-3 py-1 text-xs">
                            yaz
                        </button>
                        <Link href={back} className="px-2 py-1 text-xs text-ink-muted hover:text-ink">
                            imtina
                        </Link>

                        <span className="ml-auto text-xs text-ink-muted">
                            {editing.usage} elementdə işlənir
                        </span>
                    </form>
                )}

                {tags.length === 0 ? (
                    <p className="adm-empty">Süzgəcə uyğun teq yoxdur.</p>
                ) : (
                    <div className="flex flex-wrap gap-1.5">
                        {tags.map((tag) => (
                            <div
                                key={tag.id}
                                className={
                                    // `<div>`, `<span>` deyil: içində `<form>`
                                    // var (silmə düyməsi) və forma phrasing
                                    // content-in içinə qoyula bilməz.
                                    'inline-flex items-center gap-1.5 rounded border px-2 py-1 text-xs '
                                    + (editing?.id === tag.id
                                        ? 'border-accent bg-accent/5'
                                        : 'border-rule bg-paper-raised')
                                }
                            >
                                <input
                                    type="checkbox" form="bulk" name="tags" value={tag.id}
                                    aria-label={`${tag.name} seç`}
                                />

                                {/* Adın özü redaktəni açır. Ayrıca "redaktə"
                                    düyməsi çipi iki dəfə genişləndirərdi. */}
                                <Link
                                    href={`${back}${back.includes('?') ? '&' : '?'}edit=${encodeURIComponent(tag.id)}`}
                                    className="font-medium text-ink hover:text-accent"
                                >
                                    {tag.name}
                                </Link>

                                <span className={tag.usage === 0 ? 'text-warn' : 'text-ink-faint'}>
                                    {tag.usage}
                                </span>

                                <DeleteButton
                                    action={deleteTagAction}
                                    name="id"
                                    value={tag.id}
                                    label="×"
                                    confirmText={
                                        `"${tag.name}" silinsin?

` +
                                        `Bu teq ${tag.usage} elementdən də çıxarılacaq.`
                                    }
                                    className="px-1 text-sm leading-none text-ink-faint hover:text-warn"
                                />
                            </div>
                        ))}
                    </div>
                )}

                <Pagination
                    basePath="/admin/tags"
                    params={{ category: params.category, q: params.q, unused: params.unused }}
                    page={tagPage.page}
                    pages={tagPage.pages}
                    total={tagPage.total}
                    label="teq"
                />

                <form action={saveTagAction} className="flex flex-wrap items-end gap-2 rounded border border-rule p-3">
                    <span className="text-xs text-ink-muted">Yeni teq:</span>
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
