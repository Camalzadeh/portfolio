"use client";
import PortfolioDetailLayout from "@/components/PortfolioDetailLayout";
import { useLanguage } from "@/context/LanguageContext";

export default function ExperienceClient({ items }: { items: any[] }) {
    const { t } = useLanguage();

    const categories = [{
        id: 'all-experience',
        title: t('experience.title_main'),
        items,
    }];

    return (
        <PortfolioDetailLayout
            categoryLabel={t('nav.experience')}
            titleMain={t('experience.title_main')}
            titleSub={t('experience.title_sub')}
            categories={categories}
        />
    );
}
