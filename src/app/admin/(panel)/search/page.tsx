import Link from 'next/link';

import { searchAdmin, type AdminHit } from '@/lib/admin-data';
import { requireSession } from '@/lib/auth';

// Panel üzrə ümumi axtarış.
//
// NİYƏ AYRICA SƏHİFƏ, MODAL YOX
//
// Hər bölmənin öz süzgəci var və onlar qalır. Çatışmayan şey "bu sözü harada
// yazmışam?" sualı idi: teq adı, interfeys mətni və element başlığı üç ayrı
// ekranda axtarılırdı.
//
// Səhifə seçildi, çünki nəticə ÜNVANDA qalır (`/admin/search?q=…`) — yəni
// brauzerin geri düyməsi işləyir və link paylaşıla bilir. Üstəlik brauzerə
// heç bir JS getmir: yuxarıdakı qutu adi GET formasıdır.

const KIND_LABEL: Record<AdminHit['kind'], string> = {
    item: 'Element',
    tag: 'Teq',
    ui: 'İnterfeys mətni',
    setting: 'Parametr',
};

const KIND_ORDER: AdminHit['kind'][] = ['item', 'tag', 'ui', 'setting'];

export default async function AdminSearchPage({
    searchParams,
}: {
    searchParams: Promise<{ q?: string }>;
}) {
    await requireSession();

    const { q } = await searchParams;
    const term = (q ?? '').trim();
    const hits = await searchAdmin(term);

    const byKind = new Map<AdminHit['kind'], AdminHit[]>();
    for (const hit of hits) {
        const list = byKind.get(hit.kind) ?? [];
        list.push(hit);
        byKind.set(hit.kind, list);
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h1 className="adm-h1">Axtarış</h1>
                {term && (
                    <span className="font-mono text-xs text-ink-faint">
                        {hits.length} nəticə · “{term}”
                    </span>
                )}
            </div>

            {term.length < 2 ? (
                <p className="adm-help">
                    Ən azı iki simvol yaz. Axtarış element başlığı və təsvirində, teq adlarında,
                    interfeys mətnlərində və parametr açarlarında aparılır.{' '}
                    <strong>Qaralamalar da görünür</strong> — saytın axtarışından fərqi budur.
                </p>
            ) : hits.length === 0 ? (
                <p className="adm-empty">Heç nə tapılmadı.</p>
            ) : (
                <div className="space-y-6">
                    {KIND_ORDER.filter((kind) => byKind.has(kind)).map((kind) => (
                        <section key={kind}>
                            <h2 className="adm-h2 mb-2">
                                {KIND_LABEL[kind]}{' '}
                                <span className="text-ink-faint">({byKind.get(kind)!.length})</span>
                            </h2>
                            <ul className="divide-y divide-rule rounded border border-rule">
                                {byKind.get(kind)!.map((hit) => (
                                    <li key={`${hit.kind}-${hit.id}`}>
                                        <Link
                                            href={hit.href}
                                            className="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-3 py-2 transition-colors hover:bg-paper-sunken"
                                        >
                                            <span className="font-medium text-ink">{hit.label}</span>
                                            {hit.detail && (
                                                <span className="min-w-0 flex-1 truncate text-xs text-ink-faint">
                                                    {hit.detail}
                                                </span>
                                            )}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    ))}
                </div>
            )}
        </div>
    );
}
