import Link from 'next/link';

import AdminNav from '@/components/admin/AdminNav';
import { requireSession } from '@/lib/auth';

import { logoutAction } from '../login/actions';

// `(panel)` route qrupu URL-ə təsir etmir — altındakı `items/page.tsx` yenə də
// `/admin/items`-dir. Qrupun yeganə işi bu layout-u giriş səhifəsindən AYIRMAQ:
// burada sessiya tələb olunur, `/admin/login`-də isə yox.
//
// ⚠️ Bu yoxlama TƏK qoruma deyil. Layout server action-lar üçün işləmir, ona
// görə hər action özü də `requireSession()` çağırır. Bax `src/lib/auth.ts`.
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
    const session = await requireSession();

    return (
        <div className="mx-auto max-w-6xl px-6 py-8">
            <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
                <AdminNav />

                <div className="flex items-center gap-3 text-sm text-text-secondary">
                    <Link href="/" className="hover:text-text-primary" target="_blank">
                        Sayta bax ↗
                    </Link>
                    <span className="text-border">|</span>
                    <span>{session.username}</span>
                    <form action={logoutAction}>
                        <button type="submit" className="hover:text-text-primary">
                            Çıxış
                        </button>
                    </form>
                </div>
            </header>

            {children}
        </div>
    );
}
