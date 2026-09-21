import Link from 'next/link';

import { getStats } from '@/lib/admin-data';
import { requireSession } from '@/lib/auth';

// Panelin giriş ekranı.
//
// NƏ ÜÇÜNDÜR: "nə vəziyyətdədir və nə gözləyir" sualına bir baxışda cavab.
// Ona görə burada iki blok var — RƏQƏMLƏR (vəziyyət) və GÖZLƏYƏN İŞLƏR
// (hərəkət). İkincisi birinciyə qarışdırılmır: sayğac məlumatdır, gözləyən iş
// isə üstünə basılası bir linkdir.

const TYPE_LABELS: Record<string, string> = {
    project: 'Layihə',
    experience: 'Təcrübə',
    academic: 'Akademik',
};

function Tile({
    label,
    value,
    hint,
    href,
}: {
    label: string;
    value: number | string;
    hint?: string;
    href?: string;
}) {
    const body = (
        <>
            <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-ink-faint">
                {label}
            </div>
            <div className="mt-1 font-display text-3xl text-ink">{value}</div>
            {hint && <div className="mt-1 text-xs text-ink-faint">{hint}</div>}
        </>
    );

    // Sayğacın üstünə basmaq onun göstərdiyi siyahıya aparmalıdır. Köhnə
    // variantda rəqəmlər sadəcə mətn idi və "45 kateqoriyasız" yazısını
    // görəndən sonra o teqləri tapmaq üçün ayrıca süzgəc qurmaq lazım gəlirdi.
    if (!href) return <div className="adm-card">{body}</div>;

    return (
        <Link href={href} className="adm-card transition-colors hover:bg-paper-sunken">
            {body}
        </Link>
    );
}

export default async function DashboardPage() {
    // Layout onsuz da yoxlayır; burada təkrarlanır, çünki qoruma bir yerdə
    // toplanmamalıdır (bax `src/lib/auth.ts`).
    await requireSession();

    const stats = await getStats();
    const total = stats.items.reduce((n, r) => n + r.published + r.draft, 0);
    const drafts = stats.items.reduce((n, r) => n + r.draft, 0);

    const pending = [
        stats.uncategorizedTags > 0 && {
            href: '/admin/tags?category=uncategorized',
            label: `${stats.uncategorizedTags} teq hələ uncategorized kateqoriyasındadır`,
            why: 'Bacarıq siyahısında düzgün qruplaşmır.',
        },
        stats.missingSummary > 0 && {
            href: '/admin/items?state=published',
            label: `${stats.missingSummary} dərc olunmuş elementin kart mətni yoxdur`,
            why: 'Kartda təsvirin kəsilmiş ilk cümləsi çıxır — əl ilə yazılan bir sətir həmişə yaxşıdır.',
        },
        stats.missingAz > 0 && {
            href: '/admin/items?missingAz=1',
            label: `${stats.missingAz} elementin azərbaycanca başlığı yoxdur`,
            why: 'AZ dilində sayt o elementləri ingiliscə göstərir.',
        },
        stats.orphanTags > 0 && {
            href: '/admin/tags',
            label: `${stats.orphanTags} teq heç bir elementdə işlənmir`,
            why: 'Saytda görünmür; ya bağlanmalı, ya silinməlidir.',
        },
    ].filter((v): v is { href: string; label: string; why: string } => Boolean(v));

    return (
        <div className="space-y-8">
            <h1 className="adm-h1">İcmal</h1>

            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <Tile
                    label="Element"
                    value={total}
                    hint={drafts ? `${drafts} qaralama` : 'hamısı dərc olunub'}
                    href="/admin/items"
                />
                <Tile
                    label="Ana səhifədə"
                    value={stats.featured}
                    hint="seçilmiş işlər"
                    href="/admin/items?type=project"
                />
                <Tile
                    label="Teq"
                    value={stats.tags}
                    hint={
                        stats.uncategorizedTags
                            ? `${stats.uncategorizedTags} kateqoriyasız`
                            : 'hamısı kateqoriyalıdır'
                    }
                    href="/admin/tags"
                />
                <Tile label="Media" value={stats.media} hint={`${stats.uiKeys} interfeys açarı`} />
            </div>

            <section>
                <h2 className="adm-h2 mb-3">Növ üzrə</h2>
                <div className="grid gap-3 md:grid-cols-3">
                    {stats.items.map((row) => (
                        <div key={row.type} className="adm-card">
                            <div className="flex items-baseline justify-between">
                                <span className="font-medium text-ink">
                                    {TYPE_LABELS[row.type] ?? row.type}
                                </span>
                                <Link
                                    href={`/admin/items?type=${row.type}`}
                                    className="text-xs text-ink-muted transition-colors hover:text-accent"
                                >
                                    aç →
                                </Link>
                            </div>
                            <div className="mt-2 flex items-center gap-2 text-sm text-ink-muted">
                                <span>{row.published} dərc olunub</span>
                                {row.draft > 0 && (
                                    <span className="adm-badge adm-badge-warn">
                                        {row.draft} qaralama
                                    </span>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* Gözləyən işlər. Sayğac sıfırdırsa sətir ümumiyyətlə görünmür —
                həmişə göstərilən boş xəbərdarlıq oxunmamağa öyrədir. */}
            {pending.length > 0 && (
                <section>
                    <h2 className="adm-h2 mb-3">Gözləyən işlər</h2>
                    <ul className="divide-y divide-rule rounded border border-rule">
                        {pending.map((row) => (
                            <li key={row.href + row.label}>
                                <Link
                                    href={row.href}
                                    className="block px-3 py-3 transition-colors hover:bg-paper-sunken"
                                >
                                    <span className="text-sm text-ink">{row.label}</span>
                                    <span className="mt-0.5 block text-xs text-ink-faint">{row.why}</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            <section>
                <h2 className="adm-h2 mb-3">Son dəyişilənlər</h2>
                <div className="adm-table-wrap">
                    <table className="adm-table">
                        <thead>
                            <tr>
                                <th>Başlıq</th>
                                <th className="w-32">Növ</th>
                                <th className="w-40">Dəyişilib</th>
                            </tr>
                        </thead>
                        <tbody>
                            {stats.recent.map((row) => (
                                <tr key={row.id}>
                                    <td>
                                        <Link
                                            href={`/admin/items/${row.id}`}
                                            className="font-medium text-ink transition-colors hover:text-accent"
                                        >
                                            {row.title}
                                        </Link>
                                        <div className="font-mono text-xs text-ink-faint">{row.id}</div>
                                    </td>
                                    <td className="text-ink-muted">{TYPE_LABELS[row.type] ?? row.type}</td>
                                    <td className="font-mono text-xs text-ink-faint">{row.updated_at}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    );
}
