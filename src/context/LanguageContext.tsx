"use client";
import React, { createContext, useContext, useState } from 'react';

type Language = 'en' | 'az';

export type UiTranslations = Record<string, Record<string, string>>;

interface LanguageContextType {
    language: Language;
    setLanguage: (lang: Language) => void;
    t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

// İnterfeys mətnləri ARTIQ `@/data/translations.json`-dan gəlmir — bazadan
// gəlir və serverdə oxunub prop kimi ötürülür.
//
// Səbəb admin panelidir: mətn JSON faylında olduğu müddətcə onu dəyişmək üçün
// repoya commit və yenidən deploy lazım idi, yəni `ui_translations` cədvəli
// doldurulsa da saytda heç nə dəyişmirdi. İndi admin panelindəki redaktə
// `revalidateTag` ilə saytın hər səhifəsinə çatır.
export function LanguageProvider({
    children,
    translations,
}: {
    children: React.ReactNode;
    translations: UiTranslations;
}) {
    const [language, setLanguage] = useState<Language>('en');

    // Açar tapılmasa açarın özü qaytarılır — köhnə davranış belə idi və
    // saxlanılır: yarımçıq tərcümə boş yer yox, heç olmasa açar adı göstərsin.
    const t = (key: string) => translations[language]?.[key] || key;

    return (
        <LanguageContext.Provider value={{ language, setLanguage, t }}>
            {children}
        </LanguageContext.Provider>
    );
}

export function useLanguage() {
    const context = useContext(LanguageContext);
    if (context === undefined) {
        throw new Error('useLanguage must be used within a LanguageProvider');
    }
    return context;
}
