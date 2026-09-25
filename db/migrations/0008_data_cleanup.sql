-- 0008_data_cleanup.sql — MƏZMUN təmizliyi: admin ünvanları, teqlər, başlıqlar.
--
-- TƏLƏB (2026-09-23, sahib): «sitelar gosterirsen orda admin urlin qetiyyen hec
-- kimi gosterme», «teqler hissesinde 45 kateqoiyasiz qalib olari duzelt»,
-- «ozun appdeki datalara nezaret et hamisina melumatlarin duzgunluyun yoxla
-- sehv meluamtlari duzelt seqliqeye saxla meluamtliarin bos yerlerin doldur».
--
-- ---------------------------------------------------------------------------
-- ⚠️ BU MİQRASİYA SXEMƏ TOXUNMUR — YALNIZ SƏTİRLƏRƏ
-- ---------------------------------------------------------------------------
--
-- 0007-nin dərsi burada tətbiq olunur: «seed sətri sxemi bloklaya bilməməlidir».
-- Orada `site_routes` seed-i mövcud `sites` sətirlərindən asılı idi və sahib
-- paneldən bir saytı silsəydi, MİQRASİYA DÜŞƏRDİ və `DEPLOY_MIGRATE` bütün
-- deploy-u dayandırardı.
--
-- Ona görə aşağıdakı hər ifadə SƏTİR YOXDURSA DA işləyir:
--   · `UPDATE … WHERE id = '…'`  -> sıfır sətir, xəta yox
--   · `DELETE FROM … WHERE …`    -> sıfır sətir, xəta yox
--   · `INSERT … ON CONFLICT DO NOTHING`
--   · teq köçürmələri `ON CONFLICT DO NOTHING` ilə — element artıq hər iki
--     teqi daşıyırsa, təkrar sətir yaranmır
--   · `category_id` yazan hər ifadə kateqoriyanın VARLIĞINI yoxlayır, teq
--     köçürməsi isə hədəf teqin — mənbə teq yalnız hədəf varsa silinir
--
-- ⚠️ 2026-09-25 — BU SİYAHI ƏVVƏL SON İKİ BƏNDSİZ İDİ VƏ YALAN DEYİRDİ.
-- `ON CONFLICT` yalnız TƏKRAR AÇARI tutur, XARİCİ AÇARI yox. CI miqrasiyanı
-- BOŞ bazada işlədir (idxaldan əvvəl) və `INSERT INTO tags … 'frameworks'`
-- `tags_category_id_fkey` ilə düşdü — image göndərilmədi. Yerli sınaq dolu
-- bazada aparılmışdı, yəni boş hal heç vaxt işlənməmişdi. Hostda eyni şey
-- sahib paneldən bir kateqoriyanı silsəydi baş verərdi.
--
-- Yəni sahib paneldən nə silsə, nə yaratsa, bu fayl yenə oturur.

-- ---------------------------------------------------------------------------
-- 1. ADMİN ÜNVANLARI `/sites` AĞACINDAN ÇIXARILIR
-- ---------------------------------------------------------------------------
--
-- Sahibin sözü: «admin urlin qetiyyen hec kimi gosterme».
--
-- 0007 seed-i iki belə sətir gətirmişdi — `maktap` üçün `/admin/` (Django
-- admini) və `portfolio` üçün `/admin`. İkisi də `auth` işarəli idi, yəni
-- ziyarətçi ora basanda giriş formasına düşürdü; amma məsələ onda deyil:
-- idarə panelinin ünvanını saytda YAZMAQ, onu axtarmağa ehtiyac qoymur.
--
-- ⚠️ SİLMƏK KİFAYƏT DEYİL — YENİDƏN YAZILA BİLƏR. Ona görə publik `/sites`
-- səhifəsi də süzgəcdən keçirir (`src/lib/sites-data.ts` → `isAdminPath`),
-- yəni paneldən səhvən əlavə edilən `/admin…` sətri yenə görünməyəcək.
-- İki qat: baza təmiz, səhifə də ehtiyatlı.

DELETE FROM site_routes
WHERE path = '/admin'
   OR path LIKE '/admin/%'
   OR path = '/admin/'
   OR path LIKE '/wp-admin%'
   OR path = '/adminer'
   OR path LIKE '/phpmyadmin%';

-- ---------------------------------------------------------------------------
-- 2. TEQ KATEQORİYALARI
-- ---------------------------------------------------------------------------
--
-- `academic` kateqoriyasının ADI SƏHV İDİ: «Academic Institutions». İçindəki
-- teqlər isə institut deyil, FƏNDİR — cryptography, geometry, number-theory,
-- probability, statistics. İnstitutlar onsuz da `organizations`-dadır
-- (ada-university, bhos, ufaz…). Ad məzmuna uyğunlaşdırılır.

UPDATE tag_categories SET name = 'Academic Subjects' WHERE id = 'academic';

-- `tools` adı «Dev Tools» idi və içinə indi apparat da düşür (raspberry-pi).
UPDATE tag_categories SET name = 'Tools & Hardware' WHERE id = 'tools';

-- ---------------------------------------------------------------------------
-- 3. TƏKRAR TEQLƏR BİRLƏŞDİRİLİR
-- ---------------------------------------------------------------------------
--
-- ⚠️ SƏBƏB ÖLÇÜLDÜ. `public/tags/about.json` teqləri TƏYİN edir, elementlər
-- isə teqlərə İSTİNAD edir. İdxal (`scripts/import-json.mjs --create-missing-tags`)
-- istinad edilən, amma təyin edilməyən teqləri `uncategorized`-də yaradır.
-- Nəticə 45 sətir oldu — və onların bir hissəsi onsuz da mövcud olan teqin
-- BAŞQA YAZILIŞI idi:
--
--     tag                      element sayı     təkrarı
--     algorithms                    13          algorithm (0)
--     graphs                         7          graph (0)
--     dynamic-programming            6          dp (0)
--     tailwind-css                   2          tailwind (0)
--     mongodb                        1          mongo (0)
--     nextjs, nextjs-14              1+1        next-js (1)
--     bootstrap-5                    1          bootstrap (0)
--     worldskills                    1          world-skills (0)
--     database_administration        1          database-administration (0)
--     gemini-ai                      1          gemini (1)
--     entrepreneurship               1          entrepreneur (?)
--     kmp                            1          (Kotlin Multiplatform — qalır)
--
-- Diqqət: TƏYİN EDİLMİŞ nüsxələrin demək olar hamısında SIFIR element var.
-- Yəni sayt «Algorithm» adlı boş bir teq və «Algorithms» adlı 13 elementli
-- ayrı bir teq göstərirdi.
--
-- İki istiqamət var və hansının seçildiyi hər sətirdə yazılıb:
--   A) İŞLƏNƏN id saxlanılır, düzgün kateqoriyaya köçürülür, boş nüsxə silinir
--   B) İŞLƏNMƏYƏN id daha yaxşıdırsa (yazılış qaydası), istinadlar ona
--      köçürülür və köhnəsi silinir

-- --- A: işlənən id qalır ----------------------------------------------------

UPDATE tags SET category_id = 'competitive_programming', name = 'Algorithms'
WHERE id = 'algorithms'
  AND EXISTS (SELECT 1 FROM tag_categories WHERE id = 'competitive_programming');
DELETE FROM tags WHERE id = 'algorithm';

UPDATE tags SET category_id = 'competitive_programming', name = 'Graphs'
WHERE id = 'graphs'
  AND EXISTS (SELECT 1 FROM tag_categories WHERE id = 'competitive_programming');
DELETE FROM tags WHERE id = 'graph';

UPDATE tags SET category_id = 'competitive_programming', name = 'Dynamic Programming'
WHERE id = 'dynamic-programming'
  AND EXISTS (SELECT 1 FROM tag_categories WHERE id = 'competitive_programming');
-- `dp` qısaltması ad kimi oxunmur («Dp»), tam adı olan sətir işlənir.
DELETE FROM tags WHERE id = 'dp';

UPDATE tags SET category_id = 'frameworks', name = 'Tailwind CSS' WHERE id = 'tailwind-css'
  AND EXISTS (SELECT 1 FROM tag_categories WHERE id = 'frameworks');
DELETE FROM tags WHERE id = 'tailwind';

UPDATE tags SET category_id = 'data', name = 'MongoDB' WHERE id = 'mongodb'
  AND EXISTS (SELECT 1 FROM tag_categories WHERE id = 'data');
DELETE FROM tags WHERE id = 'mongo';

-- --- B: istinadlar daha yaxşı id-yə köçürülür -------------------------------
--
-- Köçürmə həmişə eyni üç addımdır: hədəf teqin varlığını təmin et, istinadları
-- köçür (toqquşma olarsa at), mənbəyi sil.

-- `next-js` (adı onsuz da «Next.js») saxlanılır; `nextjs` və versiyalı
-- `nextjs-14` ona bağlanır. Versiya nömrəsi teqdə köhnəlir: layihə Next 15-ə
-- keçsə, teq yalan deyər.
INSERT INTO tags (id, name, category_id)
SELECT 'next-js', 'Next.js', 'frameworks'
WHERE EXISTS (SELECT 1 FROM tag_categories WHERE id = 'frameworks')
ON CONFLICT (id) DO NOTHING;
UPDATE tags SET category_id = 'frameworks', name = 'Next.js' WHERE id = 'next-js'
  AND EXISTS (SELECT 1 FROM tag_categories WHERE id = 'frameworks');
INSERT INTO item_tags (item_id, tag_id)
SELECT item_id, 'next-js' FROM item_tags WHERE tag_id IN ('nextjs', 'nextjs-14')
  AND EXISTS (SELECT 1 FROM tags WHERE id = 'next-js')
ON CONFLICT DO NOTHING;
DELETE FROM tags WHERE id IN ('nextjs', 'nextjs-14')
  AND EXISTS (SELECT 1 FROM tags WHERE id = 'next-js');

-- `bootstrap-5` -> `bootstrap`: eyni səbəb, versiya teqdə qalmamalıdır.
INSERT INTO tags (id, name, category_id)
SELECT 'bootstrap', 'Bootstrap', 'frameworks'
WHERE EXISTS (SELECT 1 FROM tag_categories WHERE id = 'frameworks')
ON CONFLICT (id) DO NOTHING;
INSERT INTO item_tags (item_id, tag_id)
SELECT item_id, 'bootstrap' FROM item_tags WHERE tag_id = 'bootstrap-5'
  AND EXISTS (SELECT 1 FROM tags WHERE id = 'bootstrap')
ON CONFLICT DO NOTHING;
DELETE FROM tags WHERE id = 'bootstrap-5'
  AND EXISTS (SELECT 1 FROM tags WHERE id = 'bootstrap');

-- `worldskills` -> `world-skills`: defis üslubu bütün digər id-lərdədir.
INSERT INTO tags (id, name, category_id)
SELECT 'world-skills', 'WorldSkills', 'organizations'
WHERE EXISTS (SELECT 1 FROM tag_categories WHERE id = 'organizations')
ON CONFLICT (id) DO NOTHING;
UPDATE tags SET name = 'WorldSkills', category_id = 'organizations' WHERE id = 'world-skills'
  AND EXISTS (SELECT 1 FROM tag_categories WHERE id = 'organizations');
INSERT INTO item_tags (item_id, tag_id)
SELECT item_id, 'world-skills' FROM item_tags WHERE tag_id = 'worldskills'
  AND EXISTS (SELECT 1 FROM tags WHERE id = 'world-skills')
ON CONFLICT DO NOTHING;
DELETE FROM tags WHERE id = 'worldskills'
  AND EXISTS (SELECT 1 FROM tags WHERE id = 'world-skills');

-- `database_administration` -> `database-administration`: alt xətt bu bazada
-- yeganə idi.
INSERT INTO tags (id, name, category_id)
SELECT 'database-administration', 'Database Administration', 'data'
WHERE EXISTS (SELECT 1 FROM tag_categories WHERE id = 'data')
ON CONFLICT (id) DO NOTHING;
INSERT INTO item_tags (item_id, tag_id)
SELECT item_id, 'database-administration' FROM item_tags WHERE tag_id = 'database_administration'
  AND EXISTS (SELECT 1 FROM tags WHERE id = 'database-administration')
ON CONFLICT DO NOTHING;
DELETE FROM tags WHERE id = 'database_administration'
  AND EXISTS (SELECT 1 FROM tags WHERE id = 'database-administration');

-- `gemini-ai` -> `gemini`: eyni model, iki ad.
INSERT INTO tags (id, name, category_id)
SELECT 'gemini', 'Gemini', 'ai_ml'
WHERE EXISTS (SELECT 1 FROM tag_categories WHERE id = 'ai_ml')
ON CONFLICT (id) DO NOTHING;
INSERT INTO item_tags (item_id, tag_id)
SELECT item_id, 'gemini' FROM item_tags WHERE tag_id = 'gemini-ai'
  AND EXISTS (SELECT 1 FROM tags WHERE id = 'gemini')
ON CONFLICT DO NOTHING;
DELETE FROM tags WHERE id = 'gemini-ai'
  AND EXISTS (SELECT 1 FROM tags WHERE id = 'gemini');

-- `entrepreneurship` -> `entrepreneur`: biri sahə, biri adam, amma saytda
-- ikisi eyni şeyi süzür.
INSERT INTO tags (id, name, category_id)
SELECT 'entrepreneur', 'Entrepreneurship', 'common'
WHERE EXISTS (SELECT 1 FROM tag_categories WHERE id = 'common')
ON CONFLICT (id) DO NOTHING;
UPDATE tags SET name = 'Entrepreneurship' WHERE id = 'entrepreneur';
INSERT INTO item_tags (item_id, tag_id)
SELECT item_id, 'entrepreneur' FROM item_tags WHERE tag_id = 'entrepreneurship'
  AND EXISTS (SELECT 1 FROM tags WHERE id = 'entrepreneur')
ON CONFLICT DO NOTHING;
DELETE FROM tags WHERE id = 'entrepreneurship'
  AND EXISTS (SELECT 1 FROM tags WHERE id = 'entrepreneur');

-- ---------------------------------------------------------------------------
-- 4. QALAN KATEQORİYASIZ TEQLƏR YERİNƏ QOYULUR
-- ---------------------------------------------------------------------------

-- proqramlaşdırma dilləri
UPDATE tags SET category_id = 'programming_languages' WHERE id IN ('kotlin')
  AND EXISTS (SELECT 1 FROM tag_categories WHERE id = 'programming_languages');

-- çərçivələr və kitabxanalar
UPDATE tags SET category_id = 'frameworks' WHERE id IN (
    'compose-multiplatform', 'ktor', 'koin', 'room-kmp', 'kmp',
    'libgdx', 'gwt', 'threejs', 'framer-motion', 'chart-js',
    'datatables', 'jquery'
)
  AND EXISTS (SELECT 1 FROM tag_categories WHERE id = 'frameworks');

-- mühəndislik anlayışları
UPDATE tags SET category_id = 'software_engineering' WHERE id IN (
    'mvc-pattern', 'coroutines', 'sftp-deploy', 'game-development'
)
  AND EXISTS (SELECT 1 FROM tag_categories WHERE id = 'software_engineering');

-- xidmətlər
UPDATE tags SET category_id = 'services' WHERE id IN ('github-actions', 'sms-gateway')
  AND EXISTS (SELECT 1 FROM tag_categories WHERE id = 'services');

-- alətlər və apparat
UPDATE tags SET category_id = 'tools' WHERE id IN ('gradle', 'jest', 'raspberry-pi')
  AND EXISTS (SELECT 1 FROM tag_categories WHERE id = 'tools');

-- akademik fənlər — kriptoqrafiya anlayışları
UPDATE tags SET category_id = 'academic' WHERE id IN (
    'aes', 'rsa', 'symmetric', 'asymmetric', 'cipher-block-modes'
)
  AND EXISTS (SELECT 1 FROM tag_categories WHERE id = 'academic');

-- ümumi maraq sahələri
UPDATE tags SET category_id = 'common' WHERE id IN (
    'agritech', 'solar-power', 'scientific', 'desktop-gaming',
    'technical-interview'
)
  AND EXISTS (SELECT 1 FROM tag_categories WHERE id = 'common');

-- `kdc` sahibin öz layihəsinin adıdır — `guardian-x` kimi, o da
-- `organizations`-dadır. İkisi də «kimin işi» sualına cavab verir.
UPDATE tags SET category_id = 'organizations' WHERE id = 'kdc'
  AND EXISTS (SELECT 1 FROM tag_categories WHERE id = 'organizations');

-- ---------------------------------------------------------------------------
-- 5. TEQ ADLARI — BÖYÜK-KİÇİK HƏRF VƏ MARKA YAZILIŞI
-- ---------------------------------------------------------------------------
--
-- ⚠️ BU, KOSMETİKA DEYİL. Adlar idxal zamanı id-dən avtomatik qurulmuşdu
-- (`tailwind-css` -> «Tailwind Css»), yəni saytda VƏ generasiya edilən CV-nin
-- «Bacarıqlar» sətrində məhz belə görünürdü: «Aes · Rsa · Mongodb · Github».
-- İşə götürən adam CV-də «Mongodb» oxuyanda bunu diqqətsizlik sayır.

-- kateqoriyasızlardan gələnlər
UPDATE tags SET name = 'AES'                   WHERE id = 'aes';
UPDATE tags SET name = 'RSA'                   WHERE id = 'rsa';
UPDATE tags SET name = 'GWT'                   WHERE id = 'gwt';
UPDATE tags SET name = 'jQuery'                WHERE id = 'jquery';
UPDATE tags SET name = 'libGDX'                WHERE id = 'libgdx';
UPDATE tags SET name = 'Three.js'              WHERE id = 'threejs';
UPDATE tags SET name = 'Chart.js'              WHERE id = 'chart-js';
UPDATE tags SET name = 'DataTables'            WHERE id = 'datatables';
UPDATE tags SET name = 'GitHub Actions'        WHERE id = 'github-actions';
UPDATE tags SET name = 'SMS Gateway'           WHERE id = 'sms-gateway';
UPDATE tags SET name = 'SFTP Deploy'           WHERE id = 'sftp-deploy';
UPDATE tags SET name = 'MVC Pattern'           WHERE id = 'mvc-pattern';
UPDATE tags SET name = 'Kotlin Multiplatform'  WHERE id = 'kmp';
UPDATE tags SET name = 'Room (KMP)'            WHERE id = 'room-kmp';
UPDATE tags SET name = 'AgriTech'              WHERE id = 'agritech';
UPDATE tags SET name = 'WeCrypt (KDC)'         WHERE id = 'kdc';

-- artıq kateqoriyada olan, amma adı avtomatik qurulmuş teqlər
UPDATE tags SET name = 'C#'                    WHERE id = 'c-sharp';
UPDATE tags SET name = 'MySQL'                 WHERE id = 'mysql';
UPDATE tags SET name = 'PostgreSQL'            WHERE id = 'postgresql';
UPDATE tags SET name = 'Oracle'                WHERE id = 'oracle';
UPDATE tags SET name = 'GitHub'                WHERE id = 'github';
UPDATE tags SET name = 'AlwaysData'            WHERE id = 'alwaysdata';
UPDATE tags SET name = 'Generative AI'         WHERE id = 'generative-ai';
UPDATE tags SET name = 'Whisper AI'            WHERE id = 'whisper-ai';
UPDATE tags SET name = 'DeepLearning.AI'       WHERE id = 'deeplearning-ai';
UPDATE tags SET name = 'ABB'                   WHERE id = 'abb';
UPDATE tags SET name = 'AEGEE'                 WHERE id = 'aegee';
UPDATE tags SET name = 'IEEE'                  WHERE id = 'ieee';
UPDATE tags SET name = 'ICSC'                  WHERE id = 'icsc';
UPDATE tags SET name = 'ARTI'                  WHERE id = 'arti';
UPDATE tags SET name = 'UFU'                   WHERE id = 'ufu';
UPDATE tags SET name = '4Sİ Akademiyası'       WHERE id = '4sim';
UPDATE tags SET name = 'E-Olymp'               WHERE id = 'eolymp';
UPDATE tags SET name = 'Bir Könüllü'           WHERE id = 'bir-konullu';
UPDATE tags SET name = 'Buta Grup'             WHERE id = 'buta-group';
UPDATE tags SET name = 'ERP-Systems'           WHERE id = 'erp-systems';
UPDATE tags SET name = 'Guardian_X'            WHERE id = 'guardian-x';
UPDATE tags SET name = 'ADA University'        WHERE id = 'ada-university';

-- ---------------------------------------------------------------------------
-- 6. ELEMENT BAŞLIQLARI
-- ---------------------------------------------------------------------------
--
-- Bu başlıqlar saytın siyahılarında və CV-də olduğu kimi çıxır. Dördü PLATFORMA
-- adı daşıyırdı («Oracle», «Coursera», «Turkcell», «Testdome») — yəni sətir
-- nəyin qazanıldığını demirdi, yalnız haradan gəldiyini. Biri isə yazı
-- səhvi idi, biri təkrar.

-- Yazı səhvi: «Certiffications».
UPDATE items SET title = 'HackerRank Skill Certifications'
WHERE id = 'hackerrank' AND title = 'HackerRank Certiffications';

-- «Udemy: Udemy» — idxalın qoyduğu təkrar.
UPDATE items SET title = 'Udemy: Mobile, Architecture & Backend Track'
WHERE id = 'udemy' AND title = 'Udemy: Udemy';

-- Marka yazılışı: şirkət öz adını «TestDome» yazır.
UPDATE items SET title = 'TestDome: PHP Certification' WHERE id = 'testdome';

UPDATE items SET title = 'Oracle MySQL Certification Path' WHERE id = 'oracle';

UPDATE items SET title = 'Machine Learning — Stanford & DeepLearning.AI'
WHERE id = 'coursera';

UPDATE items SET title = 'Turkcell «Geleceği Yazanlar»: Web Programming 101–201'
WHERE id = 'turkcell';

-- Başlıq yarışmanın azərbaycanca adı idi və ingiliscə səhifədə tək başına
-- heç nə demirdi. Ad saxlanılır, amma nəyin nə olduğu ilə birlikdə.
UPDATE items SET title = 'BHOS Mathematics Competition — «Bu bizə harda lazım olacaq?»'
WHERE id = 'math-competition-bhos';

-- Şəhərin adı bir elementin içində iki cür yazılmışdı: başlıqda «Sumgait»,
-- `place`-də «Sumgayit». Rəsmi universitet adı «Sumgait State University»
-- olduğu üçün mətndə o qalır, yer adı isə id ilə eyniləşdirilir.
UPDATE items
SET details = jsonb_set(details, '{place}', '"Sumgayit, Azerbaijan"')
WHERE id = 'sumgayit-cup-programming' AND details ? 'place';

-- ---------------------------------------------------------------------------
-- 7. BOŞ SƏTİR DƏYƏRLƏRİ `details`-DƏN ÇIXARILIR
-- ---------------------------------------------------------------------------
--
-- ⚠️ BOŞ SƏTİR «YOX» DEMƏK DEYİL — «VAR, AMMA BOŞDUR» DEMƏKDİR, və şablon
-- bunu ayırd etməyə məcbur olur. Altı layihədə `app_store_url: ""`,
-- `play_store_url: ""`, dördündə `release_url: ""`, birində `web_url: ""`
-- vardı — cəmi 17 sahə. Açar ÜMUMİYYƏTLƏ olmasa, şablonun sualı sadədir:
-- «varmı?».
--
-- `-` operatoru olmayan açarı sakitcə buraxır, yəni təkrar işlətmək
-- təhlükəsizdir.

UPDATE items
SET details = details - 'app_store_url'
WHERE details ->> 'app_store_url' = '';

UPDATE items
SET details = details - 'play_store_url'
WHERE details ->> 'play_store_url' = '';

UPDATE items
SET details = details - 'release_url'
WHERE details ->> 'release_url' = '';

UPDATE items
SET details = details - 'web_url'
WHERE details ->> 'web_url' = '';

UPDATE items
SET details = details - 'documentation'
WHERE details ->> 'documentation' = '';
