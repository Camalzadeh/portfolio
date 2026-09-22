// Yüklənən faylların diskdəki anbarı. Bazaya yalnız YOL yazılır, faylın özü
// bura düşür.
//
// Hostda bu qovluq bir volume-dur və onu İKİ konteyner görür: Node yazmaq
// üçün, Caddy isə read-only oxumaq üçün. `/media/*` ünvanını Caddy verir,
// Node yox — 2.7 MB-lıq PDF-i Node-dan ötürmək yaddaş piki yaradır, halbuki
// bu, statik fayl serverinin işidir.
//
// Bazadakı `storage_path` `public/`-ə nisbi köhnə yollarla (`fixed_data/…`)
// eyni formadadır: komponentlər onu `/${path}` kimi render edir. Yeni fayllar
// `media/…` ilə başlayır, yəni köhnə repodakı fayllarla YENİ yüklənənləri
// yolun özünə baxıb ayırmaq mümkündür. Silmə bundan asılıdır.

import { randomBytes } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { AdminError, type MediaKind } from '@/lib/admin-data';

/** Yüklənən faylların yazıldığı kök qovluq. */
export function mediaRoot(): string {
    // Yerli inkişafda mühit dəyişəni olmaya bilər; repo içindəki `data/media`
    // `.gitignore`-dadır, yəni sınaq faylları təsadüfən commit olunmur.
    return process.env.MEDIA_DIR || path.join(process.cwd(), 'data', 'media');
}

/** Bazadakı yolun bu anbara aid olub-olmadığı. Köhnə `fixed_data/…` yolları AİD DEYİL. */
export function isManagedPath(storagePath: string | null): boolean {
    return Boolean(storagePath && storagePath.startsWith('media/'));
}

// Faylın adı URL-in bir hissəsi olur, ona görə kəsilir. Buradakı əsas məqsəd
// gözəllik deyil: `../` və ya absolyut yol keçsə, yazma anbarın xaricinə çıxa
// bilərdi. `path.basename` + ağ siyahı ikisini də bağlayır.
function safeName(original: string): string {
    const base = path.basename(original).toLowerCase();
    const cleaned = base
        .replace(/[^a-z0-9.\-_]+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^[-.]+/, '');
    return cleaned || 'fayl';
}

const MAX_BYTES = 16 * 1024 * 1024;

// Qəbul edilən növlər. Siyahı qısadır və qəsdən: panel bir nəfərindir, amma
// yüklənən fayl saytda İSTƏNİLƏN ziyarətçiyə verilir. `.html` və `.svg`
// siyahıda yoxdur, çünki ikisi də eyni mənbədən icra olunan skript daşıya
// bilər.
const ACCEPTED: Record<string, MediaKind> = {
    'application/pdf': 'pdf',
    'image/png': 'image',
    'image/jpeg': 'image',
    'image/webp': 'image',
    'image/gif': 'image',
    'image/avif': 'image',
    'video/mp4': 'video',
    'video/webm': 'video',
};

export interface StoredFile {
    /** Bazaya yazılan yol: `media/<element>/<fayl>`. */
    storagePath: string;
    kind: MediaKind;
}

/**
 * Faylı anbara yazır və bazaya yazılası yolu qaytarır.
 * Sətri bazaya yazmır — onu çağıran edir.
 */
export async function storeUpload(itemId: string, file: File): Promise<StoredFile> {
    if (!file || file.size === 0) throw new AdminError('Fayl seçilməyib.');

    if (file.size > MAX_BYTES) {
        throw new AdminError(
            `Fayl ${(file.size / 1024 / 1024).toFixed(1)} MB-dır, hədd 16 MB. ` +
            'Böyük videonu yükləmək əvəzinə link kimi əlavə et.',
        );
    }

    const kind = ACCEPTED[file.type];
    if (!kind) {
        throw new AdminError(
            `Bu növ qəbul edilmir: ${file.type || 'naməlum'}. ` +
            'PDF, PNG/JPEG/WebP/GIF/AVIF və MP4/WebM olar.',
        );
    }

    return { storagePath: await persist(itemId, file), kind };
}

/**
 * Faylı diskə yazır və bazaya yazılası yolu qaytarır.
 *
 * `storeUpload`-dan AYRILIB, çünki hər yüklənən fayl `media` cədvəlinin sətri
 * deyil: CV-nin Word variantı birbaşa `cv_versions.docx_path`-a yazılır və
 * onun `MediaKind`-i yoxdur (növlər siyahısı `media` cədvəlinin CHECK
 * məhdudiyyətinə bağlıdır — ora `doc` əlavə etmək miqrasiya tələb edərdi və
 * heç bir şeyi yaxşılaşdırmazdı).
 */
async function persist(itemId: string, file: File): Promise<string> {
    // Qovluq elementin id-si ilə adlanır. Element silinəndə faylları bir
    // yerdə qalır — bu, qəsdəndir: sətir kaskadla gedir, fayl isə qalır və
    // səhvən silinmiş element bərpa oluna bilir.
    const dir = path.join(mediaRoot(), itemId);
    await mkdir(dir, { recursive: true });

    // Ad toqquşması: eyni adlı ikinci fayl birincini ÜSTÜNDƏN YAZARDI və o
    // fayla istinad edən köhnə sətir səssizcə başqa şeyi göstərərdi.
    let name = safeName(file.name);
    const ext = path.extname(name);
    name = `${name.slice(0, name.length - ext.length)}-${randomBytes(3).toString('hex')}${ext}`;

    const bytes = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(dir, name), bytes);

    return `media/${itemId}/${name}`;
}

/** CV-nin Word variantı. Ölçü həddi `storeUpload` ilə eynidir. */
export async function storeDocument(itemId: string, file: File): Promise<string> {
    if (!file || file.size === 0) throw new AdminError('Fayl seçilməyib.');

    if (file.size > MAX_BYTES) {
        throw new AdminError(
            `Fayl ${(file.size / 1024 / 1024).toFixed(1)} MB-dır, hədd 16 MB.`,
        );
    }

    return persist(itemId, file);
}

/**
 * Anbardakı faylı silir. Köhnə repo fayllarına (`fixed_data/…`) TOXUNMUR —
 * onlar image-in bir hissəsidir və panel onları silməməlidir.
 */
export async function removeUpload(storagePath: string | null): Promise<void> {
    if (!isManagedPath(storagePath)) return;

    // `media/` prefiksi kəsilir, qalanı anbarın kökünə nisbidir.
    const relative = storagePath!.slice('media/'.length);
    const target = path.resolve(mediaRoot(), relative);

    // Son yoxlama: həll olunmuş yol anbarın içində qalmalıdır. Yol bazadan
    // gəlir və baza sətri gələcəkdə əl ilə də redaktə oluna bilər.
    const root = path.resolve(mediaRoot());
    if (!target.startsWith(root + path.sep)) return;

    try {
        await unlink(target);
    } catch (err) {
        // Fayl onsuz da yoxdursa bu səhv deyil: məqsəd ona çatmaqdır ki, fayl
        // qalmasın. Başqa səhvlər jurnala düşür, amma silməni dayandırmır —
        // baza sətri artıq getmişdir.
        if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
            console.error('[media-store] fayl silinmədi:', err);
        }
    }
}
