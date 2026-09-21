'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';

import { ACADEMIC_CATEGORIES } from '@/lib/academic-categories';
import type { CategoryRow, ItemDetail, TagRow } from '@/lib/admin-data';

import type { FormState } from '@/app/admin/(panel)/items/actions';

// Bu forma MÜŞTƏRİ komponentidir və bu, saytın qalan hissəsindəki qaydanın
// bilərəkdən pozulmasıdır. Səbəb: iyirmi sahəli formada səhv olanda yazılanlar
// itməməlidir. Server forması səhvi yalnız URL parametri ilə qaytara bilər,
// bu isə hər səhv JSON-dan sonra bütün formanın yenidən doldurulması deməkdir.
//
// Qiyməti ziyarətçiyə ÇIXMIR: bu paket yalnız `/admin/*` route-larında
// yüklənir, saytın səhifələri isə serverdə render olunmağa davam edir.
export default function ItemForm({
    item,
    tags,
    categories,
    action,
}: {
    /** `null` — yeni element. */
    item: ItemDetail | null;
    tags: TagRow[];
    categories: CategoryRow[];
    action: (prev: FormState, formData: FormData) => Promise<FormState>;
}) {
    const [state, formAction, pending] = useActionState(action, { error: null });

    const [type, setType] = useState(item?.type ?? 'project');
    const [tagFilter, setTagFilter] = useState('');
    const [selectedTags, setSelectedTags] = useState<string[]>(item?.tagIds ?? []);

    // 182 teq arasından əl ilə axtarmaq mümkün deyil, ona görə süzgəc var.
    // Süzgəc YALNIZ GÖRÜNÜŞƏ təsir edir: seçilmiş teqlər ayrıca state-dədir,
    // yəni süzgəci dəyişmək gizlənən teqin seçimini itirmir. Gizlənən
    // checkbox forma ilə göndərilməzdi — buna görə aşağıda gizli `input`-lar
    // var, checkbox-lar isə yalnız idarəetmə üçündür.
    const filter = tagFilter.trim().toLowerCase();
    const visibleTags = filter
        ? tags.filter((t) => t.id.includes(filter) || t.name.toLowerCase().includes(filter))
        : tags;

    const byCategory = categories
        .map((c) => ({ category: c, tags: visibleTags.filter((t) => t.category_id === c.id) }))
        .filter((g) => g.tags.length > 0);

    function toggleTag(id: string) {
        setSelectedTags((prev) =>
            prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id],
        );
    }

    return (
        <form action={formAction} className="space-y-6">
            {item && <input type="hidden" name="current_id" value={item.id} />}

            {state.error && (
                <p className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                    {state.error}
                </p>
            )}

            <div className="adm-card space-y-4">
                <div className="grid gap-4 md:grid-cols-3">
                    <div>
                        <label className="adm-label" htmlFor="id">id (URL)</label>
                        <input
                            id="id" name="id" className="adm-input" required
                            defaultValue={item?.id ?? ''}
                            pattern="[a-z0-9][a-z0-9_\-]*"
                        />
                        <span className="adm-hint">
                            Kiçik hərf, rəqəm, <code>-</code>. Dəyişdirmək linki dəyişir.
                        </span>
                    </div>

                    <div>
                        <label className="adm-label" htmlFor="type">Növ</label>
                        <select
                            id="type" name="type" className="adm-select"
                            value={type}
                            onChange={(e) => setType(e.target.value as typeof type)}
                        >
                            <option value="project">Layihə</option>
                            <option value="experience">Təcrübə</option>
                            <option value="academic">Akademik</option>
                        </select>
                    </div>

                    <div>
                        <label className="adm-label" htmlFor="subtype">Alt-kateqoriya</label>
                        {type === 'academic' ? (
                            <>
                                <select
                                    id="subtype" name="subtype" className="adm-select"
                                    defaultValue={item?.subtype ?? 'university'}
                                >
                                    {ACADEMIC_CATEGORIES.map((c) => (
                                        <option key={c.id} value={c.id}>{c.title}</option>
                                    ))}
                                </select>
                                <span className="adm-hint">
                                    Siyahıdan kənar dəyər elementi saytda GÖRÜNMƏZ edir — akademik
                                    səhifə yalnız bu beş kateqoriyanı tanıyır.
                                </span>
                            </>
                        ) : (
                            <input
                                id="subtype" name="subtype" className="adm-input"
                                defaultValue={item?.subtype ?? ''}
                                placeholder="boş buraxıla bilər"
                            />
                        )}
                    </div>
                </div>

                <div>
                    <label className="adm-label" htmlFor="title">Başlıq</label>
                    <input
                        id="title" name="title" className="adm-input" required
                        defaultValue={item?.title ?? ''}
                    />
                </div>

                <div>
                    <label className="adm-label" htmlFor="summary">Qısa mətn (kart üçün)</label>
                    <textarea
                        id="summary" name="summary" className="adm-textarea" rows={2}
                        defaultValue={item?.summary ?? ''}
                        placeholder="Bir cümlə — siyahılarda və kartlarda görünən mətn"
                    />
                    {/* Boş buraxmaq QƏSDƏN mümkündür: sayt o halda təsvirin
                        ilk cümləsini kəsir. Amma kəsilmiş cümlə heç vaxt əl ilə
                        yazılmış bir sətir qədər yaxşı olmur — 1400 simvolluq
                        təsvirdə birinci cümlə "Key Technical Contributions:"
                        ola bilər. */}
                    <span className="adm-hint">
                        Boş qalsa təsvirin ilk cümləsi işlənir.
                    </span>
                </div>

                <div>
                    <label className="adm-label" htmlFor="description">Təsvir</label>
                    <textarea
                        id="description" name="description" className="adm-textarea" rows={4}
                        defaultValue={item?.description ?? ''}
                    />
                    <span className="adm-hint">
                        Markdown işləyir: <code>* madde</code>, <code>**qalın**</code>,{' '}
                        <code>`kod`</code>. Sayt bunları həqiqi siyahı və qalın mətnə çevirir.
                    </span>
                </div>

                <div className="grid gap-4 md:grid-cols-5">
                    <div>
                        <label className="adm-label" htmlFor="date_year">İl</label>
                        <input id="date_year" name="date_year" className="adm-input"
                               inputMode="numeric" defaultValue={item?.date_year ?? ''} />
                    </div>
                    <div>
                        <label className="adm-label" htmlFor="date_month">Ay</label>
                        <input id="date_month" name="date_month" className="adm-input"
                               inputMode="numeric" defaultValue={item?.date_month ?? ''} />
                    </div>
                    <div>
                        <label className="adm-label" htmlFor="date_day">Gün</label>
                        <input id="date_day" name="date_day" className="adm-input"
                               inputMode="numeric" defaultValue={item?.date_day ?? ''} />
                    </div>
                    <div>
                        <label className="adm-label" htmlFor="sort_index">Sıra</label>
                        <input id="sort_index" name="sort_index" className="adm-input"
                               inputMode="numeric" defaultValue={item?.sort_index ?? 0} />
                    </div>
                    <div className="flex flex-col justify-end gap-1 pb-2">
                        <label className="flex cursor-pointer items-center gap-2 text-sm">
                            <input type="checkbox" name="published"
                                   defaultChecked={item ? item.published : true} />
                            Dərc olunub
                        </label>
                        {/* Ana səhifədəki "Seçilmiş işlər" bölməsi bu
                            bayrağa baxır. Kodda siyahı YOXDUR — hansının
                            seçiləcəyi məzmun qərarıdır. */}
                        <label className="flex cursor-pointer items-center gap-2 text-sm">
                            <input type="checkbox" name="featured"
                                   defaultChecked={item ? item.featured : false} />
                            Ana səhifədə
                        </label>
                    </div>
                </div>

                {/* Tarix üç ayrı sütundur, `date` deyil: mənbə datasında gün,
                    bəzən də ay yoxdur. Boş buraxmaq "bilinmir" deməkdir. */}
                <p className="text-xs text-text-secondary">
                    Bilinməyən hissəni boş burax — ayın birini uydurma.
                </p>
            </div>

            <div className="adm-card space-y-3">
                <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold">Teqlər</h2>
                    <span className="text-xs text-text-secondary">{selectedTags.length} seçilib</span>
                </div>

                <input
                    className="adm-input" placeholder="teq axtar…"
                    value={tagFilter} onChange={(e) => setTagFilter(e.target.value)}
                />

                {/* Seçilmiş teqlər forma ilə BURADAN gedir, checkbox-lardan yox:
                    süzgəc gizlətdiyi checkbox göndərilməzdi. */}
                {selectedTags.map((id) => (
                    <input key={id} type="hidden" name="tags" value={id} />
                ))}

                <div className="max-h-80 space-y-4 overflow-y-auto pr-2">
                    {byCategory.map(({ category, tags: groupTags }) => (
                        <div key={category.id}>
                            <div className="mb-1.5 text-xs uppercase tracking-wide text-text-secondary">
                                {category.name}
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                                {groupTags.map((tag) => {
                                    const checked = selectedTags.includes(tag.id);
                                    return (
                                        <label
                                            key={tag.id}
                                            className={
                                                'cursor-pointer select-none rounded border px-2 py-1 text-xs transition-colors ' +
                                                (checked
                                                    ? 'border-accent bg-accent/15 text-text-primary'
                                                    : 'border-border text-text-secondary hover:text-text-primary')
                                            }
                                        >
                                            <input
                                                type="checkbox" className="sr-only"
                                                checked={checked}
                                                onChange={() => toggleTag(tag.id)}
                                            />
                                            {tag.name}
                                        </label>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                    {byCategory.length === 0 && (
                        <p className="text-sm text-text-secondary">Uyğun teq yoxdur.</p>
                    )}
                </div>
            </div>

            <div className="adm-card space-y-4">
                <h2 className="text-sm font-semibold">Tərcümələr</h2>
                {(['en', 'az'] as const).map((lang) => (
                    <div key={lang} className="grid gap-3 md:grid-cols-2">
                        <div>
                            <label className="adm-label" htmlFor={`t_${lang}_title`}>
                                Başlıq ({lang.toUpperCase()})
                            </label>
                            <input
                                id={`t_${lang}_title`} name={`t_${lang}_title`} className="adm-input"
                                defaultValue={item?.translations[lang].title ?? ''}
                            />
                        </div>
                        <div>
                            <label className="adm-label" htmlFor={`t_${lang}_description`}>
                                Təsvir ({lang.toUpperCase()})
                            </label>
                            <input
                                id={`t_${lang}_description`} name={`t_${lang}_description`}
                                className="adm-input"
                                defaultValue={item?.translations[lang].description ?? ''}
                            />
                        </div>
                    </div>
                ))}
                <p className="text-xs text-text-secondary">
                    Hər ikisi boşdursa sətir saxlanılmır — boş tərcümə &quot;tərcümə var&quot;
                    kimi sayılmamalıdır.
                </p>
            </div>

            <div className="adm-card space-y-3">
                <h2 className="text-sm font-semibold">details (JSON)</h2>
                <p className="text-xs leading-relaxed text-text-secondary">
                    Elementin sabit olmayan sahələri: oyunda <code>gameplay_features</code>,
                    kriptoqrafiyada <code>cryptographic_blueprint</code>. Açarlar səhifədə
                    olduğu kimi göstərilir, ona görə ad seçimi məzmunun bir hissəsidir.
                </p>
                <textarea
                    name="details" className="adm-textarea" rows={14}
                    defaultValue={JSON.stringify(item?.details ?? {}, null, 2)}
                />
            </div>

            <div className="adm-card space-y-3">
                <h2 className="text-sm font-semibold">Köhnə qovluq</h2>
                <input
                    name="legacy_folder" className="adm-input"
                    defaultValue={item?.legacy_folder ?? ''}
                    placeholder="fixed_data/academic/…"
                />
                <span className="adm-hint">
                    İdxalın haradan gəldiyini göstərən yeganə bağdır və media önizləməsi
                    bunu oxuyur. Səbəbsiz dəyişmə.
                </span>
            </div>

            <div className="flex items-center gap-3">
                <button type="submit" className="adm-btn adm-btn-primary" disabled={pending}>
                    {pending ? 'Yazılır…' : 'Yadda saxla'}
                </button>
                <Link href="/admin/items" className="adm-btn">Ləğv et</Link>
            </div>
        </form>
    );
}
