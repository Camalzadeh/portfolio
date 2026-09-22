import Link from 'next/link';

import { requireSession } from '@/lib/auth';
import { listCvVersions } from '@/lib/cv-data';
import { getCredentials, getExperience, getProjects, type SiteItem } from '@/lib/site-data';

import { readArchiveManifest } from '@/lib/cv-import';

import { bulkCvPublicAction, createCvVersionAction, importCvArchiveAction } from './actions';

// CV versiyaları.
//
// TƏLƏB: "generasiya üçün yer olsa əla olar, seçim nələri qoyum ya yox, hər
// generasiya yaddaşda versiya ilə qalsın, onlardan hansını seçsəm saytda
// görsənsin."
//
// Bu səhifə birinci və ikinci hissədir: seçim + generasiya. Üçüncüsü (hansının
// saytda görünməsi) versiyanın öz səhifəsindədir.
//
// ⚠️ PDF-İ YENƏ SERVER YARATMIR — VƏ BU, DAİRƏNİN TAMAMLANMASIDIR.
//
// `0004_cv.sql` "PDF-i server yaratmır" yazmışdı; 2026-09-22-də qərar geri
// çevrildi və `cv-pdf.ts` yazıldı; 2026-09-23-də sahib «keç brauzerə, çap
// düyməsinə» dedi və həmin fayl silindi. İndi PDF `/cv/<id>` səhifəsinin
// Ctrl+P çapıdır, DOCX isə serverdə qalır (brauzer .docx yarada bilmir).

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
    searchParams: Promise<{ error?: string; imported?: string }>;
}) {
    await requireSession();

    const [params, versions, experience, projects, credentials, archive] = await Promise.all([
        searchParams,
        listCvVersions(),
        getExperience(),
        getProjects(),
        getCredentials(),
        readArchiveManifest(),
    ]);

    // Arxivdəki neçə sətir artıq bazadadır — düymənin nə edəcəyini əvvəlcədən
    // göstərmək üçün. Say uyğun gəlirsə, idxal "yenidən yaz" deməkdir.
    const importedCount = versions.filter((v) => v.kind === 'file').length;

    return (
        <div className="space-y-8">
            <h1 className="adm-h1">CV</h1>

            {params.error && <p className="adm-error">{params.error}</p>}
            {params.imported && <p className="adm-ok">{params.imported}</p>}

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
                    // Siyahı bir FORMADIR: solda qutular, altda iki düymə.
                    // Səbəb `cv-data.ts`-dəki `setCvPublicMany` şərhindədir —
                    // idxaldan sonra 16 CV gizli qalır və onları tək-tək açmaq
                    // 16 səhifə gəzmək demək idi.
                    <form action={bulkCvPublicAction}>
                    <div className="adm-table-wrap">
                        <table className="adm-table">
                            <thead>
                                <tr>
                                    <th className="w-8"><span className="sr-only">Seç</span></th>
                                    <th>Ad</th>
                                    <th className="w-16">Dil</th>
                                    <th className="w-24">Növ</th>
                                    <th className="w-20">Element</th>
                                    <th className="w-28">Saytda</th>
                                    <th className="w-36">Yaradılıb</th>
                                </tr>
                            </thead>
                            <tbody>
                                {versions.map((v) => (
                                    <tr key={v.id}>
                                        <td>
                                            <input
                                                type="checkbox" name="ids" value={v.id}
                                                aria-label={`${v.label} seç`}
                                            />
                                        </td>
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
                                        <td>
                                            {v.kind === 'file'
                                                ? <span className="adm-badge">hazır fayl</span>
                                                : <span className="adm-badge">{v.options.mode}</span>}
                                        </td>
                                        <td className="text-ink-muted">
                                            {v.kind === 'file'
                                                ? '—'
                                                : v.snapshot.sections.reduce((n, s) => n + s.entries.length, 0)}
                                        </td>
                                        <td className="whitespace-nowrap">
                                            {v.is_active && <span className="adm-badge adm-badge-ok">əsas</span>}
                                            {v.is_public && <span className="adm-badge ml-1">arxiv</span>}
                                            {!v.is_active && !v.is_public && <span className="text-ink-faint">·</span>}
                                        </td>
                                        <td className="font-mono text-xs text-ink-faint">{v.created_at}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                        <button type="submit" name="value" value="1"
                                className="adm-btn adm-btn-sm adm-btn-primary">
                            Seçilənləri arxivdə göstər
                        </button>
                        <button type="submit" name="value" value="0" className="adm-btn adm-btn-sm">
                            Seçilənləri arxivdən çıxar
                        </button>
                        <span className="adm-hint">
                            «Arxiv» = <code className="adm-code">/cv</code> səhifəsi.
                            «Əsas» ayrı seçimdir və hər dildə yalnız bir ola bilər —
                            onu versiyanın öz səhifəsindən seçirsən.
                        </span>
                    </div>
                    </form>
                )}
            </section>

            {/* ----------------------------------------------- hazır arxiv */}
            <section className="adm-card space-y-3">
                <h2 className="adm-h2">Hazır CV arxivi</h2>

                <p className="adm-hint">
                    Sənin Word-də yazdığın {archive.length} CV image-in içindədir
                    (<code className="adm-code">public/cv/</code>). Bu düymə onları
                    bazaya salır — fayl yüklənmir, şəbəkəyə çıxılmır, yalnız sətir
                    yazılır. Təkrar basmaq təhlükəsizdir: eyni ad və dildəki sətir
                    yenidən yaradılmır, yolları yenilənir.
                    {' '}<strong>Arxivdə göstərmə seçimin saxlanılır</strong> — bir dəfə
                    gizlətdiyin CV idxaldan sonra yenidən görünmür.
                </p>

                <p className="text-sm text-ink-muted">
                    Manifestdə <strong>{archive.length}</strong> sətir var; bazada
                    hazırda <strong>{importedCount}</strong> hazır fayl görünür.
                </p>

                <div className="flex flex-wrap gap-2">
                    <form action={importCvArchiveAction}>
                        <input type="hidden" name="dry" value="1" />
                        <button type="submit" className="adm-btn adm-btn-sm">
                            Yoxla (bazaya toxunma)
                        </button>
                    </form>
                    <form action={importCvArchiveAction}>
                        <button type="submit" className="adm-btn adm-btn-sm adm-btn-primary">
                            Arxivi idxal et
                        </button>
                    </form>
                </div>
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

                        {/* Rejim RADIO-dur, select deyil: iki variantın FƏRQİ
                            izah tələb edir və select onu gizlədir. */}
                        <fieldset className="rounded border border-rule p-3">
                            <legend className="px-1 font-mono text-[0.6875rem] uppercase tracking-wider text-ink-faint">
                                Rejim
                            </legend>

                            <div className="grid gap-2 sm:grid-cols-2">
                                <label className="flex items-start gap-2 text-sm">
                                    <input type="radio" name="mode" value="compact" defaultChecked className="mt-1" />
                                    <span>
                                        <span className="block font-medium text-ink">Kompakt</span>
                                        <span className="block text-xs text-ink-muted">
                                            Bir səhifəyə sığdırılır — şrift və aralıqlar
                                            sığana qədər kiçilir. Heç nə atılmır.
                                        </span>
                                    </span>
                                </label>
                                <label className="flex items-start gap-2 text-sm">
                                    <input type="radio" name="mode" value="full" className="mt-1" />
                                    <span>
                                        <span className="block font-medium text-ink">Tam</span>
                                        <span className="block text-xs text-ink-muted">
                                            Sabit ölçü. Nə qədər yazı varsa, o qədər səhifə.
                                        </span>
                                    </span>
                                </label>
                            </div>
                        </fieldset>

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

                    <div className="adm-card space-y-2">
                        <label className="flex items-start gap-2 text-sm">
                            {/* Qeyd: `value="off"` yalnız qutu SÖNDÜRÜLƏNDƏ
                                göndərilir (gizli input ilə), çünki işarəsiz
                                checkbox forma ilə ümumiyyətlə getmir. */}
                            <input type="hidden" name="publish" value="off" />
                            <input type="checkbox" name="publish" value="on" defaultChecked className="mt-1" />
                            <span>
                                <span className="block font-medium text-ink">
                                    Yaradan kimi arxivdə görünsün
                                </span>
                                <span className="block text-xs text-ink-muted">
                                    <code className="adm-code">/cv</code> səhifəsinə dərhal düşür.
                                    Söndürsən, versiya yaranır, amma yalnız sən görürsən —
                                    qaralama üçün.
                                </span>
                            </span>
                        </label>
                    </div>

                    <button type="submit" className="adm-btn adm-btn-primary">Yarat</button>
                </form>
            </section>
        </div>
    );
}
