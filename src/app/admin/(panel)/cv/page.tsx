import Link from 'next/link';

import { requireSession } from '@/lib/auth';
import { listCvVersions } from '@/lib/cv-data';
import { getCredentials, getExperience, getProjects, type SiteItem } from '@/lib/site-data';

import { createCvVersionAction } from './actions';

// CV versiyaları.
//
// TƏLƏB: "generasiya üçün yer olsa əla olar, seçim nələri qoyum ya yox, hər
// generasiya yaddaşda versiya ilə qalsın, onlardan hansını seçsəm saytda
// görsənsin."
//
// Bu səhifə birinci və ikinci hissədir: seçim + generasiya. Üçüncüsü (hansının
// saytda görünməsi) versiyanın öz səhifəsindədir.
//
// ⚠️ PDF-i SERVER YARATMIR. CV səhifəsi HTML-dir və brauzerin çap funksiyası
// ilə PDF-ə yazılır — sahibin seçimi. Rədd edilənlər və səbəbləri
// `db/migrations/0004_cv.sql`-in başındadır.

const TYPE_LABELS: Record<string, string> = {
    experience: 'Təcrübə',
    project: 'Layihələr',
    academic: 'Akademik',
};

function ItemGroup({ title, items }: { title: string; items: SiteItem[] }) {
    if (items.length === 0) return null;

    return (
        <fieldset className="rounded border border-rule p-3">
            <legend className="px-1 font-mono text-[0.6875rem] uppercase tracking-wider text-ink-faint">
                {title} ({items.length})
            </legend>

            <div className="grid gap-1 sm:grid-cols-2">
                {items.map((item) => (
                    <label key={item.id} className="flex items-start gap-2 text-sm">
                        <input
                            type="checkbox"
                            name="items"
                            value={item.id}
                            // Təcrübə və layihələr DEFOLT seçilidir, akademik
                            // yox. Səbəb: CV bir səhifə olmalıdır və 27
                            // akademik qeyd onu üç səhifəyə çıxarır. Hansının
                            // lazım olduğu müraciətdən asılıdır.
                            defaultChecked={item.type !== 'academic'}
                            className="mt-0.5"
                        />
                        <span className="min-w-0">
                            <span className="block truncate text-ink">{item.title}</span>
                            <span className="block truncate font-mono text-[0.6875rem] text-ink-faint">
                                {item.id}
                            </span>
                        </span>
                    </label>
                ))}
            </div>
        </fieldset>
    );
}

export default async function CvPage({
    searchParams,
}: {
    searchParams: Promise<{ error?: string }>;
}) {
    await requireSession();

    const [params, versions, experience, projects, credentials] = await Promise.all([
        searchParams,
        listCvVersions(),
        getExperience(),
        getProjects(),
        getCredentials(),
    ]);

    return (
        <div className="space-y-8">
            <h1 className="adm-h1">CV</h1>

            {params.error && <p className="adm-error">{params.error}</p>}

            <p className="adm-help">
                Hər generasiya ayrıca <strong>versiya</strong> kimi qalır və məzmunu həmin
                andakı halında DONDURULUR — sonradan bir elementi dəyişmək köhnə CV-ni
                dəyişmir. Göndərilmiş sənəd öz-özünə dəyişməməlidir.
                {' '}Saytda <strong>hər dildə bir</strong> versiya görünür; onu versiyanın
                səhifəsindən seçirsən.
            </p>

            {/* ------------------------------------------------------ siyahı */}
            <section>
                <h2 className="adm-h2 mb-3">Versiyalar</h2>

                {versions.length === 0 ? (
                    <p className="adm-empty">Hələ versiya yoxdur. Aşağıdan birincisini yarat.</p>
                ) : (
                    <div className="adm-table-wrap">
                        <table className="adm-table">
                            <thead>
                                <tr>
                                    <th>Ad</th>
                                    <th className="w-16">Dil</th>
                                    <th className="w-20">Element</th>
                                    <th className="w-20">PDF</th>
                                    <th className="w-28">Saytda</th>
                                    <th className="w-36">Yaradılıb</th>
                                </tr>
                            </thead>
                            <tbody>
                                {versions.map((v) => (
                                    <tr key={v.id}>
                                        <td>
                                            <Link
                                                href={`/admin/cv/${v.id}`}
                                                className="font-medium text-ink transition-colors hover:text-accent"
                                            >
                                                {v.label}
                                            </Link>
                                        </td>
                                        <td className="font-mono text-xs uppercase text-ink-muted">
                                            {v.lang}
                                        </td>
                                        <td className="text-ink-muted">
                                            {v.snapshot.sections.reduce((n, s) => n + s.entries.length, 0)}
                                        </td>
                                        <td>
                                            {v.pdf_path
                                                ? <span className="adm-badge adm-badge-ok">var</span>
                                                : <span className="text-ink-faint">—</span>}
                                        </td>
                                        <td>
                                            {v.is_active
                                                ? <span className="adm-badge adm-badge-ok">aktiv</span>
                                                : <span className="text-ink-faint">·</span>}
                                        </td>
                                        <td className="font-mono text-xs text-ink-faint">{v.created_at}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            {/* --------------------------------------------------- generasiya */}
            <section>
                <h2 className="adm-h2 mb-3">Yeni versiya</h2>

                <form action={createCvVersionAction} className="space-y-4">
                    <div className="adm-card space-y-3">
                        <div className="grid gap-3 md:grid-cols-3">
                            <div className="md:col-span-2">
                                <label className="adm-label" htmlFor="label">Ad</label>
                                <input
                                    id="label" name="label" required className="adm-input"
                                    placeholder="2026 bahar — backend müraciətləri"
                                />
                                <span className="adm-hint">
                                    Versiyaları bir-birindən ayıran şey tarix deyil, məqsəddir.
                                </span>
                            </div>
                            <div>
                                <label className="adm-label" htmlFor="lang">Dil</label>
                                <select id="lang" name="lang" className="adm-select" defaultValue="en">
                                    <option value="en">İngiliscə</option>
                                    <option value="az">Azərbaycanca</option>
                                </select>
                            </div>
                        </div>

                        <div>
                            <label className="adm-label" htmlFor="summary">Giriş abzası</label>
                            <textarea
                                id="summary" name="summary" rows={3} className="adm-textarea"
                                placeholder="Bir-iki cümlə: nə edirsən və nə axtarırsan."
                            />
                            <span className="adm-hint">Boş buraxılsa bölmə ümumiyyətlə çıxmır.</span>
                        </div>
                    </div>

                    <div className="adm-card space-y-3">
                        <h3 className="adm-h2">Nə daxil edilsin</h3>

                        <ItemGroup title={TYPE_LABELS.experience} items={experience} />
                        <ItemGroup title={TYPE_LABELS.project} items={projects} />
                        <ItemGroup title={TYPE_LABELS.academic} items={credentials.items} />
                    </div>

                    <div className="adm-card space-y-3">
                        <h3 className="adm-h2">Görünüş</h3>

                        <div className="grid gap-2 sm:grid-cols-2">
                            <label className="flex items-center gap-2 text-sm">
                                <input type="checkbox" name="showTags" defaultChecked />
                                Teqləri göstər
                            </label>
                            <label className="flex items-center gap-2 text-sm">
                                <input type="checkbox" name="showLinks" defaultChecked />
                                GitHub / veb linklərini göstər
                            </label>
                            <label className="flex items-center gap-2 text-sm">
                                <input type="checkbox" name="showScores" defaultChecked />
                                Nəticə və mükafatları göstər
                            </label>
                            <label className="flex items-center gap-2 text-sm">
                                <input type="checkbox" name="includeSkills" defaultChecked />
                                Bacarıqlar bölməsi
                            </label>
                        </div>

                        <div className="max-w-xs">
                            <label className="adm-label" htmlFor="skillLimit">Neçə bacarıq</label>
                            <input
                                id="skillLimit" name="skillLimit" inputMode="numeric"
                                defaultValue={18} className="adm-input"
                            />
                            <span className="adm-hint">
                                Ən çox işlənənlərdən sayılır. CV bir səhifə olmalıdır.
                            </span>
                        </div>
                    </div>

                    <button type="submit" className="adm-btn adm-btn-primary">Yarat</button>
                </form>
            </section>
        </div>
    );
}
