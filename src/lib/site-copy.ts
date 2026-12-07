// Saytın interfeys mətnlərinin DEFOLT dəyərləri.
//
// ⚠️ Bu fayl `ui_translations` cədvəlini ƏVƏZ ETMİR — ona ehtiyat qat əlavə
// edir, və bunun səbəbi ölçülmüş bir davranışdır.
//
// Köhnə `t()` belə idi:
//
//     const t = (key) => translations[language]?.[key] || key;
//
// Yəni bazada olmayan açar üçün saytda AÇARIN ÖZÜ görünürdü —
// "hero.cta_work" yazısı, işə götürən adamın baxdığı səhifədə. 162 sətir
// idxal olunub, amma yeni dizayn yeni açarlar gətirir və onları miqrasiya ilə
// doldurmaq iki mənbə yaradardı: birini dəyişəndə digəri köhnələrdi.
//
// Qayda indi belədir:
//
//     baza sətri  ??  buradakı defolt  ??  açarın özü
//
// Nəticə: mətn hələ də paneldən dəyişdirilə bilir (bu, mərhələ 3-ün qəsdən
// verdiyi imkandır və geri alınmır), amma HEÇ VAXT boş və ya xam açar
// görünmür. Panel bu siyahını oxuyur və "hələ dəyişdirilməyib" sətirlərini
// göstərir.

import type { Lang } from '@/lib/lang-shared';

export type { Lang };

/**
 * Açar -> dil -> mətn.
 *
 * Açar adları `bölmə.ad` formasındadır. Bölmə adı səhifəyə yox, MƏNAYA görə
 * seçilir: `cv.*` həm ana səhifədə, həm də CV bölməsində işlənir.
 */
export const SITE_COPY: Record<string, Record<Lang, string>> = {
    // --- naviqasiya ---------------------------------------------------------
    'nav.work':        { en: 'Work',        az: 'İşlər' },
    'nav.experience':  { en: 'Experience',  az: 'Təcrübə' },
    'nav.academic':    { en: 'Credentials', az: 'Akademik' },
    'nav.cv':          { en: 'CV',          az: 'CV' },
    'nav.sites':       { en: 'Sites',       az: 'Saytlar' },
    'nav.search':      { en: 'Search',      az: 'Axtarış' },
    'nav.theme':       { en: 'Theme',       az: 'Tema' },
    'nav.language':    { en: 'Language',    az: 'Dil' },
    'nav.menu':        { en: 'Menu',        az: 'Menyu' },
    'nav.close':       { en: 'Close',       az: 'Bağla' },

    // --- ana səhifə: giriş --------------------------------------------------
    // Başlıq sahibin qərarıdır (2026-12-07): "Full Stack Engineer & Researcher".
    // Əvvəl "Mobile & Backend Engineer" idi və səhv idi.
    'hero.role':       { en: 'Full Stack Engineer & Researcher', az: 'Full Stack mühəndis və tədqiqatçı' },
    'hero.available':  { en: 'Open to opportunities',     az: 'İş təkliflərinə açığam' },
    'hero.lede': {
        en: 'I build AI agents and the full-stack products around them. At Digital Research Lab I built an agent that works through MCP tools behind guardrails; before that I shipped Flutter, Django and Next.js apps to production. My research is about making LLM systems cheaper and safer to run — when to compress context, and how small a model can be and still work on a phone. Final-year Computer Science student at UFAZ (double degree with the University of Strasbourg).',
        az: 'AI agentlər və onların ətrafındakı full-stack məhsullar qururam. Digital Research Lab-da MCP alətləri ilə, guardrail-ların arxasında işləyən agent yazmışam; ondan əvvəl Flutter, Django və Next.js tətbiqlərini produksiyaya çıxarmışam. Tədqiqatım LLM sistemlərini daha ucuz və təhlükəsiz işlətmək haqqındadır — konteksti nə vaxt sıxmalı və model telefonda işləmək üçün nə qədər kiçik ola bilər. UFAZ-da Kompüter Elmləri üzrə son kurs tələbəsiyəm (Strasbourg Universiteti ilə ikili diplom).',
    },
    'hero.interests': {
        en: 'Efficient LLM systems and context compression · agent guardrails · lightweight on-device models · retrieval-augmented generation',
        az: 'Səmərəli LLM sistemləri və kontekst sıxılması · agent guardrail-ları · cihazda işləyən yüngül modellər · RAG',
    },
    'hero.interests_label': { en: 'Research interests', az: 'Tədqiqat maraqları' },
    'hero.cta_work':   { en: 'See the work',   az: 'İşlərə bax' },
    'hero.cta_cv':     { en: 'Download CV',    az: 'CV-ni yüklə' },
    'hero.cta_email':  { en: 'Email me',       az: 'E-poçt yaz' },

    // --- ana səhifə: rəqəmlər -----------------------------------------------
    // Rəqəmlər BAZADAN gəlir, burada yalnız etiketlər var.
    'stats.projects':   { en: 'shipped projects',  az: 'hazır layihə' },
    'stats.experience': { en: 'roles & programs',  az: 'rol və proqram' },
    'stats.academic':   { en: 'credentials',       az: 'akademik qeyd' },
    'stats.skills':     { en: 'tracked skills',    az: 'izlənən bacarıq' },

    // --- ana səhifə: bölmələr -----------------------------------------------
    'featured.title':   { en: 'Selected projects', az: 'Seçilmiş layihələr' },
    'featured.lede':    { en: 'Products and experiments I built, with what actually shipped.', az: 'Qurduğum məhsullar və təcrübələr — həqiqətən nə çıxdığı ilə.' },

    'pubs.title':       { en: 'Publications', az: 'Nəşrlər' },
    'pubs.lede':        { en: 'Papers and preprints, newest first.', az: 'Məqalələr və preprintlər, ən yenisi əvvəldə.' },
    'pubs.all':         { en: 'All research', az: 'Bütün tədqiqat' },
    'pubs.details':     { en: 'Details',      az: 'Ətraflı' },

    'links.scholar':    { en: 'Google Scholar', az: 'Google Scholar' },
    'links.orcid':      { en: 'ORCID',          az: 'ORCID' },
    'links.researchgate': { en: 'ResearchGate', az: 'ResearchGate' },
    'links.email':      { en: 'Email',          az: 'E-poçt' },
    'links.cv':         { en: 'CV',             az: 'CV' },
    'featured.all':     { en: 'All projects',   az: 'Bütün layihələr' },

    'timeline.title':   { en: 'Experience', az: 'Təcrübə' },
    'timeline.lede':    { en: 'Most recent first.', az: 'Ən yenisi əvvəldə.' },
    'timeline.all':     { en: 'Full history',   az: 'Tam tarixçə' },
    'timeline.present': { en: 'Present',        az: 'Hazırda' },

    'skills.title':     { en: 'What the work is made of', az: 'İşlər nədən qurulub' },
    'skills.lede':      { en: 'Every skill here is counted from real entries — the number is how many things use it, not a self-assessment.', az: 'Buradakı hər bacarıq həqiqi elementlərdən sayılıb — rəqəm onu neçə işin işlətdiyini göstərir, özümə verdiyim qiyməti yox.' },
    'skills.explore':   { en: 'Explore all skills', az: 'Bütün bacarıqlar' },
    'skills.used_in':   { en: 'used in',        az: 'işlənib:' },

    'credentials.title': { en: 'Credentials & competitions', az: 'Akademik qeydlər və yarışlar' },
    'more.title':        { en: 'More', az: 'Daha çox' },
    'credentials.lede':  { en: 'University, certifications, ICPC and the rest — filterable, with the documents attached.', az: 'Universitet, sertifikatlar, ICPC və qalanı — filtrlənir, sənədləri də əlavədir.' },
    'credentials.browse': { en: 'Browse credentials', az: 'Qeydlərə bax' },

    'cv.title':        { en: 'Curriculum vitae',  az: 'Tərcümeyi-hal' },
    'cv.lede':         { en: 'An industry CV and an academic CV, as PDF.', az: 'İş üçün və akademik CV — PDF formatında.' },
    'cv.view':         { en: 'View',              az: 'Bax' },
    'cv.download':     { en: 'Download PDF',      az: 'PDF yüklə' },
    'cv.updated':      { en: 'Updated',           az: 'Yeniləndi' },
    'cv.missing':      { en: 'Not published yet', az: 'Hələ dərc edilməyib' },

    // --- CV arxivi ----------------------------------------------------------
    'cv.archive':      { en: 'All versions',     az: 'Bütün variantlar' },
    'cv.archive_title': { en: 'CV',              az: 'CV' },
    'cv.archive_lede': {
        en: 'The main CV is the industry one; the academic CV is for research applications. Older versions stay listed.',
        az: 'Əsas CV iş üçündür; akademik CV tədqiqat müraciətləri üçün. Köhnə variantlar da siyahıda qalır.',
    },
    'cv.pdf':          { en: 'PDF',              az: 'PDF' },
    'cv.docx':         { en: 'Word',             az: 'Word' },
    'cv.primary':      { en: 'main',             az: 'əsas' },
    'cv.lang_en':      { en: 'English',          az: 'İngiliscə' },
    'cv.lang_az':      { en: 'Azerbaijani',      az: 'Azərbaycanca' },
    'cv.empty':        { en: 'No CV published yet.', az: 'Hələ dərc edilmiş CV yoxdur.' },

    // --- saytlar ------------------------------------------------------------
    'sites.title':     { en: 'Live sites',       az: 'Canlı saytlar' },
    'sites.lede': {
        en: 'Everything below is running right now, most of it on one server I set up and maintain.',
        az: 'Aşağıdakıların hamısı bu an işləyir — böyük hissəsi qurduğum və saxladığım bir serverdə.',
    },
    'sites.visit':     { en: 'Open',             az: 'Aç' },
    'sites.stack':     { en: 'Stack',            az: 'Texnologiya' },
    'sites.note_upstream': {
        en: 'the engine underneath is not my code',
        az: 'altındakı mühərrik mənim kodum deyil',
    },
    'sites.note_vercel': {
        en: 'on Vercel, not my server',
        az: 'Vercel-də, mənim serverimdə deyil',
    },

    // Yol xəritəsi. `kind` dəyərləri `site_routes.kind` ilə BİR-BİR uyğundur —
    // bazaya yeni növ əlavə edən adam bura da açar yazmalıdır, yoxsa ekranda
    // xam dəyər çıxır (sınmır, amma tərcüməsiz görünür).
    'sites.map':       { en: 'Site map',         az: 'Yol xəritəsi' },
    'sites.routes_n':  { en: 'routes',           az: 'ünvan' },
    'sites.kind_auth': { en: 'sign-in required', az: 'giriş tələb edir' },
    'sites.kind_api':  { en: 'API',              az: 'API' },
    'sites.kind_dynamic': {
        en: 'parameterised',
        az: 'parametrli',
    },
    'sites.no_routes': {
        en: 'No route map recorded for this site yet.',
        az: 'Bu sayt üçün hələ yol xəritəsi yazılmayıb.',
    },

    'contact.title':   { en: 'Get in touch',   az: 'Əlaqə' },
    'contact.lede':    { en: 'The fastest way to reach me is email.', az: 'Ən sürətli yol e-poçtdur.' },

    // --- siyahı səhifələri --------------------------------------------------
    'work.title':      { en: 'Projects',   az: 'Layihələr' },
    'work.lede':       { en: 'Things I designed, built and shipped.', az: 'Dizayn etdiyim, yazdığım və çıxardığım işlər.' },

    'exp.title':       { en: 'Experience', az: 'Təcrübə' },
    'exp.lede':        { en: 'Jobs and the company I founded. Hackathons and volunteering are under Credentials.', az: 'İşlər və qurduğum şirkət. Hakatonlar və könüllülük «Akademik» bölməsindədir.' },

    'arch.title':      { en: 'Credentials', az: 'Akademik qeydlər' },
    'arch.lede':       { en: 'University records, certifications, competitions and activities.', az: 'Universitet qeydləri, sertifikatlar, yarışlar və fəaliyyətlər.' },
    'arch.all':        { en: 'All',          az: 'Hamısı' },
    'arch.filter_type':{ en: 'Category',     az: 'Kateqoriya' },
    'arch.filter_year':{ en: 'Year',         az: 'İl' },
    'arch.filter_tag': { en: 'Skill',        az: 'Bacarıq' },
    'arch.clear':      { en: 'Clear filters', az: 'Filtrləri sil' },
    'arch.showing':    { en: 'showing',      az: 'göstərilir:' },
    'arch.empty':      { en: 'Nothing matches these filters.', az: 'Bu filtrlərə uyğun heç nə yoxdur.' },

    // --- element səhifəsi ---------------------------------------------------
    'item.back':       { en: 'Back',           az: 'Geri' },
    'item.overview':   { en: 'Overview',       az: 'İcmal' },
    'item.highlights': { en: 'Highlights',     az: 'Əsas məqamlar' },
    'item.stack':      { en: 'Stack',          az: 'Stek' },
    'item.links':      { en: 'Links',          az: 'Linklər' },
    'item.documents':  { en: 'Documents',      az: 'Sənədlər' },
    'item.role':       { en: 'Role',           az: 'Rol' },
    'item.org':        { en: 'Organisation',   az: 'Təşkilat' },
    'item.place':      { en: 'Location',       az: 'Yer' },
    'item.duration':   { en: 'Duration',       az: 'Müddət' },
    'item.award':      { en: 'Award',          az: 'Mükafat' },
    'item.score':      { en: 'Result',         az: 'Nəticə' },
    'item.team':       { en: 'Team',           az: 'Komanda' },
    'item.status':     { en: 'Status',         az: 'Vəziyyət' },
    'item.open':       { en: 'Open',           az: 'Aç' },
    'item.repo':       { en: 'Source code',    az: 'Mənbə kodu' },
    'item.demo':       { en: 'Live',           az: 'Canlı' },
    'item.notfound':   { en: 'This page does not exist.', az: 'Belə bir səhifə yoxdur.' },

    // --- axtarış ------------------------------------------------------------
    'search.placeholder': { en: 'Search projects, skills, documents…', az: 'Layihə, bacarıq, sənəd axtar…' },
    'search.hint':        { en: 'Start typing. Two characters is enough.', az: 'Yazmağa başla. İki simvol kifayətdir.' },
    'search.empty':       { en: 'Nothing found.',       az: 'Heç nə tapılmadı.' },
    'search.error':       { en: 'Search is unavailable right now.', az: 'Axtarış hazırda işləmir.' },
    'search.navigate':    { en: 'navigate',             az: 'naviqasiya' },
    'search.select':      { en: 'open',                 az: 'aç' },
    'search.matched_tag': { en: 'skill match',          az: 'bacarıq üzrə' },

    // --- alt hissə ----------------------------------------------------------
    'footer.built':    { en: 'Built with Next.js and PostgreSQL, self-hosted.', az: 'Next.js və PostgreSQL ilə yazılıb, öz serverimdə işləyir.' },
};

/**
 * Bir dil üçün bütün defoltları düz obyekt kimi verir.
 *
 * `LanguageProvider` bunu bazadan gələn sətirlərin ALTINA qoyur — yəni bazada
 * olan açar həmişə üstələyir.
 */
export function defaultsFor(lang: Lang): Record<string, string> {
    return Object.fromEntries(
        Object.entries(SITE_COPY).map(([key, byLang]) => [key, byLang[lang]]),
    );
}

/** Panelin "hansı açarlar var" siyahısı üçün. */
export const SITE_COPY_KEYS = Object.keys(SITE_COPY);
