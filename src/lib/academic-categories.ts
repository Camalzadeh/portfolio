// Akademik alt-kateqoriyalar KODDA SABİTDİR, bazada deyil — saytın
// `/academic/[category]` route-u və menyusu bu beş dəyərin üstündə qurulub.
//
// Niyə ayrıca fayl: bu siyahı həm serverdə (`portfolio-data.ts`), həm də admin
// panelinin MÜŞTƏRİ formasında lazımdır. `portfolio-data.ts`-dən import etmək
// onun bütün ağacını — deməli `pg`-ni — brauzer paketinə dartardı. Burada isə
// sadəcə bir massivdir.
export const ACADEMIC_CATEGORIES = [
    { id: 'university', title: 'University' },
    { id: 'courses', title: 'Courses' },
    { id: 'certifications', title: 'Certifications' },
    { id: 'extra_activities', title: 'Achievements & Activities' },
    { id: 'research', title: 'Research' },
] as const;
