'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

import {
    clearFailedLogins,
    endSession,
    login,
    loginLockedUntil,
    recordFailedLogin,
} from '@/lib/auth';

// Cəhd sayğacının açarı. Panelin bir istifadəçisi var, ona görə istifadəçi adına
// görə saymağın mənası yoxdur — bir IP-dən gələn cəhdlər sayılır.
//
// Prod-da sorğu Caddy-dən keçir və həqiqi ünvan `X-Forwarded-For`-un BİRİNCİ
// dəyərindədir; sonrakılar müştərinin özünün yazdığı ola bilər. Başlıq
// ümumiyyətlə yoxdursa (yerli inkişaf) hamı eyni səbətə düşür — bu halda
// məhdudiyyət daha sərtdir, boş buraxılmış yox.
async function clientKey(): Promise<string> {
    const h = await headers();
    const forwarded = h.get('x-forwarded-for');
    return forwarded?.split(',')[0]?.trim() || 'local';
}

export async function loginAction(formData: FormData): Promise<void> {
    const username = String(formData.get('username') ?? '');
    const password = String(formData.get('password') ?? '');

    const key = await clientKey();

    const lockedUntil = loginLockedUntil(key);
    if (lockedUntil) {
        const minutes = Math.max(1, Math.ceil((lockedUntil - Date.now()) / 60_000));
        redirect(`/admin/login?locked=${minutes}`);
    }

    let ok = false;
    try {
        ok = await login(username, password);
    } catch (err) {
        // `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH` və ya `SESSION_SECRET`
        // təyin olunmayıbsa `login()` atır. Bu, istifadəçinin səhvi deyil,
        // quraşdırma səhvidir — jurnala düşsün, amma forma "yanlış parol"
        // deməsin, yoxsa parol saatlarla yoxlanılar.
        console.error('[admin/login] quraşdırma səhvi:', (err as Error).message);
        redirect('/admin/login?misconfigured=1');
    }

    if (!ok) {
        recordFailedLogin(key);
        redirect('/admin/login?error=1');
    }

    clearFailedLogins(key);
    redirect('/admin');
}

export async function logoutAction(): Promise<void> {
    await endSession();
    redirect('/admin/login');
}
