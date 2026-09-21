import Link from 'next/link';

import type { Lang } from '@/lib/site-copy';
import { cardText, detailString, formatDate, type SiteItem } from '@/lib/site-data';

// Bir elementin siyahıdakı görünüşü.
//
// ÜÇ NÖV, BİR KART. Köhnə saytda layihə, təcrübə və akademik element üçün üç
// ayrı komponent vardı (`ProjectGrid`, `ExperienceClient` içindəki sətir,
// `ItemCard`) və üçü də eyni şeyi bir az fərqli göstərirdi. Fərqlər dizayn
// qərarı deyil, ayrı-ayrı vaxtlarda yazılmağın nəticəsi idi.
//
// Burada fərq yalnız GÖSTƏRİLƏN METADATA-dadır:
//   * layihə   -> vəziyyət (status) və texnologiyalar
//   * təcrübə  -> təşkilat və müddət
//   * akademik -> təşkilat və nəticə/mükafat
//
// Qalan hər şey — başlıq, mətn, tarix, teqlər — eynidir.

/** `details`-dən kartda göstəriləcək iki metadata sahəsini seçir. */
function metaFor(item: SiteItem): string[] {
    const d = item.details;
    const out: (string | null)[] = [];

    if (item.type === 'project') {
        out.push(detailString(d, 'status'), detailString(d, 'deployed_organization'));
    } else if (item.type === 'experience') {
        out.push(detailString(d, 'organization'), detailString(d, 'duration'));
    } else {
        out.push(detailString(d, 'organization'), detailString(d, 'award') ?? detailString(d, 'score'));
    }

    return out.filter((v): v is string => Boolean(v));
}

export default function ItemCard({
    item,
    lang = 'en',
    /** Böyük variant seçilmiş işlər üçündür — mətn daha çox yer alır. */
    featured = false,
}: {
    item: SiteItem;
    lang?: Lang;
    featured?: boolean;
}) {
    const text = cardText(item);
    const meta = metaFor(item);
    const date = formatDate(item.date, lang);

    // Teqlərin hamısı göstərilmir. Ölçüldü: `signa` elementinin doqquz teqi
    // var və doqquzu da kartda iki sətir tutur, yəni kartın yarısı etiketdən
    // ibarət olur. Beşi kifayətdir; qalanı elementin öz səhifəsindədir.
    const visibleTags = item.tags.slice(0, 5);
    const hiddenTagCount = item.tags.length - visibleTags.length;

    return (
        <Link
            href={item.href}
            className="card card-link group flex flex-col gap-3 p-5 sm:p-6"
        >
            <div className="flex items-baseline justify-between gap-4">
                <span className="meta">{meta[0] ?? item.subtype ?? item.type}</span>
                {date && <span className="meta shrink-0">{date}</span>}
            </div>

            <h3
                className={
                    'display text-ink transition-colors group-hover:text-accent '
                    + (featured ? 'text-2xl sm:text-3xl' : 'text-xl')
                }
            >
                {item.title}
            </h3>

            {text && (
                <p
                    className={
                        'text-sm leading-relaxed text-ink-muted '
                        + (featured ? '' : 'line-clamp-3')
                    }
                >
                    {text}
                </p>
            )}

            {meta[1] && <p className="meta">{meta[1]}</p>}

            {visibleTags.length > 0 && (
                <div className="mt-auto flex flex-wrap gap-1.5 pt-2">
                    {visibleTags.map((tag) => (
                        <span key={tag.id} className="chip">{tag.name}</span>
                    ))}
                    {hiddenTagCount > 0 && (
                        <span className="chip border-dashed">+{hiddenTagCount}</span>
                    )}
                </div>
            )}
        </Link>
    );
}
