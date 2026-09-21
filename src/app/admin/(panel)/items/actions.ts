'use server';

import { redirect } from 'next/navigation';

import {
    addMedia,
    AdminError,
    createItem,
    deleteItem,
    deleteMedia,
    describeDbError,
    ITEM_TYPES,
    type ItemInput,
    type ItemType,
    type Lang,
    LANGS,
    optionalInt,
    optionalText,
    parseDetails,
    requireSlug,
    requireText,
    MEDIA_KINDS,
    type MediaKind,
    setItemPublished,
    updateItem,
    updateMedia,
} from '@/lib/admin-data';
import { requireSession } from '@/lib/auth';
import { removeUpload, storeUpload } from '@/lib/media-store';

export interface FormState {
    error: string | null;
}

// Formadan gələn dəyərləri `ItemInput`-a çevirir. Yoxlama burada bitir: bu
// funksiyadan sonra data qatına yalnız düzgün formalı dəyər gedir.
function readItemForm(formData: FormData): ItemInput {
    const type = String(formData.get('type') ?? '');
    if (!(ITEM_TYPES as readonly string[]).includes(type)) {
        throw new AdminError('Növ seçilməyib.');
    }

    const translations = {} as ItemInput['translations'];
    for (const lang of LANGS) {
        translations[lang as Lang] = {
            title: optionalText(formData.get(`t_${lang}_title`)),
            description: optionalText(formData.get(`t_${lang}_description`)),
        };
    }

    return {
        id: requireSlug(String(formData.get('id') ?? '')),
        type: type as ItemType,
        subtype: optionalText(formData.get('subtype')),
        title: requireText(formData.get('title'), 'Başlıq'),
        summary: optionalText(formData.get('summary')),
        description: optionalText(formData.get('description')),
        dateYear: optionalInt(formData.get('date_year'), 'İl'),
        dateMonth: optionalInt(formData.get('date_month'), 'Ay'),
        dateDay: optionalInt(formData.get('date_day'), 'Gün'),
        published: formData.get('published') === 'on',
        featured: formData.get('featured') === 'on',
        sortIndex: optionalInt(formData.get('sort_index'), 'Sıra') ?? 0,
        details: parseDetails(formData.get('details')),
        legacyFolder: optionalText(formData.get('legacy_folder')),
        // `getAll` işarələnmiş bütün checkbox-ları verir. Heç biri
        // işarələnməyibsə boş massivdir və bu, "teqləri sil" deməkdir.
        tagIds: formData.getAll('tags').map((v) => String(v)),
        translations,
    };
}

/**
 * Yeni element yaradır və ya mövcudunu yeniləyir.
 *
 * `useActionState` ilə işləyir: uğursuzluqda səhv mətni qaytarılır və forma
 * yazılanları saxlayır. Uğurda `redirect` atılır — ona görə o, `try` blokunun
 * XARİCİNDƏDİR: `redirect()` xüsusi bir istisna atır və onu `catch` tutsaydı,
 * uğurlu yadda saxlama "baza səhvi" kimi görünərdi.
 */
export async function saveItemAction(_prev: FormState, formData: FormData): Promise<FormState> {
    await requireSession();

    let target: string;
    try {
        const input = readItemForm(formData);
        const currentId = optionalText(formData.get('current_id'));

        if (currentId) await updateItem(currentId, input);
        else await createItem(input);

        target = `/admin/items/${input.id}?saved=1`;
    } catch (err) {
        return { error: describeDbError(err) };
    }

    redirect(target);
}

export async function deleteItemAction(formData: FormData): Promise<void> {
    await requireSession();

    const id = String(formData.get('id') ?? '');
    if (!id) return;

    await deleteItem(id);
    redirect('/admin/items?deleted=' + encodeURIComponent(id));
}

/** Siyahıdakı "dərc/qaralama" düyməsi. Redaktə formasını açmadan işləyir. */
export async function togglePublishedAction(formData: FormData): Promise<void> {
    await requireSession();

    const id = String(formData.get('id') ?? '');
    if (!id) return;

    await setItemPublished(id, formData.get('published') === '1');
}

// --- media ------------------------------------------------------------------

/** Fayl yükləyir və elementə media sətri kimi bağlayır. */
export async function uploadMediaAction(_prev: FormState, formData: FormData): Promise<FormState> {
    await requireSession();

    let target: string;
    try {
        const itemId = requireSlug(String(formData.get('item_id') ?? ''), 'element');
        const file = formData.get('file');
        if (!(file instanceof File)) throw new AdminError('Fayl seçilməyib.');

        const stored = await storeUpload(itemId, file);

        await addMedia({
            itemId,
            kind: stored.kind,
            title: optionalText(formData.get('title')),
            storagePath: stored.storagePath,
            externalUrl: null,
        });

        target = `/admin/items/${itemId}?saved=1`;
    } catch (err) {
        return { error: describeDbError(err) };
    }

    redirect(target);
}

// github.com/<o>/<r>/blob/<ref>/<yol>  ->  raw.githubusercontent.com/<o>/<r>/<ref>/<yol>
//
// Eyni çevirmə idxal skriptində də var və səbəbi ölçülüb: `blob/` ünvanı 200
// qaytarır, amma `text/html` — GitHub-ın səhifəsidir, şəkil deyil. Mənbə
// datasındakı dörd şəkil bu səbəbdən saytda HEÇ VAXT görünməyib. Paneldən
// əlavə edilən link də eyni tələyə düşərdi, ona görə burada da düzəldilir.
function rewriteGithubBlob(url: string): string {
    const m = /^https:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/(.+)$/.exec(url);
    return m ? `https://raw.githubusercontent.com/${m[1]}/${m[2]}/${m[3]}` : url;
}

/** Xarici link əlavə edir — böyük video və ya LinkedIn postu kimi şeylər üçün. */
export async function addMediaLinkAction(_prev: FormState, formData: FormData): Promise<FormState> {
    await requireSession();

    let target: string;
    try {
        const itemId = requireSlug(String(formData.get('item_id') ?? ''), 'element');
        const kind = String(formData.get('kind') ?? '');
        if (!(MEDIA_KINDS as readonly string[]).includes(kind)) {
            throw new AdminError('Media növü seçilməyib.');
        }

        const raw = requireText(formData.get('external_url'), 'Link');
        let parsed: URL;
        try {
            parsed = new URL(raw);
        } catch {
            throw new AdminError('Link tam ünvan olmalıdır: https://…');
        }
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
            throw new AdminError('Yalnız http/https linkləri olar.');
        }

        await addMedia({
            itemId,
            kind: kind as MediaKind,
            title: optionalText(formData.get('title')),
            storagePath: null,
            externalUrl: rewriteGithubBlob(parsed.toString()),
        });

        target = `/admin/items/${itemId}?saved=1`;
    } catch (err) {
        return { error: describeDbError(err) };
    }

    redirect(target);
}

export async function updateMediaAction(formData: FormData): Promise<void> {
    await requireSession();

    const id = String(formData.get('media_id') ?? '');
    if (!id) return;

    await updateMedia(id, {
        title: optionalText(formData.get('title')),
        sortIndex: optionalInt(formData.get('sort_index'), 'Sıra') ?? 0,
    });
}

export async function deleteMediaAction(formData: FormData): Promise<void> {
    await requireSession();

    const id = String(formData.get('media_id') ?? '');
    if (!id) return;

    // Əvvəlcə baza sətri, sonra fayl. Tərsi olsaydı və silmə yarıda qalsaydı,
    // bazada mövcud olmayan fayla istinad edən sətir qalardı — yəni saytda
    // sınıq şəkil. Bu sıra ilə ən pis hal sahibsiz fayldır, o isə görünmür.
    const row = await deleteMedia(id);
    await removeUpload(row?.storage_path ?? null);
}
