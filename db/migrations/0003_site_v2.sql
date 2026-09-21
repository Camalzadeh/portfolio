-- 0003_site_v2.sql — saytın yenidən qurulmasının sxemə gətirdiyi üç şey.
--
-- Hər üçü də dizayn qərarından doğur, "gözəl olar" deyə əlavə edilməyib:
--
-- 1. `items.featured` — ana səhifə ARTIQ hər şeyi göstərmir. Köhnə səhifə
--    otuz yeddi elementin hamısını bir yerə yığırdı; yeni səhifə işə götürən
--    adamın ilk otuz saniyəsi üçündür və orada ən çoxu dörd-beş iş olmalıdır.
--    Hansının seçiləcəyi MƏZMUN qərarıdır, ona görə koda yazıla bilməz —
--    paneldən dəyişdirilən sütun olmalıdır.
--
-- 2. `items.summary` — kartda göstərmək üçün BİR SƏTİRLİK mətn. Mövcud
--    `description` bunun üçün yaramır: ölçüldü, `private_company` elementində
--    o, 1400 simvoldan uzun, markdown başlıqları olan tam mətndir. Kartda
--    onu kəsmək cümləni ortadan qırır ("Integrated OpenAI's Whi…").
--    Hər elementin kartı var, yəni bu sahə hər sətir üçün lazımdır — deməli
--    sütundur, `details`-də yeri yoxdur.
--
-- 3. Axtarış indeksi. Mövcud axtarış yalnız `title`, `description` və
--    `details->>'topics'` sahələrinə ILIKE vurur. Yəni teq adı ("flutter"),
--    media başlığı, azərbaycanca tərcümə və `details`-in qalan otuz açarı
--    AXTARILMIR — `key_features`-də yazılan şeyi tapmağın yolu yoxdur.
--
-- ---------------------------------------------------------------------------
-- pg_trgm QƏSDƏN İŞLƏNMİR
-- ---------------------------------------------------------------------------
--
-- Yazı səhvinə dözümlülük üçün düzgün alət trigram indeksidir, amma o,
-- `CREATE EXTENSION` tələb edir. Hostda tətbiqin bazası ORTAQ instansiyadadır
-- və `portfolio` rolu superuser DEYİL — o, yalnız öz bazasının sahibidir
-- (bax ../../stacks/postgres/README.md). Yerli inkişafda isə eyni ad altında
-- POSTGRES_USER işləyir, yəni superuser-dir.
--
-- Deməli bu miqrasiya yerli maşında KEÇƏR və hostda DÜŞƏRDİ — və düşdüyü yer
-- deploy zənciridir (`backup -> migrate -> up -d`), yəni sayt yenilənməzdi.
-- Bu, yerli sınağın yalan danışdığı dəqiq haldır.
--
-- Onun əvəzinə PostgreSQL-in ÖZ tam-mətn axtarışı işlənir (`to_tsvector`,
-- nüvədədir, genişlənmə istəmir) və prefiks sorğusu ilə ("flut:*") natamam
-- sözü tutur. Yazı səhvi — "fluter" — tutulmur; bu, ödənilən qiymətdir və
-- burada yazılır ki, sonra qüsur kimi axtarılmasın.

-- ---------------------------------------------------------------------------
-- 1 + 2: yeni sütunlar
-- ---------------------------------------------------------------------------

ALTER TABLE items ADD COLUMN featured boolean NOT NULL DEFAULT false;
ALTER TABLE items ADD COLUMN summary  text;

-- Ana səhifədə yalnız seçilmişlər sıralanır, ona görə indeks qismidir.
CREATE INDEX items_featured_idx ON items (sort_index, id) WHERE featured AND published;

-- Başlanğıc dəyər: altı layihənin hamısı seçilmişdir.
--
-- Səbəb sadədir — cəmi altıdır, yəni "seçmək" hələ məna kəsb etmir. Akademik
-- və təcrübə elementləri seçilmir: birincisi ana səhifəyə ümumiyyətlə çıxmır,
-- ikincisi isə onsuz da tam siyahı kimi göstərilir (dördüdür).
UPDATE items SET featured = true WHERE type = 'project';

-- ---------------------------------------------------------------------------
-- 3: axtarış
-- ---------------------------------------------------------------------------

-- `details` JSONB-dir və açarları elementdən elementə dəyişir (otuz fərqli
-- açar ölçülüb). Onu sahə-sahə saymaq mümkün deyil, ona görə BÜTÜN dəyərləri
-- düz mətnə çevrilir: `jsonb_each_text` deyil, `jsonb_path_query_array` ilə
-- bütün yarpaq dəyərləri yığılır.
--
-- Funksiya IMMUTABLE olmalıdır, yoxsa generated sütunda işlənə bilməz.
CREATE FUNCTION items_search_text(
    p_title text, p_summary text, p_description text, p_details jsonb
) RETURNS text
LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
    SELECT concat_ws(' ',
        p_title,
        p_summary,
        p_description,
        -- `$.**` bütün dərinlikdəki yarpaqları gətirir; massiv sətrə çevrilib
        -- dırnaqlardan təmizlənir.
        -- `ord` ilə sıralanır ki, nəticə HƏR DƏFƏ eyni olsun. `string_agg`
        -- sırasız çağırılanda çıxışı təminat altında deyil, IMMUTABLE elan
        -- edilmiş funksiya isə eyni girişə eyni cavabı verməlidir.
        (SELECT string_agg(t.v #>> '{}', ' ' ORDER BY t.ord)
         FROM jsonb_array_elements(jsonb_path_query_array(p_details, '$.**'))
              WITH ORDINALITY AS t(v, ord)
         WHERE jsonb_typeof(t.v) IN ('string', 'number'))
    )
$$;

ALTER TABLE items ADD COLUMN search_text text
    GENERATED ALWAYS AS (items_search_text(title, summary, description, details)) STORED;

-- Konfiqurasiya 'simple'-dır, 'english' yox.
--
-- 'english' sözləri kökə salır (stemming) və dayanacaq sözləri atır. Bu
-- datada isə axtarılan şeylərin çoxu TERMİNDİR — "Riverpod", "APNs",
-- "tsvector", "ICPC" — və onların ingilis kökü yoxdur. Üstəlik məzmun iki
-- dillidir; 'english' azərbaycanca mətni səhv emal edərdi.
ALTER TABLE items ADD COLUMN search_tsv tsvector
    GENERATED ALWAYS AS (to_tsvector('simple', coalesce(items_search_text(title, summary, description, details), ''))) STORED;

CREATE INDEX items_search_tsv_idx ON items USING gin (search_tsv);

-- Teq adları və tərcümələr AYRI cədvəllərdədir, yəni generated sütuna girə
-- bilməzlər (generated ifadə yalnız öz sətrinə baxa bilir). Axtarış sorğusu
-- onları JOIN ilə götürür, ona görə burada yalnız sorğunun söykənəcəyi
-- indekslər yaradılır.
CREATE INDEX tags_name_lower_idx ON tags (lower(name));
CREATE INDEX item_translations_search_idx ON item_translations
    USING gin (to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(description, '')));
