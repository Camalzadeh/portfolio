"use client";
import PortfolioDetailLayout from "@/components/PortfolioDetailLayout";
import { useLanguage } from "@/context/LanguageContext";

export default function AcademicClient({ categories }: { categories: any[] }) {
    const { t } = useLanguage();
    return (
        <PortfolioDetailLayout
            categoryLabel={t('nav.academic')}
            titleMain={t('academic.title_main')}
            titleSub={t('academic.title_sub')}
            categories={categories}
        />
    );
}
