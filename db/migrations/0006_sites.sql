-- 0006_sites.sql — "Canlı saytlar" bölməsi.
--
-- TƏLƏB (2026-09-22): "menim saytlarimi filan gostermey olsa ela olar",
-- "ayri route ola biler … butun seyler gorsensin".
--
-- ---------------------------------------------------------------------------
-- NİYƏ AYRI CƏDVƏL, NİYƏ `items`-in YENİ BİR `type`-I DEYİL
-- ---------------------------------------------------------------------------
--
-- `items` cədvəli PORTFOLIO YAZILARI üçündür: teqləri, tərcümələri, mediası,
-- öz detal səhifəsi və axtarış indeksi var. Sayt isə bunların heç birini
-- istəmir — o, bir ünvandır, bir cümlədir və bir texnologiya siyahısıdır.
-- `items`-ə salsaydıq, hər sayt üçün boş qalan on sütun və heç vaxt
-- açılmayacaq detal səhifəsi yaranardı.
--
-- Əks istiqamətdə də düşünüldü: bunu `settings`-də bir JSON massivi kimi
-- saxlamaq. Rədd edildi, çünki paneldə massivi redaktə etmək xam JSON yazmaq
-- deməkdir — və məhz bu səhv 0003-də struktur formalarla düzəldilmişdi.
--
-- ---------------------------------------------------------------------------
-- TƏRCÜMƏ: İKİ SÜTUN, `translations` CƏDVƏLİ DEYİL
-- ---------------------------------------------------------------------------
--
-- Tərcümə olunası yeganə sahə bir cümləlik təsvirdir. `translations` cədvəli
-- ora JOIN gətirərdi və bir sətir mətn üçün üç sorğu deməkdir. Ad, ünvan və
-- texnologiya siyahısı tərcümə olunmur — onlar xüsusi addır.

CREATE TABLE sites (
    -- Slug: `/sites` səhifəsində lövbər kimi işlənir və seed sətirlərini
    -- təkrar idxaldan qoruyur.
    id           text PRIMARY KEY,

    title        text NOT NULL,
    url          text NOT NULL,

    tagline_en   text NOT NULL DEFAULT '',
    tagline_az   text NOT NULL DEFAULT '',

    -- Texnologiyalar. `text[]`-dir, ayrıca cədvəl deyil: bunlar teq deyil,
    -- yəni nə filtrlənir, nə sayılır — sadəcə sətirdə yazılır.
    stack        text[] NOT NULL DEFAULT '{}',

    -- Sıra sahibindir: "esas (inmytime, sonra maktap, sonra kdcdir)".
    -- Tarixə və ya ada görə sıralamaq bu istəyi ifadə edə bilmir.
    sort_order   int NOT NULL DEFAULT 100,

    -- Saytda görünürmü. Bəzi ünvanlar (test, dev) heç vaxt göstərilməməlidir.
    is_public    boolean NOT NULL DEFAULT true,

    -- Bir sətirlik qeyd: "hostda deyil, Vercel-dədir", "alt repo bizim deyil".
    -- Boş ola bilər.
    note         text,

    created_at   timestamptz NOT NULL DEFAULT now(),
    updated_at   timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER sites_set_updated_at
    BEFORE UPDATE ON sites
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX sites_public_idx ON sites (is_public, sort_order);

-- ---------------------------------------------------------------------------
-- BAŞLANĞIC SƏTİRLƏRİ
-- ---------------------------------------------------------------------------
--
-- Sahibin təsdiqlədiyi siyahı və sıra. Buradakı hər ünvan HƏQİQƏTƏN işləyir;
-- göstərilməyənlər qəsdən yoxdur:
--
--   test.inmytime.me      — yer tutan "hello" səhifəsi, göstəriləsi bir şey yox
--   maktap-dev            — inkişaf mühiti
--   code.inmytime.me      — sahib siyahıya salmadı
--
-- ⚠️ `stack` SİYAHILARI UYDURULMAYIB. Hər biri ya bu repodakı sənədlərdən
-- (maktap, kdc, research-assistant, portfolio), ya da elementin öz
-- teqlərindən gəlir: InMyTime üçün baza `in-my-time` elementində on teq
-- saxlayır (Ably, Docker, Framer Motion, GHCR, Github Actions, Jest,
-- MongoDB, Next.js, Tailwind CSS, TypeScript) və buradakı üçü onların
-- layihəni təyin edən hissəsidir. Qalanını sahib paneldən dəyişə bilər.
INSERT INTO sites (id, title, url, tagline_en, tagline_az, stack, sort_order, note) VALUES
    ('inmytime', 'InMyTime', 'https://inmytime.me',
     'Real-time scheduling and polling — a team project I led.',
     'Real vaxtda cədvəl və sorğu — komandasına rəhbərlik etdiyim layihə.',
     '{Next.js,MongoDB,Ably}', 10, NULL),

    ('maktap', 'Maktap', 'https://maktap.inmytime.me',
     'An educational network: students, teachers and the lessons between them.',
     'Təhsil şəbəkəsi: şagirdlər, müəllimlər və aralarındakı dərslər.',
     '{Django,PostgreSQL,Flutter}', 20, NULL),

    ('kdc', 'KDC', 'https://kdc.inmytime.me',
     'Key distribution centre — symmetric and asymmetric messaging.',
     'Açar paylama mərkəzi — simmetrik və asimmetrik mesajlaşma.',
     '{"Spring Boot",PostgreSQL}', 30, NULL),

    ('research-assistant', 'Research Assistant', 'https://research-assistant.inmytime.me',
     'A search-and-summarise tool. The HTTP layer and the limits are mine; the engine underneath is someone else''s work.',
     'Axtarış və xülasə aləti. HTTP qatı və limitlər mənimdir; altındakı mühərrik başqasının işidir.',
     '{FastAPI,Python,Caddy}', 40, 'upstream'),

    ('astem', 'AstemLab', 'https://astem.inmytime.me',
     'A static site for a lab — moved off my server to Vercel.',
     'Laboratoriya üçün statik sayt — serverimdən Vercel-ə köçürüldü.',
     '{Vercel}', 50, 'vercel'),

    ('portfolio', 'This site', 'https://jamalzadeh.inmytime.me',
     'The site you are on: Next.js, PostgreSQL and an admin panel, deployed from GitHub Actions.',
     'Hazırda baxdığın sayt: Next.js, PostgreSQL və admin paneli, GitHub Actions-dan deploy olunur.',
     '{Next.js,PostgreSQL,Docker}', 60, NULL);
