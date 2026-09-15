-- 0001_init.sql — portfolio CMS-in ilk sxemi.
--
-- Dizayn qərarları burada, kodda yox, çünki bunlar sonradan "niyə belədir"
-- sualını doğuracaq yerlərdir:
--
-- 1. `items.details` JSONB-dir. Element sxemi SABIT DEYIL — mövcud 32
--    elementdə 40 fərqli açar var və növə görə dəyişir (oyun layihəsində
--    gameplay_features, kriptoqrafiyada cryptographic_blueprint, backend
--    layihəsində api_endpoints). 40 sütunlu, yarısı NULL cədvəl səhv model
--    olardı. Sabit və üzərində sıralama/filtr aparılan sahələr sütundur;
--    qalanı details-dədir və GIN indeksi ilə sorğulana bilir.
--
-- 2. Teq `count` sütunu QƏSDƏN YOXDUR. Köhnə tags.json onu saxlayırdı.
--    Saxlanan sayğac köhnəlir — elementi silirsən, say olduğu kimi qalır.
--    137 teq üçün COUNT(*) qiyməti sıfıra yaxındır; hesabla, saxlama.
--
-- 3. media-da iki ayrı sütun var: storage_path (volume-dakı fayl) və
--    external_url (köhnə JSON-dakı type:"url" yazıları, məsələn LinkedIn
--    postu). Biri fayl, biri linkdir; eyni sütuna yığmaq sonra "bu yol
--    diskdədir, yoxsa internetdə?" sualını hər oxunuşda yaradardı.
--    CHECK məhdudiyyəti ikisinin qarışmasına imkan vermir.
--
-- 4. item_translations mövcud boşluğu bağlayır: hazırda 32 elementin heç
--    birində title_az/description_az yoxdur, yəni sayt AZ-a keçəndə menyu
--    tərcümə olunur, məzmun ingiliscə qalır.

-- ---------------------------------------------------------------------------
-- ümumi
-- ---------------------------------------------------------------------------

CREATE FUNCTION set_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------------
-- teqlər
-- ---------------------------------------------------------------------------

CREATE TABLE tag_categories (
    id          text PRIMARY KEY,
    name        text NOT NULL,
    icon        text,               -- lucide ikon adı, məsələn "code"
    color       text,               -- hex, UI-dakı vurğu rəngi
    sort_index  integer NOT NULL DEFAULT 0
);

CREATE TABLE tags (
    id          text PRIMARY KEY,
    name        text NOT NULL,
    category_id text NOT NULL REFERENCES tag_categories(id) ON UPDATE CASCADE,
    icon_path   text                -- media volume-una nisbi yol
);

CREATE INDEX tags_category_idx ON tags (category_id);

-- ---------------------------------------------------------------------------
-- elementlər
-- ---------------------------------------------------------------------------

CREATE TABLE items (
    id            text PRIMARY KEY,        -- slug: "guardian-x"
    type          text NOT NULL CHECK (type IN ('project', 'experience', 'academic')),
    subtype       text,                    -- research | courses | hackathon | ...
    title         text NOT NULL,
    description   text,

    -- Tarix üç ayrı sütundur, date DEYIL: mənbə datasında gün, bəzən də ay
    -- yoxdur ("2026-02, günü bilinmir"). Bunu bir date sütununda saxlamaq
    -- ayın 1-ini uydurmaq demək olardı.
    date_year     integer,
    date_month    integer CHECK (date_month BETWEEN 1 AND 12),
    date_day      integer CHECK (date_day BETWEEN 1 AND 31),

    published     boolean NOT NULL DEFAULT true,
    sort_index    integer NOT NULL DEFAULT 0,

    details       jsonb NOT NULL DEFAULT '{}'::jsonb,

    -- Köhnə fayl sistemindəki qovluq. Media köçürüləndən sonra da saxlanılır:
    -- import-un nədən gəldiyini izləmək üçün yeganə bağdır.
    legacy_folder text,

    created_at    timestamptz NOT NULL DEFAULT now(),
    updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX items_type_idx      ON items (type, subtype);
CREATE INDEX items_date_idx      ON items (date_year DESC NULLS LAST, date_month DESC NULLS LAST);
CREATE INDEX items_details_idx   ON items USING gin (details);
CREATE INDEX items_published_idx ON items (published) WHERE published;

CREATE TRIGGER items_set_updated_at
    BEFORE UPDATE ON items
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE item_tags (
    item_id text NOT NULL REFERENCES items (id) ON DELETE CASCADE,
    tag_id  text NOT NULL REFERENCES tags  (id) ON DELETE CASCADE,
    PRIMARY KEY (item_id, tag_id)
);

-- Teq üzrə axtarış (TagExplorer, Skills) bu istiqamətdə gedir.
CREATE INDEX item_tags_tag_idx ON item_tags (tag_id);

-- ---------------------------------------------------------------------------
-- media
-- ---------------------------------------------------------------------------

-- kind dəyərləri mənbə datasından gəlir. Orada YEDDI fərqli dəyər var, amma
-- yalnız dördü həqiqətən mediadır:
--
--   pdf, image, video, url   -> açıla bilən fayl və ya link         ✅ buraya
--   icon_set, 3d_model       -> {library: "Ionicons"} kimi TƏSVIRDIR,
--                               açılası heç nə yoxdur               -> details
--   external_folder          -> url sahəsində "Google Drive Folder Link"
--                               yazılıb, yəni link deyil, linkin ADI -> details
--
-- Sonuncu üçünü bura salmaq heç vaxt render oluna bilməyən sətirlər yaratmaq
-- olardı; importer onları details-ə köçürür və hesabatda göstərir.
CREATE TABLE media (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    item_id      text NOT NULL REFERENCES items (id) ON DELETE CASCADE,
    kind         text NOT NULL CHECK (kind IN ('pdf', 'image', 'video', 'url')),
    title        text,
    storage_path text,      -- media volume-una nisbi yol
    external_url text,      -- xarici link
    sort_index   integer NOT NULL DEFAULT 0,

    -- Hər sətir YA diskdəki fayldır, YA xarici linkdir — ikisi birdən yox,
    -- heç biri də yox. Mənbə datasında bu qarışıqdır (path, url, url_text
    -- adlı üç ayrı sahə işlənib), ona görə qayda burada bərkidilir.
    CONSTRAINT media_target_ck CHECK (
        (storage_path IS NOT NULL AND external_url IS NULL) OR
        (storage_path IS NULL     AND external_url IS NOT NULL)
    )
);

CREATE INDEX media_item_idx ON media (item_id, sort_index);

-- ---------------------------------------------------------------------------
-- tərcümələr
-- ---------------------------------------------------------------------------

-- Element məzmununun tərcüməsi. 'en' sətri də burada saxlanılır ki, oxuma
-- sorğusu dilə görə şaxələnməsin — items.title yalnız ehtiyat nüsxədir.
CREATE TABLE item_translations (
    item_id     text NOT NULL REFERENCES items (id) ON DELETE CASCADE,
    lang        text NOT NULL CHECK (lang IN ('en', 'az')),
    title       text,
    description text,
    PRIMARY KEY (item_id, lang)
);

-- İnterfeys mətnləri (köhnə translations.json — 81 açar). Bazadadır ki,
-- admin panelindən redaktə oluna bilsin; ISR keşi sayəsində oxuma qiyməti
-- praktiki olaraq sıfırdır.
CREATE TABLE ui_translations (
    key   text NOT NULL,
    lang  text NOT NULL CHECK (lang IN ('en', 'az')),
    value text NOT NULL,
    PRIMARY KEY (key, lang)
);

-- ---------------------------------------------------------------------------
-- parametrlər
-- ---------------------------------------------------------------------------

-- Tək-tək cədvəl açmağa dəyməyən şeylər: sosial linklər, CV konfiqurasiyası,
-- hero mətni. Hamısı admin panelindən redaktə olunur.
CREATE TABLE settings (
    key        text PRIMARY KEY,
    value      jsonb NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER settings_set_updated_at
    BEFORE UPDATE ON settings
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
