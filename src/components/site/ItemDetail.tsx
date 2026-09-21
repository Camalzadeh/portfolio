import Link from 'next/link';

import DetailBlocks from '@/components/site/DetailBlocks';
import MediaLinks from '@/components/site/MediaLinks';
import RichText from '@/components/site/RichText';
import type { Translate } from '@/lib/lang';
import type { Lang } from '@/lib/site-copy';
import { detailList, detailString, formatDate, type SiteItem } from '@/lib/site-data';

// Elementin öz səhifəsi. Üç növün üçü də bunu işlədir.
//
// Köhnə saytda hər növün öz detal komponenti vardı (`ProjectDetailView`,
// `ExperienceDetailClient`, `DetailsPanel`) və üçü də `details` açarlarının
// yalnız bir hissəsini tanıyırdı — paneldən yeni açar yazmaq saytda heç nə
// dəyişmirdi. Burada məlum açarlar başlıq sətrinə və linklərə gedir, QALANI
// isə `DetailBlocks` formaya baxıb özü render edir.

/** `details`-dəki link açarları — etiket və göstərilmə sırası ilə. */
const LINK_KEYS: { key: string; labelKey: string }[] = [
    { key: 'github_url',     labelKey: 'item.repo' },
    { key: 'web_url',        labelKey: 'item.demo' },
    { key: 'release_url',    labelKey: 'item.open' },
    { key: 'play_store_url', labelKey: 'item.open' },
    { key: 'app_store_url',  labelKey: 'item.open' },
];

/** `https://github.com/x/y` -> `github.com/x/y` */
function prettyUrl(url: string): string {
    return url.replace(/^https?:\/\//, '').replace(/\/$/, '');
}

export default function ItemDetail({
    item,
    siblings,
    backHref,
    backLabel,
    lang,
    t,
}: {
    item: SiteItem;
    siblings: SiteItem[];
    backHref: string;
    backLabel: string;
    lang: Lang;
    t: Translate;
}) {
    const d = item.details;

    // Başlıq altındakı metadata. Boş olanlar SİYAHIYA DÜŞMÜR — köhnə saytda
    // "Position: —" kimi boş sətirlər görünürdü, çünki sahə həmişə render
    // olunurdu.
    const facts = [
        { label: t('item.role'),     value: detailString(d, 'position') },
        { label: t('item.org'),      value: detailString(d, 'organization') ?? detailString(d, 'deployed_organization') },
        { label: t('item.place'),    value: detailString(d, 'place') },
        { label: t('item.duration'), value: detailString(d, 'duration') },
        { label: t('item.award'),    value: detailString(d, 'award') },
        { label: t('item.score'),    value: detailString(d, 'score') },
        { label: t('item.status'),   value: detailString(d, 'status') },
    ].filter((f): f is { label: string; value: string } => Boolean(f.value));

    const links = LINK_KEYS
        .map(({ key, labelKey }) => {
            const url = detailString(d, key);
            return url ? { label: t(labelKey), url } : null;
        })
        .filter((l): l is { label: string; url: string } => Boolean(l));

    // `documentation` obyektdir və dəyərlərindən yalnız bəzisi linkdir
    // (ölçüldü: `{license: "MIT", presentation: "https://…"}`). Link
    // olmayanlar bura düşməməlidir.
    const documentation = d.documentation;
    if (documentation && typeof documentation === 'object' && !Array.isArray(documentation)) {
        for (const [key, value] of Object.entries(documentation as Record<string, unknown>)) {
            if (typeof value === 'string' && /^https?:\/\//.test(value)) {
                links.push({ label: key.replace(/_/g, ' '), url: value });
            }
        }
    }

    const team = detailList(d, 'team');

    return (
        <article className="wrap py-12 sm:py-16">
            <Link
                href={backHref}
                className="meta inline-flex items-center gap-2 transition-colors hover:text-accent"
            >
                <span aria-hidden>←</span> {backLabel}
            </Link>

            <header className="mt-6 max-w-measure">
                <p className="meta">
                    {item.subtype ?? item.type}
                    {item.date.year && <> · {formatDate(item.date, lang)}</>}
                </p>

                <h1 className="display mt-3 text-section text-ink">{item.title}</h1>

                {item.summary && (
                    <p className="mt-4 text-lg leading-relaxed text-ink-muted">{item.summary}</p>
                )}
            </header>

            {facts.length > 0 && (
                <dl className="mt-8 grid gap-px overflow-hidden rounded border border-rule bg-rule sm:grid-cols-2 lg:grid-cols-3">
                    {facts.map((fact) => (
                        <div key={fact.label} className="bg-paper px-4 py-3">
                            <dt className="meta">{fact.label}</dt>
                            <dd className="mt-1 text-sm text-ink">{fact.value}</dd>
                        </div>
                    ))}
                </dl>
            )}

            {links.length > 0 && (
                <div className="mt-6 flex flex-wrap gap-2">
                    {links.map((link) => (
                        <a
                            key={link.url}
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn"
                        >
                            <span>{link.label}</span>
                            <span className="meta normal-case">{prettyUrl(link.url)}</span>
                        </a>
                    ))}
                </div>
            )}

            <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_16rem] lg:gap-16">
                <div className="min-w-0 space-y-10">
                    {item.description && (
                        <section>
                            <h2 className="display mb-4 border-b border-rule pb-2 text-lg text-ink">
                                {t('item.overview')}
                            </h2>
                            {/* Mətndə markdown var — `RichText` onu həqiqi
                                siyahı və qalın mətnə çevirir. Köhnə sayt
                                ulduzları olduğu kimi göstərirdi. */}
                            <RichText text={item.description} />
                        </section>
                    )}

                    <DetailBlocks details={item.details} />

                    <MediaLinks media={item.media} title={t('item.documents')} />
                </div>

                <aside className="space-y-8 lg:sticky lg:top-24 lg:self-start">
                    {item.tags.length > 0 && (
                        <div>
                            <p className="meta mb-3">{t('item.stack')}</p>
                            <ul className="flex flex-wrap gap-1.5">
                                {item.tags.map((tag) => (
                                    <li key={tag.id}>
                                        <span className="chip">{tag.name}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {team.length > 0 && (
                        <div>
                            <p className="meta mb-3">{t('item.team')}</p>
                            <ul className="space-y-1.5 text-sm text-ink-muted">
                                {team.map((member) => (
                                    <li key={member}>{member}</li>
                                ))}
                            </ul>
                        </div>
                    )}
                </aside>
            </div>

            {siblings.length > 0 && (
                <nav className="rule-top mt-16 pt-10">
                    <p className="meta mb-5">{backLabel}</p>
                    <ul className="grid gap-4 sm:grid-cols-3">
                        {siblings.map((sibling) => (
                            <li key={sibling.id}>
                                <Link href={sibling.href} className="card card-link block p-4">
                                    <span className="meta">{formatDate(sibling.date, lang)}</span>
                                    <span className="display mt-1 block text-base text-ink">
                                        {sibling.title}
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </nav>
            )}
        </article>
    );
}
