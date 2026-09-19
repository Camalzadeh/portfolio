import Link from 'next/link';

import { getStats } from '@/lib/admin-data';
import { requireSession } from '@/lib/auth';

const TYPE_LABELS: Record<string, string> = {
    project: 'Layihə',
    experience: 'Təcrübə',
    academic: 'Akademik',
};

function Tile({ label, value, hint }: { label: string; value: number | string; hint?: string }) {
    return (
        <div className="adm-card">
            <div className="text-xs uppercase tracking-wide text-text-secondary">{label}</div>
            <div className="mt-1 text-2xl font-semibold">{value}</div>
            {hint && <div className="mt-1 text-xs text-text-secondary">{hint}</div>}
        </div>
    );
}

export default async function DashboardPage() {
    // Layout onsuz da yoxlayır; burada təkrarlanır, çünki qoruma bir yerdə
    // toplanmamalıdır (bax `src/lib/auth.ts`).
    await requireSession();

    const stats = await getStats();
    const total = stats.items.reduce((n, r) => n + r.published + r.draft, 0);
    const drafts = stats.items.reduce((n, r) => n + r.draft, 0);

    return (
        <div className="space-y-8">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <Tile
                    label="Element"
                    value={total}
                    hint={drafts ? `${drafts} qaralama` : 'hamısı dərc olunub'}
                />
                <Tile
                    label="Teq"
                    value={stats.tags}
                    hint={stats.uncategorizedTags ? `${stats.uncategorizedTags} kateqoriyasız` : 'hamısı kateqoriyalıdır'}
                />
                <Tile label="Media" value={stats.media} />
                <Tile
                    label="AZ tərcüməsi yoxdur"
                    value={stats.missingAz}
                    hint={`${stats.uiKeys} interfeys açarı`}
                />
            </div>

            <div className="grid gap-3 md:grid-cols-3">
                {stats.items.map((row) => (
                    <div key={row.type} className="adm-card">
                        <div className="flex items-baseline justify-between">
                            <span className="font-semibold">{TYPE_LABELS[row.type] ?? row.type}</span>
                            <Link href={`/admin/items?type=${row.type}`} className="text-xs text-accent">
                                aç →
                            </Link>
                        </div>
                        <div className="mt-2 text-sm text-text-secondary">
                            {row.published} dərc olunub
                            {row.draft > 0 && <> · <span className="text-amber-400">{row.draft} qaralama</span></>}
                        </div>
                    </div>
                ))}
            </div>

            {/* Diqqət tələb edən şeylər. Sayğac sıfırdırsa sətir ümumiyyətlə
                görünmür — həmişə göstərilən boş xəbərdarlıq oxunmamağa öyrədir. */}
            {(stats.uncategorizedTags > 0 || stats.orphanTags > 0 || stats.missingAz > 0) && (
                <div className="adm-card border-amber-500/30 bg-amber-500/5">
                    <h2 className="mb-2 text-sm font-semibold">Gözləyən işlər</h2>
                    <ul className="space-y-1 text-sm text-text-secondary">
                        {stats.uncategorizedTags > 0 && (
                            <li>
                                <Link href="/admin/tags?category=uncategorized" className="text-accent">
                                    {stats.uncategorizedTags} teq
                                </Link>{' '}
                                hələ <code>uncategorized</code> kateqoriyasındadır — bacarıq matrisində
                                düzgün qruplaşmır.
                            </li>
                        )}
                        {stats.orphanTags > 0 && (
                            <li>{stats.orphanTags} teq heç bir elementdə işlənmir.</li>
                        )}
                        {stats.missingAz > 0 && (
                            <li>
                                {stats.missingAz} elementin azərbaycanca başlığı yoxdur — AZ-a keçəndə
                                onlar ingiliscə qalır.
                            </li>
                        )}
                    </ul>
                </div>
            )}

            <div>
                <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-text-secondary">
                    Son dəyişilənlər
                </h2>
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
                                    <Link href={`/admin/items/${row.id}`} className="hover:text-accent">
                                        {row.title}
                                    </Link>
                                    <span className="ml-2 text-xs text-text-secondary">{row.id}</span>
                                </td>
                                <td className="text-text-secondary">{TYPE_LABELS[row.type] ?? row.type}</td>
                                <td className="text-text-secondary">{row.updated_at}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
