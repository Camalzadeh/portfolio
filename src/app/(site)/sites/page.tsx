import type { Metadata } from 'next';

import SectionHead from '@/components/site/SectionHead';
import SiteMapTree from '@/components/site/SiteMapTree';
import { getTranslator } from '@/lib/lang';
import { buildRouteTree, getPublicRoutes, getPublicSites, tagline } from '@/lib/sites-data';

// "Canlı saytlar" — hər saytın ünvanı VƏ yol xəritəsi.
//
// TƏLƏB (birinci dəfə): "menim saytlarimi filan gostermey olsa ela olar …
// animasiyali modern qesey sekilde butun seyler gorsensin".
//
// TƏLƏB (ikinci dəfə, düzəliş): "tree kimi her sitein mapi kimi olsun yeni
// hansi roputelari var hardan hara getmek olur bu curne istemisdim men senden".
//
// Birinci cəhd yalnız kartlar idi: ad, ünvan, bir cümlə. Sahibin istədiyi isə
// saytın İÇİ idi — hansı səhifələri var, hansı hansının altındadır. İndi hər
// kart öz ağacını daşıyır.
//
// ---------------------------------------------------------------------------
// ANİMASİYA CSS-DƏDİR, JAVASCRIPT-DƏ YOX
// ---------------------------------------------------------------------------
//
// Bu səhifə SERVER komponentidir və brauzerə ondan bir bayt JS getmir.
// Animasiya `globals.css`-dəki `.reveal` sinfidir: hər kart bir az gecikmə ilə
// yuxarı qalxır. Gecikmə inline `style` ilə verilir, çünki Tailwind-in
// arbitrary dəyərləri qurma zamanı sabit olmalıdır — sətir sayı isə bazadan
// gəlir.
//
// `prefers-reduced-motion` ilə animasiya TAM SÖNÜR (qayda `globals.css`-də).
// Hərəkət bəzi adamlarda başgicəllənmə yaradır və bu, dizayn seçimi deyil.
//
// ---------------------------------------------------------------------------
// KART ARTIQ BÜTÖV LİNK DEYİL
// ---------------------------------------------------------------------------
//
// Əvvəl bütün kart bir `<a>` idi. Ağac gələndə bu mümkünsüz oldu: linkin
// içində link HTML-də icazəsizdir və brauzerlər onu səssizcə düzəldir — nəticə
// hər brauzerdə başqa cür olur. İndi kart `<div>`-dir, link isə başlıq və hər
// budaqdır.

export async function generateMetadata(): Promise<Metadata> {
    const { t } = await getTranslator();
    return { title: t('sites.title'), description: t('sites.lede') };
}

const KNOWN_NOTES: Record<string, string> = {
    upstream: 'sites.note_upstream',
    vercel: 'sites.note_vercel',
};

/** `https://kdc.jamalzadeh.me` -> `kdc.jamalzadeh.me`. Ekranda sxem lazım deyil. */
function host(url: string): string {
    return url.replace(/^https?:\/\//, '').replace(/\/$/, '');
}

export default async function SitesPage() {
    const [{ lang, t }, sites, routes] = await Promise.all([
        getTranslator(),
        getPublicSites(),
        getPublicRoutes(),
    ]);

    // Yollar BİR sorğu ilə gəlir və burada saytlara paylanır. Hər sayt üçün
    // ayrı sorğu altı sorğu demək olardı — səhifə isə onsuz da hamısını
    // göstərir.
    const bySite = new Map<string, typeof routes>();
    for (const route of routes) {
        const list = bySite.get(route.site_id) ?? [];
        list.push(route);
        bySite.set(route.site_id, list);
    }

    return (
        <section className="wrap py-16 sm:py-20">
            <SectionHead
                eyebrow={`${sites.length}`}
                title={t('sites.title')}
                lede={t('sites.lede')}
            />

            <ul className="grid gap-4 lg:grid-cols-2">
                {sites.map((site, i) => {
                    const siteRoutes = bySite.get(site.id) ?? [];
                    const tree = buildRouteTree(siteRoutes);

                    return (
                        <li
                            key={site.id}
                            className="reveal"
                            // Kartlar bir-bir görünür. 60 ms kifayət qədər
                            // kiçikdir ki, son kart gözlədilməsin.
                            style={{ animationDelay: `${i * 60}ms` }}
                        >
                            <div className="site-card group flex h-full flex-col p-5">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <h2 className="display text-xl">
                                            <a
                                                href={site.url}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="text-ink transition-colors hover:text-accent"
                                            >
                                                {site.title}
                                                <span
                                                    aria-hidden
                                                    className="ml-1.5 inline-block text-ink-faint transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-accent"
                                                >
                                                    ↗
                                                </span>
                                            </a>
                                        </h2>
                                        <p className="meta mt-1 flex items-center gap-1.5 normal-case">
                                            <span className="live-dot" aria-hidden />
                                            {host(site.url)}
                                        </p>
                                    </div>

                                    {siteRoutes.length > 0 && (
                                        <span className="meta shrink-0 normal-case text-ink-faint">
                                            {siteRoutes.length} {t('sites.routes_n')}
                                        </span>
                                    )}
                                </div>

                                <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                                    {tagline(site, lang)}
                                </p>

                                {(site.stack.length > 0 || site.note) && (
                                    <div className="mt-4 flex flex-wrap items-center gap-1.5">
                                        {site.stack.map((tech) => (
                                            <span key={tech} className="chip">{tech}</span>
                                        ))}
                                        {site.note && (
                                            <span className="meta normal-case text-ink-faint">
                                                {KNOWN_NOTES[site.note] ? t(KNOWN_NOTES[site.note]) : site.note}
                                            </span>
                                        )}
                                    </div>
                                )}

                                {/* Ağac mətnin DƏRHAL ardınca gəlir.
                                    `mt-auto` ilə kartın dibinə dayandırmaq
                                    sınandı: qonşu kartların xəritələri fərqli
                                    sayda sətir daşıdığına görə dib-dibə
                                    düzülmək yuxarıda böyük boş sahə buraxırdı.
                                    Yuxarıdan düzülmək daha yaxşı görünür. */}
                                <div className="pt-5">
                                    <p className="meta mb-2 text-ink-faint">{t('sites.map')}</p>

                                    {tree.length === 0 ? (
                                        <p className="text-sm text-ink-faint">{t('sites.no_routes')}</p>
                                    ) : (
                                        <SiteMapTree nodes={tree} base={site.url} lang={lang} t={t} />
                                    )}
                                </div>
                            </div>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}
