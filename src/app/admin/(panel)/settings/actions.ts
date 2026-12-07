'use server';

import { redirect } from 'next/navigation';

import {
    AdminError,
    deleteSetting,
    describeDbError,
    listSettings,
    requireText,
    setSetting,
} from '@/lib/admin-data';
import { requireSession } from '@/lib/auth';
import { removeUpload, storeUpload } from '@/lib/media-store';
import { readSettings } from '@/lib/site-settings';

export async function saveSettingAction(formData: FormData): Promise<void> {
    await requireSession();

    try {
        const key = requireText(formData.get('key'), 'Açar');
        const raw = String(formData.get('value') ?? '').trim();

        // Sütun `jsonb`-dir, yəni dəyər İSTƏNİLƏN JSON ola bilər: massiv
        // (sosial linklər), obyekt (CV konfiqurasiyası) və ya sadə sətir.
        // Ona görə burada `parseDetails` işlənmir — o, obyekt tələb edir.
        let value: unknown;
        try {
            value = JSON.parse(raw === '' ? 'null' : raw);
        } catch (err) {
            throw new AdminError(`Dəyər düzgün JSON deyil: ${(err as Error).message}`);
        }

        await setSetting(key, value);
    } catch (err) {
        redirect(`/admin/settings?error=${encodeURIComponent(describeDbError(err))}`);
    }

    redirect('/admin/settings?saved=1');
}

export async function deleteSettingAction(formData: FormData): Promise<void> {
    await requireSession();

    const key = String(formData.get('key') ?? '');
    if (!key) return;

    await deleteSetting(key);
    redirect('/admin/settings');
}

// --- tanınan açarlar üçün struktur formalar -----------------------------------
//
// NİYƏ AYRICA ACTION
//
// `saveSettingAction` xam JSON qəbul edir və bu, HƏR açar üçün yeganə yol idi.
// Nəticədə sosial linki dəyişmək üçün paneldə belə bir mətn yazmaq lazım
// gəlirdi:
//
//     {"github": "https://github.com/…", "email": "…"}
//
// Bir dırnaq unutmaq "Dəyər düzgün JSON deyil" xətası verir, və bu, saytda ən
// tez-tez dəyişdirilən iki parametrdir. Formanın özü JSON-u qurursa, səhv
// etmək mümkün deyil.
//
// Xam JSON redaktoru SİLİNMİR — naməlum açarlar üçün o hələ də lazımdır.

/** Boş sahələr obyektə DÜŞMÜR — silinmiş link saytda düymə göstərməməlidir. */
function collect(formData: FormData, names: string[]): Record<string, string> {
    const out: Record<string, string> = {};
    for (const name of names) {
        const value = String(formData.get(name) ?? '').trim();
        if (value !== '') out[name] = value;
    }
    return out;
}

export async function saveSocialsAction(formData: FormData): Promise<void> {
    await requireSession();

    try {
        // ⚠️ Formada OLMAYAN açar burada itir: `setSetting` bütün obyekti əvəz
        // edir. 0013 `scholar` açarını bazaya yazanda forma onu tanımırdı və
        // ilk «Yaz» onu silərdi — ona görə hər profil sahəsi bu siyahıdadır.
        await setSetting('socials', collect(formData, ['github', 'linkedin', 'email', 'scholar', 'orcid', 'researchgate']));
    } catch (err) {
        redirect(`/admin/settings?error=${encodeURIComponent(describeDbError(err))}`);
    }

    redirect('/admin/settings?saved=1');
}

export async function saveCvAction(formData: FormData): Promise<void> {
    await requireSession();

    try {
        await setSetting('cv', collect(formData, ['en', 'az']));
    } catch (err) {
        redirect(`/admin/settings?error=${encodeURIComponent(describeDbError(err))}`);
    }

    redirect('/admin/settings?saved=1');
}

// --- portret ------------------------------------------------------------------
//
// Şəkil FAYLDIR, yəni digər parametrlərdən fərqli olaraq iki yerə toxunur:
// media anbarı (fayl) və `settings` (yol). Sıra vacibdir və aşağıda izah olunub.

export async function saveProfileAction(formData: FormData): Promise<void> {
    await requireSession();

    try {
        const alt = String(formData.get('alt') ?? '').trim();
        const file = formData.get('photo');

        const current = readSettings(
            Object.fromEntries((await listSettings()).map((r) => [r.key, r.value])),
        ).profile;

        // Fayl seçilməyibsə bu, YALNIZ alt mətnin yenilənməsidir. Boş `<input
        // type="file">` FormData-ya sıfır ölçülü fayl kimi gəlir — `size`
        // yoxlanılmasa, hər "yaz" düyməsi şəkli silərdi.
        const uploaded = file instanceof File && file.size > 0
            ? await storeUpload('profile', file)
            : null;

        const photo = uploaded?.storagePath ?? current.photo;

        const value: Record<string, string> = {};
        if (photo) value.photo = photo;
        if (alt) value.alt = alt;

        await setSetting('profile', value);

        // Köhnə fayl YENİ YOL BAZAYA DÜŞƏNDƏN SONRA silinir. Tərsi olsaydı və
        // yazma yarıda qalsaydı, sayt mövcud olmayan fayla istinad edərdi.
        if (uploaded && current.photo && current.photo !== uploaded.storagePath) {
            await removeUpload(current.photo);
        }
    } catch (err) {
        redirect(`/admin/settings?error=${encodeURIComponent(describeDbError(err))}`);
    }

    redirect('/admin/settings?saved=1');
}

export async function removeProfilePhotoAction(): Promise<void> {
    await requireSession();

    const current = readSettings(
        Object.fromEntries((await listSettings()).map((r) => [r.key, r.value])),
    ).profile;

    // Əvvəl baza, sonra fayl — yuxarıdakı ilə eyni səbəb.
    const { photo, ...rest } = current;
    await setSetting('profile', rest);
    await removeUpload(photo ?? null);

    redirect('/admin/settings?saved=1');
}
