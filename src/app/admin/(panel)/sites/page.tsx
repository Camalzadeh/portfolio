import DeleteButton from '@/components/admin/DeleteButton';
import { requireSession } from '@/lib/auth';
import { listRoutes, listSites, type Site, type SiteRoute } from '@/lib/sites-data';

import {
    deleteRouteAction, deleteSiteAction, saveRouteAction, saveSiteAction,
} from './actions';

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


const KINDS: { value: string; label: string }[] = [
    { value: 'page', label: 'səhifə' },
    { value: 'auth', label: 'giriş lazımdır' },
    { value: 'dynamic', label: 'parametrli' },
    { value: 'api', label: 'API' },
];

/** Bir yol sətrinin öz kiçik forması. */
function RouteRow({ siteId, route }: { siteId: string; route?: SiteRoute }) {
    return (
        <form action={saveRouteAction} className="flex flex-wrap items-center gap-2">
            <input type="hidden" name="site_id" value={siteId} />
            {route && <input type="hidden" name="route_id" value={route.id} />}

            <input
                name="path" required placeholder="/about"
                defaultValue={route?.path ?? ''}
                className="adm-input h-8 w-40 py-1 font-mono text-xs"
            />
            <input
                name="label_en" placeholder="ad (EN)"
                defaultValue={route?.label_en ?? ''}
                className="adm-input h-8 w-36 py-1 text-xs"
            />
            <input
                name="label_az" placeholder="ad (AZ)"
                defaultValue={route?.label_az ?? ''}
                className="adm-input h-8 w-36 py-1 text-xs"
            />
            <select
                name="kind" defaultValue={route?.kind ?? 'page'}
                className="adm-select h-8 w-36 py-1 text-xs"
            >
                {KINDS.map((k) => (
                    <option key={k.value} value={k.value}>{k.label}</option>
                ))}
            </select>
            <input
                name="sort_order" inputMode="numeric"
                defaultValue={route?.sort_order ?? 100}
                className="adm-input h-8 w-14 py-1 text-xs"
            />
            <button type="submit" className="adm-btn px-2 py-1 text-xs">
                {route ? 'yaz' : 'əlavə et'}
            </button>
        </form>
    );
}

/**
 * Bir saytın yol xəritəsi.
 *
 * Saytın öz forması ilə BİRLƏŞDİRİLMİR: HTML-də forma formanın içində ola
 * bilmir, yəni "saytı yaz" düyməsi yolları da göndərə bilməzdi. Ayrı olduğuna
 * görə hər sətir müstəqil yazılır — 10 yolu redaktə etmək 10 ayrı yazmadır,
 * amma biri digərini üstələmir.
 */
function RoutePanel({ site, routes }: { site: Site; routes: SiteRoute[] }) {
    return (
        <div className="adm-card space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="adm-h2">Yol xəritəsi — {site.title}</h3>
                <span className="text-xs text-ink-muted">{routes.length} ünvan</span>
            </div>

            <p className="adm-hint">
                <code className="adm-code">/sites</code> səhifəsində ağac kimi görünür.
                Ağac YOLUN ÖZÜNDƏN qurulur: <code className="adm-code">/polls/create</code>{' '}
                avtomatik <code className="adm-code">/polls</code>-un altına düşür — əlaqəni
                əl ilə göstərmək lazım deyil.
                {' '}<strong>Aralıq yol uydurulmur:</strong> yalnız burada yazılan ünvanlar
                görünür, çünki yalnız onlar yoxlanılıb.
                {' '}<code className="adm-code">API</code> və{' '}
                <code className="adm-code">parametrli</code> olanlar saytda link kimi
                verilmir — biri JSON qaytarır, digərinin konkret ünvanı yoxdur.
            </p>

            {routes.length > 0 && (
                <div className="space-y-1.5">
                    {routes.map((route) => (
                        <div key={route.id} className="flex flex-wrap items-center gap-2">
                            <RouteRow siteId={site.id} route={route} />
                            <form action={deleteRouteAction}>
                                <input type="hidden" name="site_id" value={site.id} />
                                <input type="hidden" name="route_id" value={route.id} />
                                <button type="submit" className="adm-btn adm-btn-danger px-2 py-1 text-xs">
                                    sil
                                </button>
                            </form>
                        </div>
                    ))}
                </div>
            )}

            <div className="border-t border-rule pt-3">
                <RouteRow siteId={site.id} />
            </div>
        </div>
    );
}

export default async function AdminSitesPage({
    searchParams,
}: {
    searchParams: Promise<{ error?: string; saved?: string }>;
}) {
    await requireSession();

    const [params, sites] = await Promise.all([searchParams, listSites()]);

    // Yollar sayt-sayt gətirilir. Bir sorğu ilə hamısını çəkib burada
    // paylamaq da olardı, amma panel altı saytlıqdır və `listRoutes` onsuz da
    // publik səhifənin işlətdiyi funksiya deyil — orada bir sorğudur.
    const routesBySite = new Map<string, SiteRoute[]>(
        await Promise.all(sites.map(async (s) =>
            [s.id, await listRoutes(s.id)] as [string, SiteRoute[]])),
    );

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

            <section className="space-y-8">
                {sites.map((site) => (
                    // `id` lövbərdir: yol yazandan sonra brauzer həmin saytın
                    // yerinə qayıdır, siyahının başına yox.
                    <div key={site.id} id={site.id} className="space-y-3 scroll-mt-20">
                        <SiteForm site={site} />
                        <RoutePanel site={site} routes={routesBySite.get(site.id) ?? []} />
                    </div>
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
