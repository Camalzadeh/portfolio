'use server';

import { redirect } from 'next/navigation';

import {
    AdminError,
    deleteUiTranslation,
    describeDbError,
    optionalText,
    requireText,
    setUiTranslation,
} from '@/lib/admin-data';
import { requireSession } from '@/lib/auth';

export async function saveUiTranslationAction(formData: FormData): Promise<void> {
    await requireSession();

    const back = String(formData.get('back') ?? '/admin/translations');

    try {
        // Açar boşluqsuz olmalıdır, amma slug qaydası burada işləmir: mövcud
        // açarlar `nav.projects` kimi nöqtəli və `heroTitle` kimi camelCase-dir.
        // Onları "düzəltmək" saytın hər `t()` çağırışını sındırardı.
        const key = requireText(formData.get('key'), 'Açar');
        if (/\s/.test(key)) throw new AdminError('Açarda boşluq ola bilməz.');

        await setUiTranslation(key, {
            en: optionalText(formData.get('en')),
            az: optionalText(formData.get('az')),
        });
    } catch (err) {
        redirect(`${back}?error=${encodeURIComponent(describeDbError(err))}`);
    }

    redirect(back);
}

export async function deleteUiTranslationAction(formData: FormData): Promise<void> {
    await requireSession();

    const key = String(formData.get('key') ?? '');
    if (!key) return;

    await deleteUiTranslation(key);
    redirect('/admin/translations');
}
