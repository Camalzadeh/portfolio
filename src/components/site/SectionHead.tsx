import Link from 'next/link';

// Bölmə başlığı — ana səhifədəki dörd bölmə və siyahı səhifələri bunu işlədir.
//
// Ölçü sabitdir və bu, qəsdəndir: köhnə saytda hər bölmə öz başlıq ölçüsünü,
// öz nişanını və öz boşluğunu seçirdi (`text-4xl md:text-5xl lg:text-6xl`
// birində, `text-3xl` digərində), ona görə səhifə aşağı sürüşdükcə ritm
// pozulurdu. Burada bir forma var və hamı ondan istifadə edir.
export default function SectionHead({
    eyebrow,
    title,
    lede,
    action,
}: {
    /** Üstdəki kiçik mono yazı. Bölmənin nə olduğunu bir sözlə deyir. */
    eyebrow?: string;
    title: string;
    lede?: string;
    /** Sağdakı link — "hamısına bax" kimi. */
    action?: { href: string; label: string };
}) {
    return (
        <div className="mb-10 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
            <div className="max-w-measure">
                {eyebrow && <p className="meta mb-3">{eyebrow}</p>}
                <h2 className="display text-section text-ink">{title}</h2>
                {lede && <p className="mt-3 text-base leading-relaxed text-ink-muted">{lede}</p>}
            </div>

            {action && (
                <Link
                    href={action.href}
                    className="group inline-flex shrink-0 items-center gap-2 text-sm text-ink-muted transition-colors hover:text-accent"
                >
                    {action.label}
                    <span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span>
                </Link>
            )}
        </div>
    );
}
