-- 0002_admin.sql — admin panelinin sxemə gətirdiyi yeganə dəyişiklik.
--
-- Panelin özü üçün cədvəl əlavə OLUNMUR: istifadəçi mühit dəyişənlərindədir
-- (ADMIN_USERNAME + scrypt hash), sessiya isə imzalanmış cookie-dir, yəni nə
-- `admin_users`, nə də `sessions` cədvəli lazımdır.
--
-- Lazım olan tək şey budur: ELEMENTIN VƏ TEQIN id-si DƏYİŞDİRİLƏ BİLMƏLİDİR.
-- id həm də URL-dir (`/projects/guardian-x`); paneldə səhv yazılmış slug-ı
-- düzəltmək real ehtiyacdır. Hazırda ona istinad edən xarici açarlarda yalnız
-- ON DELETE CASCADE var, ON UPDATE yoxdur — yəni `UPDATE items SET id = ...`
-- xarici açar xətası ilə düşərdi və elementi silib yenidən yaratmaq bütün
-- teqlərini, mediasını və tərcümələrini itirərdi.
--
-- `tags.category_id` onsuz da ON UPDATE CASCADE ilə yaradılıb (0001-də);
-- burada qalan dördü eyni qaydaya gətirilir.

ALTER TABLE item_tags DROP CONSTRAINT item_tags_item_id_fkey;
ALTER TABLE item_tags ADD CONSTRAINT item_tags_item_id_fkey
    FOREIGN KEY (item_id) REFERENCES items (id) ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE item_tags DROP CONSTRAINT item_tags_tag_id_fkey;
ALTER TABLE item_tags ADD CONSTRAINT item_tags_tag_id_fkey
    FOREIGN KEY (tag_id) REFERENCES tags (id) ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE media DROP CONSTRAINT media_item_id_fkey;
ALTER TABLE media ADD CONSTRAINT media_item_id_fkey
    FOREIGN KEY (item_id) REFERENCES items (id) ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE item_translations DROP CONSTRAINT item_translations_item_id_fkey;
ALTER TABLE item_translations ADD CONSTRAINT item_translations_item_id_fkey
    FOREIGN KEY (item_id) REFERENCES items (id) ON UPDATE CASCADE ON DELETE CASCADE;
