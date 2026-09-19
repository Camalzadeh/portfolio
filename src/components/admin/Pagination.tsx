import Link from 'next/link';

// Səhifələmə adi linklərdir — düymə yox, JS yox.
//
// Bunun praktik faydası var: səhifə URL-dədir, yəni "üçüncü səhifədəki o
// element" linki paylaşıla və brauzerin geri düyməsi işləyə bilir. Klik
// hadisəsi ilə idarə olunan səhifələmədə hər ikisi itir.
//
// Qalan süzgəclər `params`-dan gəlir və hər linkdə SAXLANILIR: növbəti
// səhifəyə keçəndə süzgəcin sıfırlanması bu panelin gündəlik işində ən çox
// əsəbləşdirən şey olardı.
export default function Pagination({
    basePath,
    params,
    page,
    pages,
    total,
    label,
}: {
    basePath: string;
    /** Mövcud sorğu parametrləri — `page` istisna olmaqla hamısı köçürülür. */
    params: Record<string, string | undefined>;
    page: number;
    pages: number;
    total: number;
    /** "element", "teq", "açar" — sayğacın yanında yazılan söz. */
    label: string;
}) {
    function href(target: number): string {
        const query = new URLSearchParams();
        for (const [key, value] of Object.entries(params)) {
            if (key !== 'page' && value) query.set(key, value);
        }
        if (target > 1) query.set('page', String(target));
        const qs = query.toString();
        return qs ? `${basePath}?${qs}` : basePath;
    }

    // Tək səhifə qalanda naviqasiya göstərilmir, amma SAY göstərilir — "neçə
    // nəticə var" sualı süzgəcdən sonra həmişə soruşulur.
    return (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 text-sm">
            <span className="text-text-secondary">
                {total} {label}
                {pages > 1 && <> · səhifə {page}/{pages}</>}
            </span>

            {pages > 1 && (
                <div className="flex items-center gap-1">
                    <PageLink href={href(1)} disabled={page === 1} label="«" title="ilk" />
                    <PageLink href={href(page - 1)} disabled={page === 1} label="‹ əvvəlki" />

                    {/* Nömrələr: cari səhifənin ətrafında beşlik pəncərə.
                        Yüz səhifə olanda hamısını çap etmək naviqasiyanı
                        özü-özlüyündə oxunmaz edir. */}
                    {windowOf(page, pages).map((n) => (
                        <Link
                            key={n}
                            href={href(n)}
                            className={
                                'rounded px-2.5 py-1 transition-colors ' +
                                (n === page
                                    ? 'bg-accent text-background'
                                    : 'text-text-secondary hover:bg-surface-hover hover:text-text-primary')
                            }
                        >
                            {n}
                        </Link>
                    ))}

                    <PageLink href={href(page + 1)} disabled={page === pages} label="sonrakı ›" />
                    <PageLink href={href(pages)} disabled={page === pages} label="»" title="son" />
                </div>
            )}
        </div>
    );
}

function windowOf(page: number, pages: number): number[] {
    const span = 5;
    let start = Math.max(1, page - Math.floor(span / 2));
    const end = Math.min(pages, start + span - 1);
    start = Math.max(1, end - span + 1);
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

function PageLink({
    href,
    disabled,
    label,
    title,
}: {
    href: string;
    disabled: boolean;
    label: string;
    title?: string;
}) {
    // Sərhəddəki düymə LINK OLMUR, sadəcə solğun mətndir: işləməyən linki
    // klikləmək mümkün olmamalıdır, `aria-disabled` isə linki klik üçün açıq
    // saxlayır və ekran oxuyucuya yalan deyir.
    if (disabled) {
        return <span className="px-2 py-1 text-border" title={title}>{label}</span>;
    }
    return (
        <Link
            href={href}
            title={title}
            className="rounded px-2 py-1 text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary"
        >
            {label}
        </Link>
    );
}
