"use client";
import PortfolioDetailLayout from "@/components/PortfolioDetailLayout";
import { useLanguage } from "@/context/LanguageContext";

export default function AcademicCategoryClient(
    { categories, title }: { categories: any[]; title: string },
) {
    const { t } = useLanguage();
    return (
        <PortfolioDetailLayout
            categoryLabel={t('nav.academic')}
            titleMain={title}
            titleSub={""}
            categories={categories}
        />
    );
}
