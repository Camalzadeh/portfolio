'use server';

import { redirect } from 'next/navigation';
import { updateTag } from 'next/cache';

import { AdminError, describeDbError, requireText } from '@/lib/admin-data';
import { requireSession } from '@/lib/auth';
import {
    activateCvVersion,
    buildSnapshot,
    deactivateCvVersion,
    deleteCvVersion,
    DEFAULT_OPTIONS,
    getCvVersion,
    insertCvVersion,
    normaliseMode,
    setCvDocxPath,
    setCvPdfPath,
    setCvPublic,
    setCvPublicMany,
    type CvOptions,
} from '@/lib/cv-data';
import { importCvArchive } from '@/lib/cv-import';
import { normaliseLang } from '@/lib/lang-shared';
import { removeUpload, storeDocument, storeUpload } from '@/lib/media-store';
import { getSettings, PORTFOLIO_TAG } from '@/lib/portfolio-data';
import { getExperience, getProjects, getCredentials } from '@/lib/site-data';
import { readSettings } from '@/lib/site-settings';

// Keş teqi saytın oxuma qatı ilə EYNİDİR və bu şərtdir: saytın CV bölməsi
// aktiv versiyanı oxuyur, yəni versiya dəyişəndə həmin səhifələrin keşi də
// ləğv olunmalıdır. Ayrı teq işlətsək, paneldə seçilən versiya saytda bir saat
// sonra görünərdi — "bəzən işləyir" sinfindən bir qüsur.

function readOptions(formData: FormData): CvOptions {
    return {
        ...DEFAULT_OPTIONS,
        mode: normaliseMode(formData.get('mode')),
        itemIds: formData.getAll('items').map((v) => String(v)),
        includeSkills: formData.get('includeSkills') === 'on',
        skillLimit: Math.min(60, Math.max(0, Number(formData.get('skillLimit') ?? 18) || 0)),
        showTags: formData.get('showTags') === 'on',
        showLinks: formData.get('showLinks') === 'on',
        showScores: formData.get('showScores') === 'on',
        summary: String(formData.get('summary') ?? ''),
    };
}

/**
 * Yeni versiya yaradır.
 *
 * Məzmun BURADA, yaradılma anında oxunur və `snapshot`-a yazılır. Sonrakı
 * redaktələr bu versiyaya təsir etmir — səbəb `0004_cv.sql`-in başındadır.
 */
export async function createCvVersionAction(formData: FormData): Promise<void> {
    await requireSession();

    let id: number;
    try {
        const label = requireText(formData.get('label'), 'Ad');
        const lang = normaliseLang(String(formData.get('lang') ?? 'en'));
        const options = readOptions(formData);

        if (options.itemIds.length === 0) {
            throw new AdminError('Ən azı bir element seçilməlidir — boş CV yaradılmır.');
        }

        const [projects, experience, credentials, rawSettings] = await Promise.all([
            // CV-nin dilində — AZ versiya AZ tərcümələri götürür, olmayan
            // yerdə ingiliscə qalır.
            getProjects(lang),
            getExperience(lang),
            getCredentials(lang),
            getSettings(),
        ]);

        const settings = readSettings(rawSettings);
        const items = [...experience, ...projects, ...credentials.items];

        // Bacarıqlar `buildSnapshot`-un içində, SEÇİLMİŞ elementlərdən sayılır.
        // Qlobal sayğac (`getSkillMatrix`) burada səhv cavab verirdi — səbəbi
        // `cv-data.ts`-dəki `skillsFrom` şərhindədir.
        const snapshot = buildSnapshot(
            items,
            {
                name: 'Humbat Jamalov',
                role: lang === 'az' ? 'Full Stack mühəndis və tədqiqatçı' : 'Full Stack Engineer & Researcher',
                email: settings.socials.email,
                github: settings.socials.github,
                linkedin: settings.socials.linkedin,
            },
            options,
            lang,
        );

        // ⚠️ TƏZƏ VERSİYA ARXİVDƏ GÖRÜNƏN YARADILIR — 2026-09-23-də dəyişdi.
        //
        // Əvvəl `is_public` defolt `false` idi. Nəticəsi: sahib «Yarat»
        // basırdı, versiya yaranırdı, saytda isə HEÇ NƏ dəyişmirdi — çünki
        // görünməsi üçün ayrıca səhifədə ikinci bir düymə lazım idi. Sahibin
        // sözü: «generasiya etmek olmalidi alinmalidi fso her generasiya
        // olunanda dusecek ora».
        //
        // Qutu formadadır və söndürülə bilər (qaralama üçün); defolt isə
        // «görünsün»dür, çünki sahibin gözlədiyi davranış budur.
        //
        // `is_active` DEFOLT DƏYİŞMİR: o, «hər dildə BİR əsas CV» deməkdir və
        // avtomatik dəyişsəydi, hər generasiya ana səhifədəki CV-ni səssizcə
        // əvəz edərdi.
        id = await insertCvVersion({
            label, lang, options, snapshot,
            isPublic: formData.get('publish') !== 'off',
        });
    } catch (err) {
        redirect(`/admin/cv?error=${encodeURIComponent(describeDbError(err))}`);
    }

    redirect(`/admin/cv/${id}`);
}

export async function activateCvVersionAction(formData: FormData): Promise<void> {
    await requireSession();

    const id = Number(formData.get('id'));
    if (!Number.isFinite(id)) return;

    await activateCvVersion(id);
    // Sayt aktiv versiyanı göstərir — keş dərhal ləğv olunmalıdır.
    updateTag(PORTFOLIO_TAG);

    redirect(`/admin/cv/${id}?saved=1`);
}

export async function deactivateCvVersionAction(formData: FormData): Promise<void> {
    await requireSession();

    const id = Number(formData.get('id'));
    if (!Number.isFinite(id)) return;

    await deactivateCvVersion(id);
    updateTag(PORTFOLIO_TAG);

    redirect(`/admin/cv/${id}?saved=1`);
}

export async function deleteCvVersionAction(formData: FormData): Promise<void> {
    await requireSession();

    const id = Number(formData.get('id'));
    if (!Number.isFinite(id)) return;

    // Əvvəlcə fayl, sonra sətir DEYİL — tərsi. Sətir getdisə fayl sahibsiz
    // qalır və bu görünmür; fayl getsə və sətir qalsa, sayt sınıq link
    // göstərər. `media` cədvəlindəki silmə də eyni sıradadır.
    const version = await getCvVersion(id);
    await deleteCvVersion(id);
    await removeUpload(version?.pdf_path ?? null);

    updateTag(PORTFOLIO_TAG);
    redirect('/admin/cv');
}

/**
 * Brauzerdən çap edilmiş PDF-i versiyaya bağlayır.
 *
 * ⚠️ BU ARTIQ MƏCBURİ DEYİL və mənası 2026-09-23-də dəyişdi. PDF-i indi
 * brauzer çap edir (`/cv/<id>`), Word-ü server qurur. Yükləmə ƏVƏZLƏMƏ
 * imkanı kimi qalır: sahib bir CV-ni Word-də əl ilə düzəltmək və ya çapdan
 * çıxan PDF-i versiyaya bağlamaq istəsə, faylı buraya qoyur və sayt
 * generasiya edilənin yerinə onu verir (`route.ts`-də `stored` yoxlaması
 * birincidir).
 */
export async function attachCvPdfAction(formData: FormData): Promise<void> {
    await requireSession();

    const id = Number(formData.get('id'));
    if (!Number.isFinite(id)) return;

    try {
        const file = formData.get('pdf');
        if (!(file instanceof File) || file.size === 0) {
            throw new AdminError('Fayl seçilməyib.');
        }
        if (file.type !== 'application/pdf') {
            throw new AdminError('Yalnız PDF qəbul olunur.');
        }

        const previous = (await getCvVersion(id))?.pdf_path ?? null;

        // `storeUpload` faylı element id-si altında qruplaşdırır; CV üçün
        // id kimi `cv-<id>` işlənir, yəni anbarda yerləri qarışmır.
        const stored = await storeUpload(`cv-${id}`, file);
        await setCvPdfPath(id, stored.storagePath);

        // Köhnə fayl YENİSİ YAZILDIQDAN SONRA silinir. Tərsi olsa və yükləmə
        // yarıda qalsa, versiya heç bir fayla sahib olmazdı.
        await removeUpload(previous);

        updateTag(PORTFOLIO_TAG);
    } catch (err) {
        redirect(`/admin/cv/${id}?error=${encodeURIComponent(describeDbError(err))}`);
    }

    redirect(`/admin/cv/${id}?saved=1`);
}

export async function removeCvPdfAction(formData: FormData): Promise<void> {
    await requireSession();

    const id = Number(formData.get('id'));
    if (!Number.isFinite(id)) return;

    const version = await getCvVersion(id);
    await setCvPdfPath(id, null);
    await removeUpload(version?.pdf_path ?? null);

    updateTag(PORTFOLIO_TAG);
    redirect(`/admin/cv/${id}?saved=1`);
}

/** Word variantını əl ilə yükləmək — PDF ilə eyni məntiq. */
export async function attachCvDocxAction(formData: FormData): Promise<void> {
    await requireSession();

    const id = Number(formData.get('id'));
    if (!Number.isFinite(id)) return;

    try {
        const file = formData.get('docx');
        if (!(file instanceof File) || file.size === 0) {
            throw new AdminError('Fayl seçilməyib.');
        }

        // ⚠️ `storeUpload`-un ağ siyahısında DOCX YOXDUR və olmamalıdır da: o
        // siyahı saytda GÖSTƏRİLƏN media üçündür. Word faylı yalnız yüklənir,
        // ona görə `storeDocument` işlənir və növ burada yoxlanılır.
        const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        if (file.type !== DOCX) {
            throw new AdminError('Yalnız .docx qəbul olunur.');
        }

        const previous = (await getCvVersion(id))?.docx_path ?? null;
        const stored = await storeDocument(`cv-${id}`, file);
        await setCvDocxPath(id, stored);
        await removeUpload(previous);

        updateTag(PORTFOLIO_TAG);
    } catch (err) {
        redirect(`/admin/cv/${id}?error=${encodeURIComponent(describeDbError(err))}`);
    }

    redirect(`/admin/cv/${id}?saved=1`);
}

export async function removeCvDocxAction(formData: FormData): Promise<void> {
    await requireSession();

    const id = Number(formData.get('id'));
    if (!Number.isFinite(id)) return;

    const version = await getCvVersion(id);
    await setCvDocxPath(id, null);
    await removeUpload(version?.docx_path ?? null);

    updateTag(PORTFOLIO_TAG);
    redirect(`/admin/cv/${id}?saved=1`);
}

/**
 * Arxivdə (`/cv`) görünmə.
 *
 * `is_active`-dən AYRIDIR: aktiv olan CV ana səhifədəki düymənin hədəfidir,
 * arxivdə görünən isə istənilən sayda ola bilər. İkisini bir düymə etsək,
 * sahib "on CV göstər, birini əsas say" deyə bilməzdi.
 */
export async function toggleCvPublicAction(formData: FormData): Promise<void> {
    await requireSession();

    const id = Number(formData.get('id'));
    if (!Number.isFinite(id)) return;

    await setCvPublic(id, formData.get('value') === '1');

    updateTag(PORTFOLIO_TAG);
    redirect(`/admin/cv/${id}?saved=1`);
}

/**
 * Arxivdə görünməni bir neçə sətir üçün birdən dəyişir.
 *
 * Səbəb `cv-data.ts`-dəki `setCvPublicMany` şərhindədir: idxaldan sonra 16 CV
 * gizli qalır və onları tək-tək açmaq 16 səhifə gəzmək deməkdir.
 */
export async function bulkCvPublicAction(formData: FormData): Promise<void> {
    await requireSession();

    const ids = formData.getAll('ids')
        .map((v) => Number(v))
        .filter((n) => Number.isInteger(n) && n > 0);

    const show = formData.get('value') === '1';

    let message: string;
    try {
        if (ids.length === 0) throw new AdminError('Heç bir CV seçilməyib.');
        const changed = await setCvPublicMany(ids, show);
        message = show
            ? `${changed} CV arxivdə göstərilir`
            : `${changed} CV arxivdən götürüldü`;
        updateTag(PORTFOLIO_TAG);
    } catch (err) {
        redirect(`/admin/cv?error=${encodeURIComponent(describeDbError(err))}`);
    }

    redirect(`/admin/cv?imported=${encodeURIComponent(message)}`);
}

/**
 * `db/cv-archive.json`-dakı hazır CV-ləri bazaya salır.
 *
 * ---------------------------------------------------------------------------
 * NİYƏ DÜYMƏ, NİYƏ HOSTDA ƏMR
 * ---------------------------------------------------------------------------
 *
 * Əvvəl bu iş `scripts/import-cvs.mjs` idi: deploy-dan sonra hostda əl ilə
 * işlədilməli idi. 2026-09-22-də nəticə ölçüldü — deploy getdi, əmr
 * işlədilmədi və paneldə bir dənə də CV görünmədi. Sahibin sözü: «bckde cv
 * lerimi demisdim qoyasan orda hec biri yox idi».
 *
 * Sahibin gördüyü yeganə idarə səthi paneldir; oradan görünməyən addım,
 * olmayan addımdır. Ona görə skript silindi və iş bura köçdü.
 *
 * Fayllar image-in içindədir (`public/cv/`), yəni bu əməliyyat şəbəkəyə
 * çıxmır — yalnız manifesti oxuyub sətir yazır.
 */
export async function importCvArchiveAction(formData: FormData): Promise<void> {
    await requireSession();

    let message: string;
    try {
        const dryRun = formData.get('dry') === '1';
        const result = await importCvArchive(dryRun);

        if (result.total === 0) {
            throw new AdminError('Manifest boşdur və ya tapılmadı (`db/cv-archive.json`).');
        }

        // Fayl çatışmazlığı XƏTADIR, xəbərdarlıq deyil: olmayan fayla istinad
        // edən sətir saytda adı görünən, amma açılmayan CV deməkdir.
        if (result.missing.length > 0) {
            throw new AdminError(
                `public/ altında ${result.missing.length} fayl yoxdur, heç nə yazılmadı: `
                + result.missing.slice(0, 3).join(', ')
                + (result.missing.length > 3 ? ' …' : ''),
            );
        }

        message = dryRun
            ? `Yoxlama: ${result.total} CV, bütün fayllar yerindədir. Bazaya toxunulmadı.`
            : `${result.total} CV: ${result.inserted} yeni, ${result.updated} yeniləndi`
              + (result.activated.length > 0 ? `, aktiv: #${result.activated.join(', #')}` : '');

        if (!dryRun) updateTag(PORTFOLIO_TAG);
    } catch (err) {
        redirect(`/admin/cv?error=${encodeURIComponent(describeDbError(err))}`);
    }

    redirect(`/admin/cv?imported=${encodeURIComponent(message)}`);
}
