// PostgreSQL bağlantı hovuzu.
//
// ORM yoxdur — `pg` və əl ilə yazılmış SQL. Səbəb yaddaşdır: Prisma-nın sorğu
// mühərriki ayrıca Rust ikili faylıdır və özü 50–80 MB tutur, bu tətbiqin
// isə bütün gözləntisi 90–130 MB-dır.

import { Pool } from 'pg';

// Hovuz `globalThis`-də saxlanılır, çünki `next dev` modulları yenidən yükləyir.
// Modul səviyyəsində sadə `const pool` hər hot-reload-da YENİ hovuz yaradar və
// köhnəsi bağlanmaz — bir neçə dəqiqəlik iş bazadakı bağlantı büdcəsini yeyib
// qurtarar. Produksiyada modul bir dəfə yüklənir, ona görə orada fərq etmir;
// bu, inkişaf mühiti üçündür.
const globalForDb = globalThis as unknown as { pgPool?: Pool };

export const pool =
    globalForDb.pgPool ??
    new Pool({
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT ?? 5432),
        database: process.env.DB_NAME,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,

        // Ortaq instansiyada `max_connections` 60-dır və layihə başına təxminən
        // 10 düşür. Bu sayt ISR ilə işləyir — səhifələr keşdən verilir, bazaya
        // yalnız keş yeniləndikdə gedilir — ona görə dörd bağlantı boldur.
        // Hər bağlantı postgres tərəfində ayrıca prosesdir və 5–10 MB tutur,
        // yəni "ehtiyat üçün çox götürmək" ortaq instansiyada başqalarından
        // oğurlamaq deməkdir.
        max: 4,

        // Boş bağlantını 30 saniyədən sonra burax. Sayt saatlarla sorğusuz
        // qala bilər; o müddətdə postgres-də dörd boş proses saxlamağın mənası
        // yoxdur.
        idleTimeoutMillis: 30_000,

        // Baza çatmırsa sorğu asılıb qalmasın — səhifə tez sınsın ki, ISR
        // köhnə keşi verməyə davam etsin.
        connectionTimeoutMillis: 5_000,
    });

if (process.env.NODE_ENV !== 'production') globalForDb.pgPool = pool;

// Hovuzdakı boş bağlantıda baş verən xəta prosesi yıxa bilər (`pg` onu
// `error` hadisəsi kimi yayır və dinləyici olmasa Node çıxır). Baza yenidən
// qalxanda bu normal haldır, ona görə tutulur.
pool.on('error', (err) => {
    console.error('[db] boş bağlantıda xəta:', err.message);
});

export async function query<T = unknown>(text: string, params?: unknown[]): Promise<T[]> {
    const res = await pool.query(text, params as never[]);
    return res.rows as T[];
}

// Bir neçə yazını bir tranzaksiyada aparır. Admin panelində buna ehtiyac var,
// çünki tək bir "yadda saxla" əməliyyatı bir neçə cədvələ toxunur: elementin
// özü, teq bağları və tərcümələr. Yarısı tətbiq olunmuş redaktə bazanı
// formada qoyur ki, səhifə həm köhnə, həm yeni məlumatı göstərir.
//
// Bağlantı MÜTLƏQ geri qaytarılır (`finally`), yoxsa hovuzdakı dörd
// bağlantıdan biri həmişəlik itər və dördüncü səhvdən sonra tətbiq donar.
export async function transaction<T>(
    fn: (q: <R = unknown>(text: string, params?: unknown[]) => Promise<R[]>) => Promise<T>,
): Promise<T> {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const result = await fn(async <R,>(text: string, params?: unknown[]) => {
            const res = await client.query(text, params as never[]);
            return res.rows as R[];
        });
        await client.query('COMMIT');
        return result;
    } catch (err) {
        await client.query('ROLLBACK').catch(() => { /* bağlantı onsuz da sınıqdırsa susdur */ });
        throw err;
    } finally {
        client.release();
    }
}
