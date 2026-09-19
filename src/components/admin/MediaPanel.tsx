'use client';

import { useActionState } from 'react';

import type { MediaRow } from '@/lib/admin-data';

import type { FormState } from '@/app/admin/(panel)/items/actions';
import {
    addMediaLinkAction,
    deleteMediaAction,
    updateMediaAction,
    uploadMediaAction,
} from '@/app/admin/(panel)/items/actions';

const KIND_LABELS: Record<string, string> = {
    pdf: 'PDF',
    image: 'Şəkil',
    video: 'Video',
    url: 'Link',
};

// Media sətrinin hədəfi: ya diskdəki fayl, ya xarici link — ikisi birdən yox.
// Qayda bazada CHECK ilə bərkidilib; burada sadəcə göstərilir.
function target(row: MediaRow): string {
    return row.storage_path ? `/${row.storage_path}` : (row.external_url ?? '');
}

export default function MediaPanel({ itemId, media }: { itemId: string; media: MediaRow[] }) {
    const [uploadState, uploadFormAction, uploading] = useActionState(uploadMediaAction, { error: null } as FormState);
    const [linkState, linkFormAction, linking] = useActionState(addMediaLinkAction, { error: null } as FormState);

    return (
        <div className="adm-card space-y-5">
            <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">Media</h2>
                <span className="text-xs text-text-secondary">{media.length} sətir</span>
            </div>

            {media.length > 0 && (
                <table className="adm-table">
                    <thead>
                        <tr>
                            <th className="w-20">Növ</th>
                            <th>Başlıq və hədəf</th>
                            <th className="w-20">Sıra</th>
                            <th className="w-24"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {media.map((row) => (
                            <tr key={row.id}>
                                <td>
                                    <span className="adm-badge">{KIND_LABELS[row.kind] ?? row.kind}</span>
                                </td>
                                <td>
                                    {/* Başlıq və sıra sətrin öz kiçik formasındadır —
                                        bir sətri dəyişmək bütün səhifəni göndərməməlidir. */}
                                    <form action={updateMediaAction} className="flex items-center gap-2">
                                        <input type="hidden" name="media_id" value={row.id} />
                                        <input
                                            name="title" className="adm-input h-8 py-1 text-xs"
                                            defaultValue={row.title ?? ''} placeholder="başlıqsız"
                                        />
                                        <input
                                            name="sort_index" className="adm-input h-8 w-16 py-1 text-xs"
                                            defaultValue={row.sort_index}
                                        />
                                        <button type="submit" className="adm-btn px-2 py-1 text-xs">
                                            yaz
                                        </button>
                                    </form>
                                    <a
                                        href={target(row)} target="_blank" rel="noreferrer"
                                        className="mt-1 block truncate text-xs text-text-secondary hover:text-accent"
                                    >
                                        {target(row)}
                                    </a>
                                </td>
                                <td className="text-text-secondary">{row.sort_index}</td>
                                <td>
                                    <form action={deleteMediaAction}>
                                        <input type="hidden" name="media_id" value={row.id} />
                                        <button type="submit" className="adm-btn adm-btn-danger px-2 py-1 text-xs">
                                            sil
                                        </button>
                                    </form>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}

            <div className="grid gap-5 md:grid-cols-2">
                <form action={uploadFormAction} className="space-y-2 rounded-md border border-border p-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                        Fayl yüklə
                    </h3>
                    <input type="hidden" name="item_id" value={itemId} />

                    {uploadState.error && (
                        <p className="text-xs text-red-300">{uploadState.error}</p>
                    )}

                    <input
                        type="file" name="file" required
                        accept="application/pdf,image/png,image/jpeg,image/webp,image/gif,image/avif,video/mp4,video/webm"
                        className="block w-full text-xs text-text-secondary file:mr-3 file:rounded file:border file:border-border file:bg-surface file:px-2 file:py-1 file:text-xs file:text-text-primary"
                    />
                    <input name="title" className="adm-input" placeholder="başlıq (istəyə bağlı)" />

                    <button type="submit" className="adm-btn adm-btn-primary w-full" disabled={uploading}>
                        {uploading ? 'Yüklənir…' : 'Yüklə'}
                    </button>
                    <p className="text-xs text-text-secondary">
                        Hədd 16 MB. Növ fayldan özü müəyyən olunur. Böyük video link kimi əlavə edilməlidir —
                        29.5 MB-lıq demo faylı heç bir ziyarətçiyə göndərilməməlidir.
                    </p>
                </form>

                <form action={linkFormAction} className="space-y-2 rounded-md border border-border p-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                        Xarici link
                    </h3>
                    <input type="hidden" name="item_id" value={itemId} />

                    {linkState.error && (
                        <p className="text-xs text-red-300">{linkState.error}</p>
                    )}

                    <select name="kind" className="adm-select" defaultValue="url">
                        <option value="url">Link</option>
                        <option value="image">Şəkil</option>
                        <option value="video">Video</option>
                        <option value="pdf">PDF</option>
                    </select>
                    <input name="external_url" className="adm-input" placeholder="https://…" required />
                    <input name="title" className="adm-input" placeholder="başlıq (istəyə bağlı)" />

                    <button type="submit" className="adm-btn w-full" disabled={linking}>
                        {linking ? 'Əlavə olunur…' : 'Əlavə et'}
                    </button>
                    <p className="text-xs text-text-secondary">
                        GitHub <code>blob/</code> linki avtomatik <code>raw.githubusercontent.com</code>-a
                        çevrilir — <code>blob/</code> ünvanı şəkil yox, HTML səhifəsi qaytarır.
                    </p>
                </form>
            </div>
        </div>
    );
}
