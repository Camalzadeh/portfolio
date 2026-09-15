import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import { getNavData } from "@/lib/portfolio-data";
import Footer from "@/components/Footer";

// QURMA VAXTI BAZA YOXDUR — və bu, qəsdən belədir.
//
// Image GitHub Actions-da qurulur; CI isə hostdakı PostgreSQL-ə çata bilməz,
// çünki host baza portu açmır və açmamalıdır. Defolt davranışda Next səhifələri
// qurma zamanı prerender etməyə çalışır və qurma `ECONNREFUSED` ilə düşür —
// ölçüldü, `/_not-found` səhifəsində.
//
// `force-dynamic` layout-da təyin olunur və altındakı BÜTÜN route-lara şamil
// olunur. Bunun qiyməti hər sorğuda render deyil: data oxunuşları
// `unstable_cache` ilə teqlənib, yəni baza yalnız keş köhnələndə və ya admin
// `revalidateTag` çağıranda oxunur.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: "Humbat Jamalzadeh | Software Engineer & Backend Specialist",
  description: "Portfolio of Humbat Jamalzadeh - Software Engineer specializing in Flutter, Django, and DevOps.",
};

import { Providers } from "./Providers";

// SERVER komponentidir — `"use client"` yoxdur və olmamalıdır.
//
// Naviqasiya datası burada, serverdə oxunur və Navbar-a prop kimi ötürülür.
// Navbar hər səhifədədir, ona görə buradan keçən hər bayt hər səhifədə
// ödənilir; `getNavData()` yalnız id və başlıq gətirir.
export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const navData = await getNavData();

  return (
    <html lang="en">
      <body>
        <Providers>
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
      </body>
    </html>
  );
}
