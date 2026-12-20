// Köhnə `/fixed_data/…` ünvanlarının yeni adları (0018, 2026-12-21).
//
// Fayllar boşluqlu, böyük hərfli, mötərizəli adlardan `kebab-case`-ə keçdi.
// Köhnə ünvanlar saytdan kənarda yaşayır — göndərilmiş CV-lərdə, müraciət
// formalarında, axtarış nəticələrində — ona görə silinmir, `src/proxy.ts`
// onları 308-lə yeni ada yönləndirir.
//
// Açarlar DEKOD OLUNMUŞ yoldur (`%20` yox, boşluq). Eyni xəritə
// `db/migrations/0018_fixed_data_clean_names.sql`-dədir; miqrasiya dəyişmir,
// yəni bu siyahı yalnız GENİŞLƏNƏ bilər.

export const LEGACY_FIXED_DATA: Readonly<Record<string, string>> = {
    "/fixed_data/academic/certifications/hackerrank/hackerrank_c_sharp_basic certificate.pdf":
        "/fixed_data/academic/certifications/hackerrank/hackerrank-csharp-basic.pdf",
    "/fixed_data/academic/certifications/hackerrank/hackerrank_java_basic certificate.pdf":
        "/fixed_data/academic/certifications/hackerrank/hackerrank-java-basic.pdf",
    "/fixed_data/academic/certifications/hackerrank/hackerrank_javascript_basic certificate.pdf":
        "/fixed_data/academic/certifications/hackerrank/hackerrank-javascript-basic.pdf",
    "/fixed_data/academic/certifications/hackerrank/hackerrank_problem_solving_basic certificate.pdf":
        "/fixed_data/academic/certifications/hackerrank/hackerrank-problem-solving-basic.pdf",
    "/fixed_data/academic/certifications/oracle/MySQL Implementation Associate - Fail.pdf":
        "/fixed_data/academic/certifications/oracle/mysql-implementation-associate-score-report.pdf",
    "/fixed_data/academic/certifications/oracle/ScoreReport.pdf MySQL 8.0 Database Administrator - Fail.pdf":
        "/fixed_data/academic/certifications/oracle/mysql-8-database-administrator-score-report.pdf",
    "/fixed_data/academic/certifications/turkcell/Humbet Camalov-Web Programlama101.pdf":
        "/fixed_data/academic/certifications/turkcell/web-programlama-101.pdf",
    "/fixed_data/academic/certifications/turkcell/Humbet Camalov-Web Programlama201.pdf":
        "/fixed_data/academic/certifications/turkcell/web-programlama-201.pdf",
    "/fixed_data/academic/courses/advanced_computer_science/advanced_computer_science_1.jpg":
        "/fixed_data/academic/courses/advanced_computer_science/advanced-computer-science-1.jpg",
    "/fixed_data/academic/courses/advanced_computer_science/advanced_computer_science_2_Humbat Jamalov.pdf":
        "/fixed_data/academic/courses/advanced_computer_science/advanced-computer-science-2.pdf",
    "/fixed_data/academic/courses/codestar/advanced_finished.png":
        "/fixed_data/academic/courses/codestar/advanced-finished.png",
    "/fixed_data/academic/courses/coursera/Coursera Supervised Machine Learning Regression and Classification.pdf":
        "/fixed_data/academic/courses/coursera/supervised-machine-learning-regression-and-classification.pdf",
    "/fixed_data/academic/courses/limitless_mathematicians/2 yer 2023.pdf":
        "/fixed_data/academic/courses/limitless_mathematicians/2023-2nd-place.pdf",
    "/fixed_data/academic/courses/limitless_mathematicians/3 yer 2022.jpg":
        "/fixed_data/academic/courses/limitless_mathematicians/2022-3rd-place.jpg",
    "/fixed_data/academic/courses/limitless_mathematicians/participation 2023.jpg":
        "/fixed_data/academic/courses/limitless_mathematicians/2023-participation.jpg",
    "/fixed_data/academic/courses/udemy/FlutterKanan.pdf":
        "/fixed_data/academic/courses/udemy/flutter-kanan.pdf",
    "/fixed_data/academic/courses/udemy/udemy_FlutterDartUdemy.pdf":
        "/fixed_data/academic/courses/udemy/flutter-dart.pdf",
    "/fixed_data/academic/courses/udemy/udemy_JavaPreparationUdemy.pdf":
        "/fixed_data/academic/courses/udemy/java-preparation.pdf",
    "/fixed_data/academic/courses/udemy/udemy_SoftwareArchitecturaUdemy.pdf":
        "/fixed_data/academic/courses/udemy/software-architecture.pdf",
    "/fixed_data/academic/extra_activities/icpc_2024_qualification/2024-ICPC Azerbaijan Qualification-Humbat Jamalov-MEDAL(1).pdf":
        "/fixed_data/academic/extra_activities/icpc_2024_qualification/icpc-2024-qualification-medal.pdf",
    "/fixed_data/academic/extra_activities/icpc_2024_qualification/2024-ICPC Azerbaijan Qualification-Humbat Jamalov-PLACE.pdf":
        "/fixed_data/academic/extra_activities/icpc_2024_qualification/icpc-2024-qualification-place.pdf",
    "/fixed_data/academic/extra_activities/icpc_2025_qualification/2025-ICPC Azerbaijan Qualification-Humbat Jamalov-MEDAL.pdf":
        "/fixed_data/academic/extra_activities/icpc_2025_qualification/icpc-2025-qualification-medal.pdf",
    "/fixed_data/academic/extra_activities/icpc_2025_qualification/2025-ICPC Azerbaijan Qualification-Humbat Jamalov-PLACE.pdf":
        "/fixed_data/academic/extra_activities/icpc_2025_qualification/icpc-2025-qualification-place.pdf",
    "/fixed_data/academic/extra_activities/icpc_2025_republican/2025-ICPC Azerbaijan RC-Humbat Jamalov-MEDAL.pdf":
        "/fixed_data/academic/extra_activities/icpc_2025_republican/icpc-2025-republican-medal.pdf",
    "/fixed_data/academic/extra_activities/icpc_2025_republican/2025-ICPC Azerbaijan RC-Humbat Jamalov-PLACE.pdf":
        "/fixed_data/academic/extra_activities/icpc_2025_republican/icpc-2025-republican-place.pdf",
    "/fixed_data/academic/extra_activities/icpc_2026_qualification/2026-ICPC Azerbaijan Q-Humbat Jamalov-PLACE.pdf":
        "/fixed_data/academic/extra_activities/icpc_2026_qualification/icpc-2026-qualification-place.pdf",
    "/fixed_data/academic/extra_activities/icpc_2027_qualification/2027-ICPC Azerbaijan Qualification-Humbat Jamalov-CHALLENGE.pdf":
        "/fixed_data/academic/extra_activities/icpc_2027_qualification/icpc-2027-qualification-challenge.pdf",
    "/fixed_data/academic/extra_activities/icpc_2027_qualification/2027-ICPC Azerbaijan Qualification-Humbat Jamalov-HONORABLE.pdf":
        "/fixed_data/academic/extra_activities/icpc_2027_qualification/icpc-2027-qualification-honorable.pdf",
    "/fixed_data/academic/extra_activities/icpc_2027_qualification/2027-ICPC Azerbaijan Qualification-Humbat Jamalov-MEDAL.pdf":
        "/fixed_data/academic/extra_activities/icpc_2027_qualification/icpc-2027-qualification-medal.pdf",
    "/fixed_data/academic/extra_activities/icpc_2027_qualification/2027-ICPC Azerbaijan Qualification-Humbat Jamalov-PLACE.pdf":
        "/fixed_data/academic/extra_activities/icpc_2027_qualification/icpc-2027-qualification-place.pdf",
    "/fixed_data/academic/extra_activities/icpc_2027_regional/2027-ICPC Azerbaijan-Humbat Jamalov-MEDAL.pdf":
        "/fixed_data/academic/extra_activities/icpc_2027_regional/icpc-2027-regional-medal.pdf",
    "/fixed_data/academic/extra_activities/icpc_2027_regional/2027-ICPC Azerbaijan-Humbat Jamalov-PLACE.pdf":
        "/fixed_data/academic/extra_activities/icpc_2027_regional/icpc-2027-regional-place.pdf",
    "/fixed_data/academic/extra_activities/icsc_2025_qulification/ICSC-Certificate-QR-2025-FFB809803C5-d5ff0f5136aa3a63242c8a544e43df25.pdf":
        "/fixed_data/academic/extra_activities/icsc_2025_qualification/icsc-2025-certificate.pdf",
    "/fixed_data/academic/extra_activities/icsc_2025_qulification/ICSC-PerformanceReport-PR-2025-FFB809803C5-b5275e2c79ec037e4e2ba0d524148130.pdf":
        "/fixed_data/academic/extra_activities/icsc_2025_qualification/icsc-2025-performance-report.pdf",
    "/fixed_data/academic/extra_activities/math_camp_2024/math_camp.jpg":
        "/fixed_data/academic/extra_activities/math_camp_2024/math-camp.jpg",
    "/fixed_data/academic/extra_activities/math_competition/bu_bize_harda_lazim_olacaq.jpg":
        "/fixed_data/academic/extra_activities/math_competition/bu-bize-harda-lazim-olacaq.jpg",
    "/fixed_data/academic/extra_activities/miuul_data_camp/miuul_1.png":
        "/fixed_data/academic/extra_activities/miuul_data_camp/miuul-1.png",
    "/fixed_data/academic/extra_activities/miuul_data_camp/miuul_2.png":
        "/fixed_data/academic/extra_activities/miuul_data_camp/miuul-2.png",
    "/fixed_data/academic/extra_activities/pigma_quiz/pigma_quiz.pdf":
        "/fixed_data/academic/extra_activities/pigma_quiz/pigma-quiz.pdf",
    "/fixed_data/academic/extra_activities/sumgayit_cup/sumgayit_cup.jpg":
        "/fixed_data/academic/extra_activities/sumgayit_cup/sumgayit-cup.jpg",
    "/fixed_data/academic/researchs/scientific_conference/IMG-20240913-WA0027.jpg":
        "/fixed_data/academic/research/scientific_conference/conference-2024-09-13.jpg",
    "/fixed_data/academic/researchs/scientific_conference/Qalıqlı bölmənin Azərbaycan təhsilində önəmi.pdf":
        "/fixed_data/academic/research/scientific_conference/qaliqli-bolmenin-azerbaycan-tehsilinde-onemi.pdf",
    "/fixed_data/academic/researchs/sign_language/IEEE_conference.pdf":
        "/fixed_data/academic/research/sign_language/ieee-conference.pdf",
    "/fixed_data/academic/university/software_engineering/humbat_jamalov_recommendation.pdf":
        "/fixed_data/academic/university/software_engineering/recommendation.pdf",
    "/fixed_data/academic/university/transcripts/JAMALOV Humbat L0S1.pdf":
        "/fixed_data/academic/university/transcripts/transcript-l0-s1.pdf",
    "/fixed_data/academic/university/transcripts/JAMALOV Humbat L0S2.pdf":
        "/fixed_data/academic/university/transcripts/transcript-l0-s2.pdf",
    "/fixed_data/academic/university/transcripts/JAMALOV Humbat L1S1.pdf":
        "/fixed_data/academic/university/transcripts/transcript-l1-s1.pdf",
    "/fixed_data/academic/university/transcripts/JAMALOV Humbat L1S2.pdf":
        "/fixed_data/academic/university/transcripts/transcript-l1-s2.pdf",
    "/fixed_data/academic/university/transcripts/JAMALOV Humbat L2S1.pdf":
        "/fixed_data/academic/university/transcripts/transcript-l2-s1.pdf",
    "/fixed_data/experience/buta_group/internship_Buta Group Hümbət Camalov (1).pdf":
        "/fixed_data/experience/buta_group/buta-group-internship.pdf",
    "/fixed_data/experience/hackathon_erp/Humbat Jamalov Sustainable Design Hackathon Participation.pdf":
        "/fixed_data/experience/hackathon_erp/sustainable-design-hackathon-participation.pdf",
    "/fixed_data/experience/startup_school/Humbat Jamalov Startup School 3.pdf":
        "/fixed_data/experience/startup_school/startup-school-3.pdf",
};

/** Köhnə qovluq adları — siyahıda olmayan fayl üçün prefiks əvəzlənir. */
export const LEGACY_FIXED_DATA_DIRS: ReadonlyArray<readonly [string, string]> = [
    ['/fixed_data/academic/extra_activities/icsc_2025_qulification/', '/fixed_data/academic/extra_activities/icsc_2025_qualification/'],
    ['/fixed_data/academic/researchs/', '/fixed_data/academic/research/'],
];

/** Köhnə ünvanın yeni qarşılığı, yoxdursa `null`. */
export function legacyFixedDataTarget(pathname: string): string | null {
    let decoded: string;
    try {
        decoded = decodeURIComponent(pathname).normalize('NFC');
    } catch {
        return null;
    }
    const exact = LEGACY_FIXED_DATA[decoded];
    if (exact) return exact;
    for (const [from, to] of LEGACY_FIXED_DATA_DIRS) {
        if (decoded.startsWith(from)) return to + decoded.slice(from.length);
    }
    return null;
}
