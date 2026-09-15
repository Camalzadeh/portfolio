"use client";
import PortfolioDetailLayout from "@/components/PortfolioDetailLayout";
import { useLanguage } from "@/context/LanguageContext";

export default function ExperienceDetailClient({ item }: { item: any }) {
    const { t } = useLanguage();

    const categories = [{
        id: 'selected-experience',
        title: item.title,
        items: [item],
    }];

    return (
        <PortfolioDetailLayout
            categoryLabel={t('nav.experience')}
            titleMain={item.title}
            titleSub={""}
            categories={categories}
            initialSelectedItem={item}
        />
    );
}
