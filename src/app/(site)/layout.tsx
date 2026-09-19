import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { getNavData, getUiTranslations } from "@/lib/portfolio-data";

import { Providers } from "./Providers";

// Saytın görünən çərçivəsi. Admin paneli bu qrupun XARİCİNDƏDİR, ona görə
// buradakı sorğular və brauzer kontekstləri ora düşmür.
//
// SERVER komponentidir — `"use client"` yoxdur və olmamalıdır. Naviqasiya
// datası burada, serverdə oxunur və Navbar-a prop kimi ötürülür. Navbar hər
// səhifədədir, ona görə buradan keçən hər bayt hər səhifədə ödənilir;
// `getNavData()` yalnız id və başlıq gətirir.
export default async function SiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // İkisi paralel gedir: biri o birini gözləməli deyil.
  const [navData, uiTranslations] = await Promise.all([
    getNavData(),
    getUiTranslations(),
  ]);

  return (
    <Providers translations={uiTranslations}>
      <div className="bg-glow">
        <div className="glow-1"></div>
        <div className="glow-2"></div>
      </div>
      <Navbar navData={navData} />
      <main className="min-h-screen">
        {children}
      </main>
      <Footer />
    </Providers>
  );
}
