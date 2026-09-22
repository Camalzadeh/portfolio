'use client';

import { useEffect } from 'react';

// Service worker-i qeydiyyatdan keçirir. Brauzerə gedən ÜÇÜNCÜ komponentdir
// (digər ikisi başlıq və axtarış) və heç nə render etmir.
//
// ⚠️ YALNIZ PRODUKSİYADA. `next dev` modulları hər dəyişiklikdə yenidən
// yaradır və onların ünvanları `/_next/static/…`-dır — service worker orada
// KEŞ-ƏVVƏL işləyir, yəni inkişaf zamanı ekranda köhnə kod qalardı. Bunu
// sınamaq üçün image-i qurub işə salmaq lazımdır, `npm run dev` bəs etmir.
//
// `/admin` bu komponenti GÖRMÜR: o, `(site)` qrupunun layout-undadır, panel
// isə ayrı qrupdadır.
export default function ServiceWorkerRegistration() {
    useEffect(() => {
        if (process.env.NODE_ENV !== 'production') return;
        if (!('serviceWorker' in navigator)) return;

        // Qeydiyyat yüklənmə ilə YARIŞMAMALIDIR: `load`-dan əvvəl başlasa,
        // brauzer onu səhifənin öz fayllarının yanında çəkir və ilk boyanma
        // gecikir.
        const register = () => {
            navigator.serviceWorker.register('/sw.js').catch(() => {
                // Qeydiyyat alınmaya bilər — gizli rejim, sayt datası
                // bloklanıb, və ya siyasət qadağan edir. Saytın işləməsi
                // bundan ASILI DEYİL, ona görə xəta udulur.
            });
        };

        if (document.readyState === 'complete') register();
        else window.addEventListener('load', register, { once: true });

        return () => window.removeEventListener('load', register);
    }, []);

    return null;
}
