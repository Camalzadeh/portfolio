import Link from 'next/link';

import type { Translate } from '@/lib/lang';
import type { Lang } from '@/lib/site-copy';
import { cardText, detailString, formatDate, type CredentialArchive as Archive } from '@/lib/site-data';

// Akademik qeydlərin filtrlənən arxivi.
//
// FİLTRLƏR URL-DƏDİR, STATE-DƏ YOX — və bu, həm sadə, həm də daha faydalıdır:
//
//   * səhifə brauzerə HEÇ BİR JS göndərmir; filtr sadəcə linkdir;
//   * `?cat=courses&tag=algorithms` PAYLAŞILA BİLƏN ünvandır — CV-də və ya
//     müraciətdə "bu bölməyə bax" demək mümkündür;
//   * brauzerin "geri" düyməsi gözlənildiyi kimi işləyir.
//
// Köhnə `AcademicClient` bunu `useState` ilə edirdi, yəni filtr seçimi
// ünvanda görünmürdü və səhifə yenilənəndə itirdi.
//
// Süzgəcin ÖZÜ serverdə, yaddaşdakı siyahı üzərində aparılır — 27 element
// üçün ayrıca SQL sorğusu yazmaq, onsuz da keşlənmiş siyahını yenidən
// sorğulamaq deməkdir.

export interface Filters {
    cat?: string;
    year?: string;
    tag?: string;
}

/** Mövcud filtrlərin üstünə bir dəyişiklik qoyub ünvan qurur. */
function hrefWith(base: string, current: Filters, patch: Filters): string {
    const next = { ...current, ...patch };
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(next)) {
        if (value) params.set(key, value);
    }
    const qs = params.toString();
    return qs ? `${base}?${qs}` : base;
}

export default function CredentialArchive({
    archive,
    filters,
    basePath,
    lang,
    t,
}: {
    archive: Archive;
    filters: Filters;
    /** Filtr linklərinin qurulduğu yol — `/academic`. */
    basePath: string;
    lang: Lang;
    t: Translate;
}) {
    const items = archive.items.filter((item) => {
        if (filters.cat && item.subtype !== filters.cat) return false;
        if (filters.year && String(item.date.year ?? '') !== filters.year) return false;
        if (filters.tag && !item.tags.some((tag) => tag.id === filters.tag)) return false;
        return true;
    });

    const hasFilters = Boolean(filters.cat || filters.year || filters.tag);

    return (
        <div className="grid gap-10 lg:grid-cols-[15rem_1fr] lg:gap-12">
            {/* ------------------------------------------------------ süzgəclər */}
            <aside className="space-y-8 lg:sticky lg:top-24 lg:self-start">
                <FilterGroup
                    label={t('arch.filter_type')}
                    options={archive.facets.categories.map((c) => ({
                        key: c.id, label: c.title, count: c.count,
                    }))}
                    active={filters.cat}
                    hrefFor={(value) => hrefWith(basePath, filters, { cat: value })}
                    allLabel={t('arch.all')}
                    allHref={hrefWith(basePath, filters, { cat: undefined })}
                />

                <FilterGroup
                    label={t('arch.filter_year')}
                    options={archive.facets.years.map((y) => ({
                        key: String(y.year), label: String(y.year), count: y.count,
                    }))}
                    active={filters.year}
                    hrefFor={(value) => hrefWith(basePath, filters, { year: value })}
                    allLabel={t('arch.all')}
                    allHref={hrefWith(basePath, filters, { year: undefined })}
                />

                <FilterGroup
                    label={t('arch.filter_tag')}
                    options={archive.facets.tags.slice(0, 20).map((tag) => ({
                        key: tag.id, label: tag.name, count: tag.count,
                    }))}
                    active={filters.tag}
                    hrefFor={(value) => hrefWith(basePath, filters, { tag: value })}
                    allLabel={t('arch.all')}
                    allHref={hrefWith(basePath, filters, { tag: undefined })}
                />

                {hasFilters && (
                    <Link href={basePath} className="text-sm text-accent underline underline-offset-4">
                        {t('arch.clear')}
                    </Link>
                )}
            </aside>

            {/* --------------------------------------------------------- siyahı */}
            <div>
                <p className="meta mb-4">
                    {t('arch.showing')} {items.length} / {archive.items.length}
                </p>

                {items.length === 0 ? (
                    <p className="card p-8 text-center text-sm text-ink-faint">{t('arch.empty')}</p>
                ) : (
                    <ul className="divide-y divide-rule border-y border-rule">
                        {items.map((item) => {
                            const org = detailString(item.details, 'organization');
                            const result = detailString(item.details, 'award')
                                ?? detailString(item.details, 'score');

                            return (
                                <li key={item.id}>
                                    <Link href={item.href} className="group block py-5">
                                        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                                            <h3 className="display text-lg text-ink transition-colors group-hover:text-accent">
                                                {item.title}
                                            </h3>
                                            <span className="meta shrink-0">
                                                {formatDate(item.date, lang)}
                                            </span>
                                        </div>

                                        {(org || result) && (
                                            <p className="mt-1 text-sm text-ink-muted">
                                                {org}
                                                {org && result && ' · '}
                                                {result}
                                            </p>
                                        )}

                                        <p className="mt-2 line-clamp-2 max-w-measure text-sm leading-relaxed text-ink-muted">
                                            {cardText(item)}
                                        </p>

                                        <div className="mt-3 flex flex-wrap items-center gap-1.5">
                                            {item.media.length > 0 && (
                                                <span className="chip">
                                                    {item.media.length} {t('item.documents').toLowerCase()}
                                                </span>
                                            )}
                                            {item.tags.slice(0, 5).map((tag) => (
                                                <span key={tag.id} className="chip">{tag.name}</span>
                                            ))}
                                        </div>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>
        </div>
    );
}

function FilterGroup({
    label,
    options,
    active,
    hrefFor,
    allLabel,
    allHref,
}: {
    label: string;
    options: { key: string; label: string; count: number }[];
    active?: string;
    hrefFor: (value: string | undefined) => string;
    allLabel: string;
    allHref: string;
}) {
    if (options.length === 0) return null;

    return (
        <div>
            <p className="meta mb-3">{label}</p>
            <ul className="flex flex-wrap gap-1.5 lg:flex-col lg:items-start">
                <li>
                    <Link href={allHref} className={'chip ' + (active ? '' : 'chip-active')}>
                        {allLabel}
                    </Link>
                </li>
                {options.map((option) => (
                    <li key={option.key}>
                        <Link
                            // Aktiv filtrə təkrar basmaq onu SİLİR. Ayrıca
                            // "x" düyməsi olmadan filtri geri almağın yolu
                            // budur və istifadəçilər bunu gözləyir.
                            href={hrefFor(active === option.key ? undefined : option.key)}
                            className={'chip ' + (active === option.key ? 'chip-active' : '')}
                        >
                            {option.label}
                            <span className="text-ink-faint">{option.count}</span>
                        </Link>
                    </li>
                ))}
            </ul>
        </div>
    );
}
