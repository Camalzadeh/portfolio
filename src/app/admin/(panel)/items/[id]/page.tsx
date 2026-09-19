import Link from 'next/link';
import { notFound } from 'next/navigation';

import DeleteButton from '@/components/admin/DeleteButton';
import ItemForm from '@/components/admin/ItemForm';
import MediaPanel from '@/components/admin/MediaPanel';
import { getItem, listAllTags, listCategories, listMedia } from '@/lib/admin-data';
import { requireSession } from '@/lib/auth';

import { deleteItemAction, saveItemAction } from '../actions';

// Elementin saytdakı ünvanı. Üçü üç cürdür və bu, səhifələrin quruluşundan
// gəlir: layihənin öz route-u var, təcrübə və akademik isə siyahı səhifəsində
// sorğu parametri ilə açılır.
function publicPath(type: string, subtype: string | null, id: string): string {
    if (type === 'project') return `/projects/${id}`;
    if (type === 'experience') return `/experience?id=${id}`;
    return `/academic/${subtype ?? 'university'}?id=${id}`;
}

export default async function EditItemPage({
    params,
    searchParams,
}: {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ saved?: string }>;
}) {
    await requireSession();

    const { id } = await params;
    const item = await getItem(id);
    if (!item) notFound();

    const [tags, categories, media] = await Promise.all([
        listAllTags(),
        listCategories(),
        listMedia(id),
    ]);

    const { saved } = await searchParams;

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <Link href="/admin/items" className="text-sm text-text-secondary hover:text-text-primary">
                        ← Elementlər
                    </Link>
                    <h1 className="text-xl">{item.title}</h1>
                    {!item.published && (
                        <span className="adm-badge border-amber-500/40 text-amber-400">qaralama</span>
                    )}
                </div>

                <div className="flex items-center gap-3">
                    <Link
                        href={publicPath(item.type, item.subtype, item.id)}
                        target="_blank"
                        className="text-sm text-text-secondary hover:text-text-primary"
                    >
                        Saytda aç ↗
                    </Link>
                    <DeleteButton
                        action={deleteItemAction}
                        name="id"
                        value={item.id}
                        confirmText={
                            `"${item.title}" silinsin?\n\n` +
                            'Teq bağları, media sətirləri və tərcümələri də silinir. ' +
                            'Yüklənmiş fayllar diskdə qalır.'
                        }
                    />
                </div>
            </div>

            {saved && (
                <p className="rounded-md border border-accent/30 bg-accent/10 px-3 py-2 text-sm text-accent">
                    Yadda saxlanıldı. Saytın keşi təzələndi.
                </p>
            )}

            <ItemForm item={item} tags={tags} categories={categories} action={saveItemAction} />

            <MediaPanel itemId={item.id} media={media} />
        </div>
    );
}
