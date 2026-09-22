-- 0005_cv_files.sql — CV arxivi: hazır fayllar, DOCX, və saytda görünmə seçimi.
--
-- TƏLƏB (2026-09-22): "men db den sece bilmeli olmaliyam hansi cvler dussun",
-- "cv generasiya olunanda mutleq onun hem docx formasi hemde pdf formasi
-- olmalidir", "olarin hamisi sayta dusmelidi".
--
-- 0004 bir sual üçün qurulmuşdu: "hansı versiya AKTİVDİR" — yəni hər dildə bir
-- CV. İndi iki sual var və ikincisi birincidən böyükdür: sahibin onilliklər
-- boyu yığdığı ON KATEQORİYA CV (Flutter, Java, Backend, AI, …) saytda arxiv
-- kimi durmalıdır, hər biri həm PDF, həm DOCX.
--
-- ---------------------------------------------------------------------------
-- NİYƏ YENİ CƏDVƏL DEYİL
-- ---------------------------------------------------------------------------
--
-- "Hazır fayl" ilə "paneldə generasiya edilmiş versiya" eyni şeyin iki
-- mənbəyidir: ikisi də bir dildə, bir adla, bir tarixlə duran CV-dir və ikisi
-- də saytda eyni siyahıda görünür. Ayrı cədvəl olsaydı, sayt iki siyahını
-- birləşdirib sıralamalı olardı və "hansı aktivdir" sualı iki yerdə cavab
-- verərdi.
--
-- Fərqi `kind` sütunu daşıyır:
--
--   generated — məzmunu `snapshot`-dadır, PDF/DOCX SERVERDƏ yaradılır
--   file      — məzmun fayldadır, `snapshot` yalnız adı/rolu saxlayır
--
-- ---------------------------------------------------------------------------
-- `is_active` İLƏ `is_public` FƏRQLİDİR
-- ---------------------------------------------------------------------------
--
--   is_active — "bu dildə ƏSAS CV budur". Hər dildə BİR dənə (0004-dəki
--               qismən unikal indeks), ana səhifədəki "CV yüklə" düyməsi ona
--               gedir.
--   is_public — "arxiv siyahısında görünsün". İstənilən sayda ola bilər.
--
-- İkisini bir sütunla etmək mümkün deyildi: sahib on CV-ni saytda göstərmək,
-- amma birini "əsas" saymaq istəyir.

ALTER TABLE cv_versions
    ADD COLUMN kind text NOT NULL DEFAULT 'generated'
        CHECK (kind IN ('generated', 'file')),
    ADD COLUMN is_public boolean NOT NULL DEFAULT false,
    ADD COLUMN docx_path text;

-- Mövcud versiyalar (əgər varsa) generasiya edilmişdir və onlar üçün davranış
-- dəyişmir: `is_active` olan onsuz da saytda görünür.
UPDATE cv_versions SET is_public = true WHERE is_active;

-- ---------------------------------------------------------------------------
-- YOL YOXLAMASI: `media/` YANINA `cv/` ƏLAVƏ OLUNUR
-- ---------------------------------------------------------------------------
--
-- 0004-də `pdf_path` yalnız `media/%` ola bilərdi, çünki o vaxt yeganə mənbə
-- panelə yüklənən fayl idi və yoxlama paneli repo fayllarından qoruyurdu.
--
-- İndi ikinci mənbə var: `public/cv/` — image-in içində gələn, sahibin
-- illərlə yazdığı CV faylları. Onları media volume-una köçürmək mümkün idi,
-- amma o halda hər yeni mühit (yerli inkişaf, hostun bərpası) faylsız
-- qalardı; image ilə gələn fayl isə həmişə oradadır.
--
-- ⚠️ SİLMƏ QORUMASI YOXLAMADA DEYİL, KODDADIR: `media-store.ts`-dəki
-- `isManagedPath()` yalnız `media/…` yollarını silir, `cv/…`-ya TOXUNMUR.
-- Yəni bu yoxlamanı genişlətmək repo fayllarını silinən etmir.
ALTER TABLE cv_versions DROP CONSTRAINT IF EXISTS cv_versions_pdf_path_check;

ALTER TABLE cv_versions
    ADD CONSTRAINT cv_versions_pdf_path_check
        CHECK (pdf_path IS NULL OR pdf_path LIKE 'media/%' OR pdf_path LIKE 'cv/%'),
    ADD CONSTRAINT cv_versions_docx_path_check
        CHECK (docx_path IS NULL OR docx_path LIKE 'media/%' OR docx_path LIKE 'cv/%');

-- `file` növündə heç olmasa bir fayl olmalıdır — nə PDF, nə DOCX olan sətir
-- saytda adı olan, amma açıla bilməyən sətir kimi görünərdi.
ALTER TABLE cv_versions
    ADD CONSTRAINT cv_versions_file_has_document
        CHECK (kind <> 'file' OR pdf_path IS NOT NULL OR docx_path IS NOT NULL);

-- Arxiv siyahısı bu sıra ilə oxunur; indeks onu ucuzlaşdırır.
CREATE INDEX cv_versions_public_idx ON cv_versions (is_public, lang);
