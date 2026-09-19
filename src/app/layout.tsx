import type { Metadata } from "next";
import "./globals.css";

// QURMA VAXTI BAZA YOXDUR — və bu, qəsdən belədir.
//
// Image GitHub Actions-da qurulur; CI isə hostdakı PostgreSQL-ə çata bilməz,
// çünki host baza portu açmır və açmamalıdır. Defolt davranışda Next səhifələri
// qurma zamanı prerender etməyə çalışır və qurma `ECONNREFUSED` ilə düşür —
// ölçüldü, `/_not-found` səhifəsində.
//
// `force-dynamic` KÖK layout-da təyin olunur və altındakı BÜTÜN route-lara —
// həm sayta, həm admin panelinə — şamil olunur. Bunun qiyməti hər sorğuda
// bazaya getmək deyil: saytın data oxunuşları `unstable_cache` ilə teqlənib,
// yəni baza yalnız keş köhnələndə və ya admin `revalidateTag` çağıranda oxunur.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: "Humbat Jamalzadeh | Software Engineer & Backend Specialist",
  description: "Portfolio of Humbat Jamalzadeh - Software Engineer specializing in Flutter, Django, and DevOps.",
};

// Kök layout yalnız `<html>`, `<body>` və qlobal stildən ibarətdir.
//
// Navbar, Footer və brauzer kontekstləri BURADA DEYİL, `(site)` qrupundadır.
// Səbəb admin panelidir: o, saytın naviqasiyasını daşımamalıdır və hər admin
// səhifəsində `getNavData()` sorğusu getməməlidir. Route qrupu URL-ə təsir
// etmir — `(site)/projects/page.tsx` yenə də `/projects`-dir.
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
