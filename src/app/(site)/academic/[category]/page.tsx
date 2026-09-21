import { permanentRedirect } from 'next/navigation';

// `/academic/courses` -> `/academic?cat=courses`
//
// NİYƏ YÖNLƏNDİRMƏ, AYRICA SƏHİFƏ YOX
//
// Arxivin bir nüsxəsi var (`/academic`) və süzgəclər onun URL-indədir. Eyni
// siyahını ikinci ünvanda da render etmək iki problem yaradır: eyni məzmun iki
// kanonik ünvanda (axtarış motoru üçün dublikat) və iki ayrı kod yolu ki,
// biri düzəldiləndə digəri unudulur.
//
// Köhnə ünvanlar işləməyə DAVAM EDİR — menyuda, köhnə linklərdə və ola bilsin
// kiminsə əlindədir. `permanentRedirect` 308 qaytarır, yəni axtarış motoru
// yeni ünvanı öyrənir.
//
// Alt səhifə (`/academic/<kateqoriya>/<element>`) BU YÖNLƏNDİRMƏDƏN
// TƏSİRLƏNMİR: o, ayrıca route seqmentidir.
export default async function AcademicCategoryPage({
    params,
}: {
    params: Promise<{ category: string }>;
}) {
    const { category } = await params;
    permanentRedirect(`/academic?cat=${encodeURIComponent(category)}`);
}
