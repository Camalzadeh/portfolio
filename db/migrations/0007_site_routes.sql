-- 0007_site_routes.sql — hər saytın YOL XƏRİTƏSİ.
--
-- TƏLƏB (2026-09-22): «bu sites dedime sene orda dedim sene tree kimi her
-- sitein mapi kimi olsun yeni hansi roputelari var hardan hara getmek olur».
--
-- 0006 saytın ADRESİNİ saxlayırdı; bu, onun İÇİNİ saxlayır.
--
-- ---------------------------------------------------------------------------
-- AĞAC ÜÇÜN `parent_id` SÜTUNU YOXDUR — VƏ BU, QƏSDƏNDİR
-- ---------------------------------------------------------------------------
--
-- Ağac YOLUN ÖZÜNDƏN qurulur: `/polls/create`-in valideyni `/polls`-dur, çünki
-- o, ən uzun saxlanılan prefiksdir. `parent_id` sütunu eyni məlumatı İKİNCİ
-- dəfə saxlayardı və iki nüsxə bir gün fərqlənərdi — məsələn yol dəyişəndə
-- valideyn köhnə qalar və panel heç nə deməzdi.
--
-- Nəticə: sətirlər sıravidir, ağac oxuma anında qurulur (`sites-data.ts`).
-- Valideyni saxlanılmayan yol (məsələn yalnız `/polls/create` var, `/polls`
-- yox) UYDURULUR — göstərilir, amma link verilmir.
--
-- ---------------------------------------------------------------------------
-- `kind` NƏ DEMƏKDİR
-- ---------------------------------------------------------------------------
--
-- Hər yol eyni cür ziyarət edilmir və səhifə bunu göstərməlidir, yoxsa
-- ziyarətçi giriş tələb edən ünvana basıb login formasına düşür və bunu qüsur
-- sanır.
--
--   page    — açıq səhifə, birbaşa açılır
--   auth    — var, amma giriş tələb edir (ÖLÇÜLDÜ: 302 -> /auth)
--   dynamic — parametrli yol (`/polls/<id>`), konkret ünvan yoxdur
--   api     — maşın üçün cavab (JSON), brauzerdə göstərməyə bir şey yoxdur

CREATE TABLE site_routes (
    id           serial PRIMARY KEY,

    -- Sayt silinəndə onun yolları da gedir: sahibsiz yol heç nəyə aid deyil.
    site_id      text NOT NULL REFERENCES sites(id) ON DELETE CASCADE,

    -- `/` ilə başlayan nisbi yol. Domen BURADA YOXDUR — o, `sites.url`-dadır
    -- və domen dəyişəndə on sətri yox, bir sətri düzəltmək lazımdır.
    path         text NOT NULL,

    label_en     text NOT NULL DEFAULT '',
    label_az     text NOT NULL DEFAULT '',

    kind         text NOT NULL DEFAULT 'page'
                 CHECK (kind IN ('page', 'auth', 'dynamic', 'api')),

    -- Qardaşlar arasında sıra. Əlifba sırası menyunun sırasını ifadə edə bilmir.
    sort_order   int NOT NULL DEFAULT 100,

    created_at   timestamptz NOT NULL DEFAULT now(),
    updated_at   timestamptz NOT NULL DEFAULT now(),

    -- Eyni saytda eyni yol iki dəfə olmamalıdır: ağacda iki eyni budaq
    -- görünərdi və hansının redaktə olunduğu bilinməzdi.
    UNIQUE (site_id, path),

    -- Yol `/` ilə başlamalıdır. Bu olmasa `about` və `/about` iki ayrı sətir
    -- olardı və ağac onları qohum saymazdı.
    CONSTRAINT site_routes_path_shape CHECK (path LIKE '/%')
);

CREATE TRIGGER site_routes_set_updated_at
    BEFORE UPDATE ON site_routes
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX site_routes_site_idx ON site_routes (site_id, sort_order, path);

-- ---------------------------------------------------------------------------
-- BAŞLANĞIC SƏTİRLƏRİ
-- ---------------------------------------------------------------------------
--
-- ⚠️ HƏR YOL YOXLANILIB. Bu siyahı təxmin deyil: 2026-09-22-də hər ünvana
-- HTTP sorğusu göndərilib və cavab kodu qeyd olunub. Yoxlanmayan yol bura
-- salınmayıb — saytda göstərilən, amma açılmayan link, olmayan linkdən pisdir.
--
-- Mənbələr: `inmytime/repo/app/`, `kdc/repo/.../controllers/`,
-- `research-assistant/server/app/main.py`, `portfolio/repo/src/app/`, və
-- maktap üçün öz ana səhifəsinin naviqasiyası (repo bu maşında yoxdur).

INSERT INTO site_routes (site_id, path, label_en, label_az, kind, sort_order) VALUES
    -- InMyTime — Next.js. `/polls/[id]` dinamikdir, ona görə linki yoxdur.
    ('inmytime', '/',             'Landing',        'Giriş səhifəsi',   'page',    10),
    ('inmytime', '/home',         'Dashboard',      'İş masası',        'page',    20),
    ('inmytime', '/polls',        'Polls',          'Sorğular',         'dynamic', 30),
    ('inmytime', '/polls/create', 'Create a poll',  'Sorğu yarat',      'page',    40),

    -- Maktap — Django. Ana səhifə çoxdilli (`?lang=az|en|ru`).
    ('maktap', '/',         'Home',            'Ana səhifə',     'page', 10),
    ('maktap', '/about/',   'About',           'Haqqımızda',     'page', 20),
    ('maktap', '/faq/',     'FAQ',             'Suallar',        'page', 30),
    ('maktap', '/contact/', 'Contact',         'Əlaqə',          'page', 40),
    ('maktap', '/terms/',   'Terms',           'Şərtlər',        'page', 50),
    ('maktap', '/privacy/', 'Privacy',         'Məxfilik',       'page', 60),
    ('maktap', '/admin/',   'Django admin',    'Django paneli',  'auth', 70),

    -- KDC — Spring Boot. Kök ünvan `/auth`-a yönləndirir; qalanı giriş tələb
    -- edir (ölçüldü: 302 -> /auth).
    ('kdc', '/auth',    'Sign in',        'Giriş',            'page', 10),
    ('kdc', '/inbox',   'Inbox',          'Gələnlər',         'auth', 20),
    ('kdc', '/message', 'Send a message', 'Mesaj göndər',     'auth', 30),
    ('kdc', '/encrypt', 'Encrypt',        'Şifrələ',          'auth', 40),
    ('kdc', '/decrypt', 'Decrypt',        'Şifrəni aç',       'auth', 50),

    -- Research Assistant — FastAPI. HTTP qatı bizimdir, mühərrik yuxarı
    -- repodandır (`note = 'upstream'`).
    ('research-assistant', '/',            'Search',        'Axtarış',        'page', 10),
    ('research-assistant', '/api/ask',     'Ask (POST)',    'Sorğu (POST)',   'api',  20),
    ('research-assistant', '/api/status',  'Status',        'Vəziyyət',       'api',  30),
    ('research-assistant', '/healthz',     'Health check',  'Sağlamlıq',      'api',  40),

    -- AstemLab — Vercel, üç dil. Yollar öz `sitemap.xml`-indən götürülüb.
    ('astem', '/en',             'English',      'İngiliscə',   'page', 10),
    ('astem', '/az',             'Azerbaijani',  'Azərbaycanca', 'page', 20),
    ('astem', '/ru',             'Russian',      'Rusca',        'page', 30),
    ('astem', '/en/technology',  'Technology',   'Texnologiya',  'page', 40),
    ('astem', '/en/solutions',   'Solutions',    'Həllər',       'page', 50),
    ('astem', '/en/impact',      'Impact',       'Təsir',        'page', 60),
    ('astem', '/en/feasibility', 'Feasibility',  'Mümkünlük',    'page', 70),
    ('astem', '/en/deck',        'Deck',         'Təqdimat',     'page', 80),
    ('astem', '/en/about',       'About',        'Haqqında',     'page', 90),
    ('astem', '/en/contact',     'Contact',      'Əlaqə',        'page', 100),

    -- Bu sayt.
    ('portfolio', '/',           'Home',       'Ana səhifə',  'page', 10),
    ('portfolio', '/experience', 'Experience', 'Təcrübə',     'page', 20),
    ('portfolio', '/projects',   'Projects',   'Layihələr',   'page', 30),
    ('portfolio', '/academic',   'Academic',   'Akademik',    'page', 40),
    ('portfolio', '/sites',      'Sites',      'Saytlar',     'page', 50),
    ('portfolio', '/cv',         'CV archive', 'CV arxivi',   'page', 60),
    ('portfolio', '/admin',      'Admin',      'Panel',       'auth', 70);
