import DeleteButton from '@/components/admin/DeleteButton';
import { listSettings } from '@/lib/admin-data';
import { requireSession } from '@/lib/auth';

import { deleteSettingAction, saveSettingAction } from './actions';

export default async function SettingsPage({
    searchParams,
}: {
    searchParams: Promise<{ error?: string; saved?: string }>;
}) {
    await requireSession();

    const params = await searchParams;
    const settings = await listSettings();

    return (
        <div className="space-y-6">
            <h1 className="text-xl">Parametrlər</h1>

            {params.error && (
                <p className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                    {params.error}
                </p>
            )}
            {params.saved && (
                <p className="rounded-md border border-accent/30 bg-accent/10 px-3 py-2 text-sm text-accent">
                    Yadda saxlanıldı.
                </p>
            )}

            <p className="rounded-md border border-border bg-surface px-3 py-2 text-sm leading-relaxed text-text-secondary">
                Tək-tək cədvəl açmağa dəyməyən şeylər: sosial linklər, CV konfiqurasiyası, hero mətni.
                Dəyər <code>jsonb</code>-dir, yəni massiv, obyekt və ya sadə dəyər ola bilər —
                sətir yazırsansa dırnaq lazımdır: <code>&quot;mətn&quot;</code>.
            </p>

            <div className="space-y-4">
                {settings.map((row) => (
                    <div key={row.key} className="adm-card space-y-2">
                        <div className="flex items-center justify-between">
                            <code className="text-sm font-semibold">{row.key}</code>
                            <span className="text-xs text-text-secondary">{row.updated_at}</span>
                        </div>

                        <form action={saveSettingAction} className="space-y-2">
                            <input type="hidden" name="key" value={row.key} />
                            <textarea
                                name="value" rows={6} className="adm-textarea"
                                defaultValue={JSON.stringify(row.value, null, 2)}
                            />
                            <div className="flex items-center gap-2">
                                <button type="submit" className="adm-btn adm-btn-primary px-3 py-1.5 text-xs">
                                    yaz
                                </button>
                            </div>
                        </form>

                        <DeleteButton
                            action={deleteSettingAction}
                            name="key"
                            value={row.key}
                            label="sil"
                            confirmText={
                                `"${row.key}" parametri silinsin?\n\n` +
                                'Onu oxuyan komponent dəyərsiz qalacaq.'
                            }
                        />
                    </div>
                ))}
            </div>

            {settings.length === 0 && (
                <p className="text-sm text-text-secondary">Hələ heç bir parametr yoxdur.</p>
            )}

            <form action={saveSettingAction} className="adm-card space-y-2">
                <h2 className="text-sm font-semibold">Yeni parametr</h2>
                <input name="key" placeholder="açar" required className="adm-input" />
                <textarea name="value" rows={4} className="adm-textarea" placeholder='{"nümunə": true}' />
                <button type="submit" className="adm-btn adm-btn-primary">əlavə et</button>
            </form>
        </div>
    );
}
