import Link from 'next/link';

import ItemForm from '@/components/admin/ItemForm';
import { listAllTags, listCategories } from '@/lib/admin-data';
import { requireSession } from '@/lib/auth';

import { saveItemAction } from '../actions';

// `/admin/items/new` statik seqmentdir və `[id]`-dən ÜSTÜNDÜR — Next sabit
// seqmenti dinamikdən əvvəl yoxlayır, ona görə `new` adlı element id-si ilə
// toqquşma olmur. (Belə bir id yaradılsa, redaktəsi yalnız bu route
// vasitəsilə açılmazdı — SLUG kimi `new` sözündən qaçmaq lazımdır.)
export default async function NewItemPage() {
    await requireSession();

    const [tags, categories] = await Promise.all([listAllTags(), listCategories()]);

    return (
        <div className="space-y-5">
            <div className="flex items-center gap-3">
                <Link href="/admin/items" className="text-sm text-text-secondary hover:text-text-primary">
                    ← Elementlər
                </Link>
                <h1 className="text-xl">Yeni element</h1>
            </div>

            <p className="text-sm text-text-secondary">
                Media yalnız element yaradıldıqdan sonra əlavə oluna bilir — fayl elementin
                id-si ilə adlanan qovluğa yazılır.
            </p>

            <ItemForm item={null} tags={tags} categories={categories} action={saveItemAction} />
        </div>
    );
}
