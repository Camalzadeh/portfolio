import DeleteButton from '@/components/admin/DeleteButton';
import { requireSession } from '@/lib/auth';
import { listSites, type Site } from '@/lib/sites-data';

import { deleteSiteAction, saveSiteAction } from './actions';

// "Canlı saytlar" bölməsinin paneli.
//
// HƏR SƏTRİN ÖZ FORMASI VAR, ayrıca redaktə səhifəsi yoxdur. Səbəb sətirlərin
// ölçüsüdür: altı sahə, hamısı bir sətirdir. Ayrıca səhifə hər kiçik düzəliş
// üçün iki keçid (siyahı -> redaktə -> siyahı) deməkdir və elementlərdən
// fərqli olaraq burada nə media, nə teq, nə də tərcümə cədvəli var.

function SiteForm({ site }: { site?: Site }) {
    const isNew = !site;

    return (
        <form action={saveSiteAction} className="adm-card space-y-3">
            {site && <input type="hidden" name="id" value={site.id} />}

            <div className="grid gap-3 md:grid-cols-[1fr_1.4fr_5rem]">
                <div>
                    <label className="adm-label">Ad</label>
                    <input
                        name="title" required className="adm-input"
                        defaultValue={site?.title ?? ''}
                        placeholder="InMyTime"
                    />
                </div>
                <div>
                    <label className="adm-label">Ünvan</label>
                    <input
                        name="url" required className="adm-input" inputMode="url"
                        defaultValue={site?.url ?? ''}
                        placeholder="https://…"
                    />
                </div>
                <div>
                    <label className="adm-label">Sıra</label>
                    <input
                        name="sort_order" inputMode="numeric" className="adm-input"
                        defaultValue={site?.sort_order ?? 100}
                    />
                </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
                <div>
                    <label className="adm-label">Təsvir (EN)</label>
                    <textarea
                        name="tagline_en" rows={2} className="adm-textarea"
                        defaultValue={site?.tagline_en ?? ''}
                    />
                </div>
                <div>
                    <label className="adm-label">Təsvir (AZ)</label>
                    <textarea
                        name="tagline_az" rows={2} className="adm-textarea"
                        defaultValue={site?.tagline_az ?? ''}
                    />
                </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
                <div>
                    <label className="adm-label">Texnologiyalar</label>
                    <input
                        name="stack" className="adm-input"
                        defaultValue={site?.stack.join(', ') ?? ''}
                        placeholder="Django, PostgreSQL, Flutter"
                    />
                    <span className="adm-hint">Vergüllə ayrılır.</span>
                </div>
                <div>
                    <label className="adm-label">Qeyd</label>
                    <input
                        name="note" className="adm-input"
                        defaultValue={site?.note ?? ''}
                        placeholder="vercel · upstream"
                    />
                    <span className="adm-hint">
                        <code className="adm-code">vercel</code> və{' '}
                        <code className="adm-code">upstream</code> tərcümə olunur; başqa
                        mətn olduğu kimi görünür.
                    </span>
                </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-sm">
                    <input
                        type="checkbox" name="is_public"
                        defaultChecked={site ? site.is_public : true}
                    />
                    Saytda göstər
                </label>

                <div className="flex items-center gap-2">
                    {site && (
                        <DeleteButton
                            action={deleteSiteAction}
                            name="id"
                            value={site.id}
                            label="Sil"
                            confirmText={`"${site.title}" siyahıdan silinsin?`}
                        />
                    )}
                    <button type="submit" className="adm-btn adm-btn-primary">
                        {isNew ? 'Əlavə et' : 'Yaz'}
                    </button>
                </div>
            </div>
        </form>
    );
}

export default async function AdminSitesPage({
    searchParams,
}: {
    searchParams: Promise<{ error?: string; saved?: string }>;
}) {
    await requireSession();

    const [params, sites] = await Promise.all([searchParams, listSites()]);

    return (
        <div className="space-y-8">
            <h1 className="adm-h1">Saytlar</h1>

            {params.error && <p className="adm-error">{params.error}</p>}
            {params.saved && <p className="adm-ok">Yadda saxlanıldı.</p>}

            <p className="adm-help">
                <code className="adm-code">/sites</code> səhifəsindəki siyahı. Sıra kiçikdən
                böyüyə düzülür — <strong>10, 20, 30</strong> kimi yazmaq sonradan araya bir
                sətir salmağa imkan verir. Ünvan <code className="adm-code">https://</code> ilə
                başlamalıdır, yoxsa link saytın öz içinə gedər.
            </p>

            <section className="space-y-4">
                {sites.map((site) => (
                    <SiteForm key={site.id} site={site} />
                ))}
            </section>

            <section>
                <h2 className="adm-h2 mb-3">Yeni sayt</h2>
                {/* Slug ADDAN hesablanır və sonradan dəyişmir: dəyişsəydi,
                    köhnə sətir qalıb yenisi yaranardı. */}
                <SiteForm />
            </section>
        </div>
    );
}
