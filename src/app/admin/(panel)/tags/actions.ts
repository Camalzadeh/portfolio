'use server';

import { redirect } from 'next/navigation';

import {
    AdminError,
    deleteCategory,
    deleteTag,
    describeDbError,
    moveTags,
    optionalInt,
    optionalText,
    requireSlug,
    requireText,
    upsertCategory,
    upsertTag,
} from '@/lib/admin-data';
import { requireSession } from '@/lib/auth';

export interface FormState {
    error: string | null;
}

// Səhv mesajı URL-ə yazılır, `useActionState`-ə yox: bu səhifədəki formalar
// kiçikdir (bir sətir, dörd sahə), yəni səhv olanda yenidən yazılası çox şey
// yoxdur. Element formasında qərar başqadır və səbəbi orada yazılıb.
function fail(err: unknown, back: string): never {
    redirect(`${back}?error=${encodeURIComponent(describeDbError(err))}`);
}

export async function saveTagAction(formData: FormData): Promise<void> {
    await requireSession();

    const back = String(formData.get('back') ?? '/admin/tags');

    try {
        const currentId = optionalText(formData.get('current_id'));
        await upsertTag(currentId, {
            id: requireSlug(String(formData.get('id') ?? '')),
            name: requireText(formData.get('name'), 'Ad'),
            categoryId: requireText(formData.get('category_id'), 'Kateqoriya'),
            iconPath: optionalText(formData.get('icon_path')),
        });
    } catch (err) {
        fail(err, back);
    }

    redirect(back);
}

/**
 * Seçilmiş teqləri bir kateqoriyaya köçürür.
 *
 * Bu, panelin ən çox işlənəcək düyməsidir: idxaldan sonra 45 teq
 * `uncategorized`-dədir və onları bir-bir açıb redaktə etmək qırx beş
 * səhifə yükləməsi deməkdir.
 */
export async function moveTagsAction(formData: FormData): Promise<void> {
    await requireSession();

    const back = String(formData.get('back') ?? '/admin/tags');

    try {
        const ids = formData.getAll('tags').map((v) => String(v));
        const categoryId = requireText(formData.get('category_id'), 'Kateqoriya');
        await moveTags(ids, categoryId);
    } catch (err) {
        fail(err, back);
    }

    redirect(back);
}

export async function deleteTagAction(formData: FormData): Promise<void> {
    await requireSession();

    const id = String(formData.get('id') ?? '');
    if (!id) return;

    try {
        await deleteTag(id);
    } catch (err) {
        fail(err, '/admin/tags');
    }

    redirect('/admin/tags');
}

export async function saveCategoryAction(formData: FormData): Promise<void> {
    await requireSession();

    try {
        const currentId = optionalText(formData.get('current_id'));
        await upsertCategory(currentId, {
            id: requireSlug(String(formData.get('id') ?? '')),
            name: requireText(formData.get('name'), 'Ad'),
            icon: optionalText(formData.get('icon')),
            color: optionalText(formData.get('color')),
            sortIndex: optionalInt(formData.get('sort_index'), 'Sıra') ?? 0,
        });
    } catch (err) {
        fail(err, '/admin/tags');
    }

    redirect('/admin/tags');
}

export async function deleteCategoryAction(formData: FormData): Promise<void> {
    await requireSession();

    const id = String(formData.get('id') ?? '');
    if (!id) throw new AdminError('Kateqoriya seçilməyib.');

    try {
        await deleteCategory(id);
    } catch (err) {
        fail(err, '/admin/tags');
    }

    redirect('/admin/tags');
}
