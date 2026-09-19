import { redirect } from 'next/navigation';

import { getSession } from '@/lib/auth';

import { loginAction } from './actions';

// Səhv mesajı URL-dəki parametrdən oxunur, `useActionState`-dən yox.
//
// Səbəb ölçüdür: `useActionState` bu səhifəni müştəri komponentinə çevirərdi,
// yəni giriş forması üçün React paketi brauzerə gedərdi. Forma nə yazdığını
// yadda saxlamalı deyil — parol onsuz da təmizlənməlidir.
export default async function LoginPage({
    searchParams,
}: {
    searchParams: Promise<{ error?: string; locked?: string; misconfigured?: string }>;
}) {
    // Artıq girişi olan adam giriş formasını görməsin.
    if (await getSession()) redirect('/admin');

    const params = await searchParams;

    const message = params.misconfigured
        ? 'Panel quraşdırılmayıb: ADMIN_USERNAME, ADMIN_PASSWORD_HASH və SESSION_SECRET mühitdə yoxdur.'
        : params.locked
          ? `Çox sayda uğursuz cəhd. ${params.locked} dəqiqə sonra yenidən cəhd et.`
          : params.error
            ? 'İstifadəçi adı və ya parol yanlışdır.'
            : null;

    return (
        <div className="flex min-h-screen items-center justify-center px-6">
            <div className="w-full max-w-sm">
                <h1 className="mb-1 text-2xl">Admin</h1>
                <p className="mb-6 text-sm text-text-secondary">portfolio məzmun paneli</p>

                {message && (
                    <p className="mb-4 rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                        {message}
                    </p>
                )}

                <form action={loginAction} className="adm-card space-y-4">
                    <div>
                        <label className="adm-label" htmlFor="username">İstifadəçi adı</label>
                        <input
                            id="username"
                            name="username"
                            className="adm-input"
                            autoComplete="username"
                            required
                            autoFocus
                        />
                    </div>

                    <div>
                        <label className="adm-label" htmlFor="password">Parol</label>
                        <input
                            id="password"
                            name="password"
                            type="password"
                            className="adm-input"
                            autoComplete="current-password"
                            required
                        />
                    </div>

                    <button type="submit" className="adm-btn adm-btn-primary w-full">
                        Daxil ol
                    </button>
                </form>
            </div>
        </div>
    );
}
