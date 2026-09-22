/* Service worker.
 *
 * NİYƏ VAR: Chrome "tətbiq kimi qur" düyməsini yalnız `fetch` hadisəsini tutan
 * bir service worker qeydiyyatdan keçəndə göstərir. Manifest tək başına bəs
 * etmir — sahib bunu sınayıb "işləmir" demişdi, çatmayan hissə bu idi.
 *
 * NƏ ETMİR: sayt burada OFFLINE İŞLƏMİR və bu qəsdəndir. Səhifələr bazadan
 * oxunur (`force-dynamic`), yəni keşlənmiş HTML bir neçə saat sonra YALAN
 * danışır — köhnə CV, köhnə layihə siyahısı. Şəbəkə kəsiləndə istifadəçiyə
 * səhv məlumat göstərməkdənsə "bağlantı yoxdur" səhifəsi düzgündür.
 *
 * ÜÇ QAYDA
 *   1. naviqasiya (səhifə açılışı) -> ŞƏBƏKƏ; alınmasa `/offline`
 *   2. `/_next/static/…`           -> KEŞ; orada fayl adı hash-lidir, yəni
 *                                     məzmun dəyişəndə ad da dəyişir, köhnəlmir
 *   3. qalan hər şey               -> toxunmur
 *
 * ⚠️ `/admin`, `/api` VƏ `/media` HEÇ VAXT KEŞLƏNMİR. Panel bir nəfərin
 * girişidir və keşlənmiş admin səhifəsi ən yaxşı halda köhnə data, ən pisi
 * paylaşılan cihazda qalan izdir. `/media` isə meqabaytlıq PDF-lərdir.
 */

const VERSION = 'hj-2026-09-22';
const OFFLINE_URL = '/offline';

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(VERSION).then((cache) => cache.addAll([OFFLINE_URL])),
    );
    // Yeni versiya gözləmədən işə düşür. Gözləsəydi, köhnə worker bütün tablar
    // bağlanana qədər qalardı — istifadəçi üçün "dəyişiklik gəlmir" deməkdir.
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(
                keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)),
            ))
            .then(() => self.clients.claim()),
    );
});

self.addEventListener('fetch', (event) => {
    const { request } = event;

    if (request.method !== 'GET') return;

    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;
    if (url.pathname.startsWith('/admin')
        || url.pathname.startsWith('/api')
        || url.pathname.startsWith('/media')) return;

    if (request.mode === 'navigate') {
        event.respondWith(
            fetch(request).catch(() => caches.match(OFFLINE_URL)),
        );
        return;
    }

    if (url.pathname.startsWith('/_next/static/')) {
        event.respondWith(
            caches.match(request).then((hit) => hit || fetch(request).then((res) => {
                // Yalnız uğurlu cavab keşlənir. 404-ü keşləsək, sonrakı
                // deploy-dan sonra da 404 qalardı.
                if (res.ok) {
                    const copy = res.clone();
                    caches.open(VERSION).then((cache) => cache.put(request, copy));
                }
                return res;
            })),
        );
    }
});
