/** @type {import('tailwindcss').Config} */
//
// Rənglər CSS dəyişənlərinə bağlanır, sabit hex-ə yox — qaranlıq rejim
// `[data-theme='dark']` altında eyni dəyişənləri yenidən təyin edir, yəni
// `dark:` prefiksini hər sinifdə təkrarlamaq lazım gəlmir.
//
// Adlar MƏNAYA görədir, rəngə görə yox: `paper`, `ink`, `rule`. Köhnə
// konfiqurasiyada `background`, `surface`, `text-primary` vardı və onlar
// qaranlıq rejim üçün düşünülmüşdü — "surface" işıq rejimində qaralmır,
// ağarır, yəni ad yanıltmağa başlayır.
module.exports = {
    content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
    theme: {
        extend: {
            colors: {
                paper: {
                    DEFAULT: 'var(--paper)',
                    raised: 'var(--paper-raised)',
                    sunken: 'var(--paper-sunken)',
                },
                ink: {
                    DEFAULT: 'var(--ink)',
                    muted: 'var(--ink-muted)',
                    faint: 'var(--ink-faint)',
                },
                rule: {
                    DEFAULT: 'var(--rule)',
                    strong: 'var(--rule-strong)',
                },
                accent: {
                    DEFAULT: 'var(--accent)',
                    ink: 'var(--accent-ink)',
                    wash: 'var(--accent-wash)',
                },
                ok: 'var(--ok)',
                warn: 'var(--warn)',
            },
            fontFamily: {
                sans: ['var(--font-sans)'],
                display: ['var(--font-display)'],
                mono: ['var(--font-mono)'],
            },
            boxShadow: {
                card: 'var(--shadow-card)',
            },
            fontSize: {
                // Ana başlıq. `clamp` ona görədir ki, telefonda sətir qırılmasın
                // və 1400 px ekranda da nəhəng görünməsin.
                display: ['clamp(2.25rem, 1.2rem + 4.2vw, 4.5rem)', { lineHeight: '1.04' }],
                section: ['clamp(1.5rem, 1.1rem + 1.6vw, 2.25rem)', { lineHeight: '1.15' }],
            },
            maxWidth: {
                measure: '68ch',
            },
        },
    },
    plugins: [],
};
