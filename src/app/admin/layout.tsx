import type { Metadata } from 'next';

import './admin.css';

// AXTARIŞ MOTORLARINA BAĞLIDIR. Sayt hələ `robots.txt` daşımır, ona görə
// qadağa buradan, başlıqdan verilir — `/admin/login` indeksləşməməlidir.
export const metadata: Metadata = {
    title: 'Admin — portfolio',
    robots: { index: false, follow: false },
};

// Bu layout QORUMA ETMİR və bu qəsdəndir: giriş səhifəsinin özü də onun
// altındadır. Yoxlama bir pillə aşağıda, `(panel)` qrupundadır.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
    return <div className="min-h-screen bg-background text-text-primary">{children}</div>;
}
