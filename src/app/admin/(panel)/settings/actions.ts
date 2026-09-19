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
