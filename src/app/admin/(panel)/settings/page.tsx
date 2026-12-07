import DeleteButton from '@/components/admin/DeleteButton';
import { listSettings } from '@/lib/admin-data';
import { requireSession } from '@/lib/auth';
import { profilePhoto, readSettings } from '@/lib/site-settings';

import {
    deleteSettingAction,
    removeProfilePhotoAction,
    saveCvAction,
    saveProfileAction,
    saveSettingAction,
    saveSocialsAction,
} from './actions';

// Parametrlər.
//
// KÖHNƏ HALINDAN FƏRQ: BURADA ARTIQ JSON YAZILMIR.
//
// Əvvəl hər parametr xam `jsonb` mətn sahəsi idi — sosial linki dəyişmək üçün
// belə bir şey yazmaq lazım gəlirdi:
//
//     {"github": "https://github.com/…", "email": "…"}
//
// Bir dırnaq unutmaq "Dəyər düzgün JSON deyil" xətası verirdi, halbuki bunlar
// saytda ən tez dəyişdirilən iki dəyərdir. İndi `socials` və `cv` üçün adi
// sahələr var və JSON-u server qurur.
//
// Xam redaktor QALIR — naməlum açar üçün yeganə yoldur və onu silmək paneli
// gələcək parametrlər üçün yararsız edərdi.

const KNOWN = new Set(['socials', 'cv', 'profile']);

export default async function SettingsPage({
    searchParams,
}: {
    searchParams: Promise<{ error?: string; saved?: string }>;
}) {
    await requireSession();

    const params = await searchParams;
    const rows = await listSettings();

    // `readSettings` forma yoxlamasını edir: bazada açar səhv formada olsa
    // (məsələn massiv), forma boş açılır, səhifə isə sınmır.
    const known = readSettings(Object.fromEntries(rows.map((r) => [r.key, r.value])));
    const other = rows.filter((r) => !KNOWN.has(r.key));

    return (
        <div className="space-y-8">
            <h1 className="adm-h1">Parametrlər</h1>

            {params.error && <p className="adm-error">{params.error}</p>}
            {params.saved && <p className="adm-ok">Yadda saxlanıldı.</p>}

            {/* --------------------------------------------------- sosial linklər */}
            <section>
                <h2 className="adm-h2 mb-3">Sosial linklər</h2>
                <form action={saveSocialsAction} className="adm-card space-y-3">
                    <div className="grid gap-3 md:grid-cols-3">
                        <div>
                            <label className="adm-label" htmlFor="github">GitHub</label>
                            <input
                                id="github" name="github" className="adm-input"
                                defaultValue={known.socials.github ?? ''}
                                placeholder="https://github.com/…"
                            />
                        </div>
                        <div>
                            <label className="adm-label" htmlFor="linkedin">LinkedIn</label>
                            <input
                                id="linkedin" name="linkedin" className="adm-input"
                                defaultValue={known.socials.linkedin ?? ''}
                                placeholder="https://linkedin.com/in/…"
                            />
                        </div>
                        <div>
                            <label className="adm-label" htmlFor="email">E-poçt</label>
                            <input
                                id="email" name="email" type="email" className="adm-input"
                                defaultValue={known.socials.email ?? ''}
                            />
                        </div>
                    </div>

                    <div className="grid gap-3 md:grid-cols-3">
                        <div>
                            <label className="adm-label" htmlFor="scholar">Google Scholar</label>
                            <input
                                id="scholar" name="scholar" className="adm-input"
                                defaultValue={known.socials.scholar ?? ''}
                                placeholder="https://scholar.google.com/citations?user=…"
                            />
                        </div>
                        <div>
                            <label className="adm-label" htmlFor="orcid">ORCID</label>
                            <input
                                id="orcid" name="orcid" className="adm-input"
                                defaultValue={known.socials.orcid ?? ''}
                                placeholder="https://orcid.org/0000-…"
                            />
                        </div>
                        <div>
                            <label className="adm-label" htmlFor="researchgate">ResearchGate</label>
                            <input
                                id="researchgate" name="researchgate" className="adm-input"
                                defaultValue={known.socials.researchgate ?? ''}
                                placeholder="https://www.researchgate.net/profile/…"
                            />
                        </div>
                    </div>

                    <p className="adm-hint">
                        Boş buraxılan sahə saytda GÖRÜNMÜR — linki silmək üçün sadəcə sahəni
                        boşalt. E-poçt həm də ana səhifədəki əlaqə blokunu idarə edir: boş
                        olsa o bölmə ümumiyyətlə çıxmır.
                    </p>

                    <button type="submit" className="adm-btn adm-btn-primary">Yaz</button>
                </form>
            </section>

            {/* -------------------------------------------------------- portret */}
            <section>
                <h2 className="adm-h2 mb-3">Ana səhifədəki şəkil</h2>

                <form action={saveProfileAction} className="adm-card space-y-3">
                    <div className="flex flex-wrap items-start gap-4">
                        {/* Saytda GÖRÜNƏN şəkil — yəni bazadakı dəyər, o boşdursa
                            image-dəki defolt. Panel saytdan başqa şey göstərsə,
                            "dəyişdim, amma dəyişmədi" sualı yaranır. */}
                        <span className="shrink-0">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src={`/${profilePhoto(known)}`}
                                alt={known.profile.alt ?? ''}
                                className="h-28 w-28 rounded object-cover"
                            />
                            <span className="mt-1 block text-center font-mono text-[0.6875rem] text-ink-faint">
                                {known.profile.photo ? 'bazadan' : 'defolt'}
                            </span>
                        </span>

                        <div className="min-w-[16rem] flex-1 space-y-3">
                            <div>
                                <label className="adm-label" htmlFor="photo">Yeni şəkil</label>
                                <input
                                    id="photo" name="photo" type="file"
                                    accept="image/jpeg,image/png,image/webp,image/avif"
                                    className="adm-input"
                                />
                                <span className="adm-hint">
                                    Boş buraxılsa mövcud şəkil QALIR — bu forma yalnız alt
                                    mətni də yeniləyə bilir. Kvadrata yaxın şəkil seç:
                                    saytda kvadrat çərçivəyə kəsilir. &laquo;Defolta
                                    qaytar&raquo; yüklənmiş faylı silir və image-dəki
                                    şəkli geri gətirir.
                                </span>
                            </div>

                            <div>
                                <label className="adm-label" htmlFor="alt">Alt mətn</label>
                                <input
                                    id="alt" name="alt" className="adm-input"
                                    defaultValue={known.profile.alt ?? ''}
                                    placeholder="Humbat Jamalov"
                                />
                                <span className="adm-hint">
                                    Ekran oxuyucu və şəkil açılmayanda göstərilən mətn.
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <button type="submit" className="adm-btn adm-btn-primary">Yaz</button>
                        {known.profile.photo && (
                            <button
                                type="submit"
                                formAction={removeProfilePhotoAction}
                                className="adm-btn"
                            >
                                Defolta qaytar
                            </button>
                        )}
                    </div>
                </form>
            </section>

            {/* ------------------------------------------------------------- CV */}
            <section>
                <h2 className="adm-h2 mb-3">CV faylları</h2>
                <form action={saveCvAction} className="adm-card space-y-3">
                    <div className="grid gap-3 md:grid-cols-2">
                        <div>
                            <label className="adm-label" htmlFor="cv_en">İngiliscə (fayl adı)</label>
                            <input
                                id="cv_en" name="en" className="adm-input"
                                defaultValue={known.cv.en ?? ''}
                                placeholder="Humbat Jamalov.pdf"
                            />
                        </div>
                        <div>
                            <label className="adm-label" htmlFor="cv_az">Azərbaycanca (fayl adı)</label>
                            <input
                                id="cv_az" name="az" className="adm-input"
                                defaultValue={known.cv.az ?? ''}
                            />
                        </div>
                    </div>

                    <p className="adm-hint">
                        Yalnız FAYLIN ADI yazılır, tam yol yox. Fayl{' '}
                        <code className="adm-code">public/cv/</code> qovluğunda olmalıdır və
                        image-in içindədir, yəni onu dəyişmək üçün repoya commit lazımdır.
                        Ad bazada saxlanılır ki, fayl dəyişəndə kod dəyişməsin.
                    </p>

                    <button type="submit" className="adm-btn adm-btn-primary">Yaz</button>
                </form>
            </section>

            {/* ------------------------------------------------- digər açarlar */}
            <section>
                <h2 className="adm-h2 mb-3">Digər açarlar</h2>

                <p className="adm-help mb-3">
                    Yuxarıdakı iki açardan başqa hər şey burada, xam{' '}
                    <code className="adm-code">jsonb</code> kimi redaktə olunur. Dəyər massiv,
                    obyekt və ya sadə dəyər ola bilər — sətir yazırsansa dırnaq lazımdır:{' '}
                    <code className="adm-code">&quot;mətn&quot;</code>.
                </p>

                {other.length === 0 ? (
                    <p className="adm-empty">Başqa parametr yoxdur.</p>
                ) : (
                    <div className="space-y-3">
                        {other.map((row) => (
                            <div key={row.key} className="adm-card space-y-2">
                                <div className="flex items-center justify-between">
                                    <code className="text-sm font-semibold text-ink">{row.key}</code>
                                    <span className="font-mono text-xs text-ink-faint">
                                        {row.updated_at}
                                    </span>
                                </div>

                                <form action={saveSettingAction} className="space-y-2">
                                    <input type="hidden" name="key" value={row.key} />
                                    <textarea
                                        name="value" rows={5} className="adm-textarea"
                                        defaultValue={JSON.stringify(row.value, null, 2)}
                                    />
                                    <div className="flex items-center gap-2">
                                        <button type="submit" className="adm-btn adm-btn-sm adm-btn-primary">
                                            yaz
                                        </button>
                                        <DeleteButton
                                            action={deleteSettingAction}
                                            name="key"
                                            value={row.key}
                                            label="sil"
                                            confirmText={
                                                `"${row.key}" parametri silinsin?\n\n`
                                                + 'Onu oxuyan komponent dəyərsiz qalacaq.'
                                            }
                                        />
                                    </div>
                                </form>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            <section>
                <h2 className="adm-h2 mb-3">Yeni parametr</h2>
                <form action={saveSettingAction} className="adm-card space-y-2">
                    <input name="key" placeholder="açar" required className="adm-input" />
                    <textarea
                        name="value" rows={3} className="adm-textarea"
                        placeholder='{"nümunə": true}'
                    />
                    <button type="submit" className="adm-btn adm-btn-primary">əlavə et</button>
                </form>
            </section>
        </div>
    );
}
