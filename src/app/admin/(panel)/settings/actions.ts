'use server';

import { redirect } from 'next/navigation';

import {
    AdminError,
    deleteSetting,
    describeDbError,
    requireText,
    setSetting,
} from '@/lib/admin-data';
import { requireSession } from '@/lib/auth';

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
        await setSetting('socials', collect(formData, ['github', 'linkedin', 'email']));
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
