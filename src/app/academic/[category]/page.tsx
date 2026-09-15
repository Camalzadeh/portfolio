import { notFound } from "next/navigation";
import { getPortfolioData } from "@/lib/portfolio-data";
import AcademicCategoryClient from "./AcademicCategoryClient";

// Next 16-da dinamik route-un `params`-ı Promise-dir.
export default async function AcademicCategoryPage(
    { params }: { params: Promise<{ category: string }> },
) {
    const { category } = await params;
    const data = await getPortfolioData();
    const cat = data.academic.categories.find((c) => c.id === category);

    // Köhnə versiya olmayan kateqoriya üçün BOŞ səhifə göstərirdi — başlıqsız,
    // elementsiz, amma 200 statusu ilə. İndi 404 verilir, yəni həm istifadəçi,
    // həm axtarış motoru düzgün cavab alır.
    if (!cat) notFound();

    const categories = [{
        ...cat,
        items: [...cat.items].sort((a, b) => (b.date?.year ?? 0) - (a.date?.year ?? 0)),
    }];

    return <AcademicCategoryClient categories={categories} title={cat.title} />;
}
