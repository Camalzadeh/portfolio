// Sağlamlıq yoxlaması. İki nəfər oxuyur: Docker-in `HEALTHCHECK`-i və hostdakı
// `healthcheck.sh`.
//
// BAZAYA TOXUNUR və bu, qəsdən belədir. Yalnız "proses qalxıb" yoxlaması
// bazasız qalmış tətbiqi sağlam sayardı — deploy o halda sınmış versiyanı
// sakitcə yerləşdirər, monitorinq isə susardı.
//
// Kök `/` yoxlama ünvanı kimi işlənmir: o, saytın bütün datasını render edir,
// yəni hər 30 saniyədən bir tam səhifə qurmaq deməkdir.

import { query } from '@/lib/db';

// Keşlənməməlidir: keşlənmiş "sağlamam" cavabı yoxlamanın özünü mənasız edir.
export const dynamic = 'force-dynamic';

export async function GET(): Promise<Response> {
    try {
        await query('SELECT 1');
        return new Response('ok\n', {
            status: 200,
            headers: { 'content-type': 'text/plain', 'cache-control': 'no-store' },
        });
    } catch (err) {
        console.error('[healthz] baza cavab vermir:', (err as Error).message);
        return new Response('baza yoxdur\n', {
            status: 503,
            headers: { 'content-type': 'text/plain', 'cache-control': 'no-store' },
        });
    }
}

// Monitorinq alətləri çox vaxt HEAD göndərir. Next `GET`-i HEAD üçün özü
// işlədir, amma gövdəsiz — burada ayrıca yazmağa ehtiyac yoxdur; bu şərh
// gələcəkdə "HEAD niyə yoxdur?" sualını bağlamaq üçündür.
