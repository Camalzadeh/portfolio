import Link from 'next/link';

import AdminNav from '@/components/admin/AdminNav';
import { getNavCounts } from '@/lib/admin-data';
import { requireSession } from '@/lib/auth';

import { logoutAction } from '../login/actions';

// `(panel)` route qrupu URL-ə təsir etmir — altındakı `items/page.tsx` yenə də
// `/admin/items`-dir. Qrupun yeganə işi bu layout-u giriş səhifəsindən AYIRMAQ:
// burada sessiya tələb olunur, `/admin/login`-də isə yox.
//
// ⚠️ Bu yoxlama TƏK qoruma deyil. Layout server action-lar üçün işləmir, ona
// görə hər action özü də `requireSession()` çağırır. Bax `src/lib/auth.ts`.
//
// ÇƏRÇİVƏ DƏYİŞDİ. Əvvəl naviqasiya üstdə, bir sətirdə idi və beş bölmə ilə
// birlikdə istifadəçi adı, "sayta bax" və "çıxış" da ora sığışdırılmışdı —
// dar ekranda hamısı bir-birinin üstünə düşürdü. İndi yan sütundur; orada
// bölmələrin yanında GÖZLƏYƏN İŞ sayğacları da yer tutur, və üstdəki sətir
// yalnız axtarışa qalır.
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
    const session = await requireSession();
    const counts = await getNavCounts();

    return (
        <div className="adm-shell">
            <aside className="adm-side flex flex-col">
                <div className="border-b border-rule px-4 py-4">
                    <p className="font-display text-lg leading-none text-ink">portfolio</p>
                    <p className="mt-1 font-mono text-[0.6875rem] uppercase tracking-wider text-ink-faint">
                        idarə paneli
                    </p>
                </div>

                <AdminNav badges={counts} />

                {/* Alt blok yan sütunun DİBİNƏ yapışır (lg-dən yuxarı).
                    Naviqasiya ilə qarışmasın deyə ayrıca xətt var. */}
                <div className="mt-auto border-t border-rule px-4 py-3 text-sm">
                    <p className="truncate text-ink-muted" title={session.username}>
                        {session.username}
                    </p>
                    <div className="mt-2 flex items-center gap-3">
                        <Link
                            href="/"
                            target="_blank"
                            className="text-ink-muted transition-colors hover:text-accent"
                        >
                            Sayta bax ↗
                        </Link>
                        <form action={logoutAction}>
                            <button
                                type="submit"
                                className="text-ink-muted transition-colors hover:text-accent"
                            >
                                Çıxış
                            </button>
                        </form>
                    </div>
                </div>
            </aside>

            <div className="min-w-0">
                {/* Ümumi axtarış. Adi GET formasıdır, yəni brauzerə heç bir JS
                    getmir və nəticə ünvanı paylaşıla bilir. */}
                <div className="border-b border-rule bg-paper-raised">
                    <form action="/admin/search" className="mx-auto flex max-w-5xl gap-2 px-5 py-3">
                        <input
                            name="q"
                            className="adm-input"
                            placeholder="Panel üzrə axtar — element, teq, interfeys mətni, parametr"
                            aria-label="Panel üzrə axtarış"
                        />
                        <button type="submit" className="adm-btn shrink-0">Axtar</button>
                    </form>
                </div>

                <main className="adm-main">{children}</main>
            </div>
        </div>
    );
}
