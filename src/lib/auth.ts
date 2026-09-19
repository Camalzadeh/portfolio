// Admin panelinin autentifikasiyası. Kitabxana yoxdur — hamısı `node:crypto`.
//
// Niyə kitabxana gətirilmir: bu panelin BİR istifadəçisi var (saytın sahibi).
// `argon2` native modul istəyir (image-də build alətləri deməkdir), `jose` isə
// bir nəfərlik girişə JWT infrastrukturu gətirir. Lazım olan davranış iki
// primitivdir — parol hash-i və imzalanmış cookie — və ikisi də Node-un
// içindədir.
//
// Sessiya SERVERDƏ SAXLANILMIR və bu qəsdəndir: cookie-nin özü imzalıdır, yəni
// `sessions` cədvəli, ona yazılan sorğu və köhnəlmiş sətirləri təmizləyən iş
// lazım gəlmir. Qiyməti odur ki, tək bir sessiyanı geri çağırmaq mümkün deyil —
// `SESSION_SECRET` dəyişdirilir və HAMISI düşür. Bir istifadəçi üçün bu,
// düzgün mübadilədir.

import {
    createHmac,
    randomBytes,
    scrypt as scryptCallback,
    timingSafeEqual,
} from 'node:crypto';
import { promisify } from 'node:util';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

const scrypt = promisify(scryptCallback) as (
    password: string | Buffer,
    salt: string | Buffer,
    keylen: number,
    options: { N: number; r: number; p: number },
) => Promise<Buffer>;

export const SESSION_COOKIE = 'portfolio_admin';

// On iki saat. Panel gündəlik iş aləti deyil; uzun sessiya açıq qalmış brauzer
// tabının riskini artırır, qısa sessiya isə iş ortasında çıxış etdirir.
const SESSION_TTL_SECONDS = 12 * 60 * 60;

// scrypt parametrləri. N=16384 Node-un öz defoltudur və təxminən 16 MB yaddaş
// tutur — bu, hash-i GPU-da paralel hesablamağı bahalaşdıran şeydir. Dəyər
// hash sətrinin İÇİNDƏ saxlanılır, ona görə sonradan artırmaq köhnə hash-ləri
// sındırmır: köhnə sətir öz parametrləri ilə yoxlanmağa davam edir.
const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 32 } as const;

export interface Session {
    username: string;
    /** Unix saniyə — cookie-nin öz `Max-Age`-i deyil, imzanın içindəki bitmə vaxtı. */
    expiresAt: number;
}

// --- mühit -----------------------------------------------------------------

// Mühit dəyişənləri MODUL SƏVİYYƏSİNDƏ OXUNMUR, funksiyanın içində oxunur.
//
// Bu, saytın ən bahalı dərsinin eyni sinfidir (bax `layout.tsx` — qurma vaxtı
// baza yoxdur): modul səviyyəsində `throw` olsa, `next build` CI-da bu faylı
// import edən kimi düşərdi, çünki orada nə `SESSION_SECRET` var, nə də olmalıdır.
// Sirlər yalnız işləyən konteynerdə mövcuddur.
function requireEnv(name: string, minLength = 1): string {
    const value = process.env[name];
    if (!value || value.length < minLength) {
        throw new Error(
            `${name} təyin olunmayıb (və ya çox qısadır). Admin paneli onsuz işləyə bilməz.`,
        );
    }
    return value;
}

function sessionSecret(): string {
    // 32 simvol minimumdur ki, təsadüfən qoyulmuş "admin" kimi dəyər imza
    // açarı kimi işlənə bilməsin.
    return requireEnv('SESSION_SECRET', 32);
}

// --- parol -----------------------------------------------------------------

/**
 * Parolu `scrypt$N$r$p$duz$hash` formasında hash-ləyir.
 * `scripts/hash-password.mjs` bunu çağırır; tətbiqin özü heç vaxt çağırmır.
 */
export async function hashPassword(password: string): Promise<string> {
    const salt = randomBytes(16);
    const hash = await scrypt(password, salt, SCRYPT.keylen, SCRYPT);
    return [
        'scrypt',
        SCRYPT.N,
        SCRYPT.r,
        SCRYPT.p,
        salt.toString('base64url'),
        hash.toString('base64url'),
    ].join('.');
}

/**
 * Parolu saxlanmış hash ilə tutuşdurur.
 *
 * İKİ FORMAT QƏBUL EDİLİR və bunun ölçülmüş səbəbi var:
 *
 *   scrypt.N.r.p.<salt-base64url>.<hash-base64url>   ← indiki
 *   scrypt$N$r$p$<salt-base64>$<hash-base64>         ← köhnə
 *
 * Köhnə format `$` ilə ayrılırdı və `docker compose` `env_file`-dakı `$`
 * işarəsini DƏYİŞƏN KİMİ oxuyur. Hostda ölçüldü: fayldakı
 *   ADMIN_PASSWORD_HASH=scrypt$16384$8$1$AJe5h5ycbJjJ…$MwFJgrE42pY…
 * konteynerə
 *   scrypt$16384$8$1+3IBW64mgQ==/v/IVcfuOiMxVmbWguZAIcD8A=
 * kimi çatırdı — yəni parol HEÇ VAXT tutmazdı və səbəb "yanlış parol"
 * mesajının arxasında gizlənərdi.
 *
 * Nöqtəli format bu sinfi tamamilə bağlayır: `base64url` nə `+`, nə `/`,
 * nə `=` istehsal edir, `.` isə heç bir mühit sintaksisində xüsusi deyil.
 * Köhnə format oxunmağa davam edir ki, əl ilə saxlanmış bir hash sahibi
 * paneldən kənarda qoymasın.
 */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
    const dotted = stored.includes('.');
    const parts = stored.split(dotted ? '.' : '$');
    if (parts.length !== 6 || parts[0] !== 'scrypt') return false;

    const [, n, r, p, saltEnc, hashEnc] = parts;
    const params = { N: Number(n), r: Number(r), p: Number(p) };
    if (!Number.isFinite(params.N) || !Number.isFinite(params.r) || !Number.isFinite(params.p)) {
        return false;
    }

    const encoding = dotted ? 'base64url' : 'base64';
    const expected = Buffer.from(hashEnc, encoding);
    const actual = await scrypt(password, Buffer.from(saltEnc, encoding), expected.length, params);

    // `timingSafeEqual` uzunluqlar fərqli olanda ATIR, bərabər olmadığını
    // qaytarmır — ona görə əvvəlcə uzunluq yoxlanılır.
    return expected.length === actual.length && timingSafeEqual(expected, actual);
}

// --- sessiya cookie-si ------------------------------------------------------

function sign(payload: string): string {
    return createHmac('sha256', sessionSecret()).update(payload).digest('base64url');
}

function issueToken(username: string): { token: string; expiresAt: number } {
    const expiresAt = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
    const payload = Buffer.from(JSON.stringify({ u: username, exp: expiresAt })).toString('base64url');
    return { token: `${payload}.${sign(payload)}`, expiresAt };
}

function readToken(token: string): Session | null {
    const dot = token.indexOf('.');
    if (dot < 1) return null;

    const payload = token.slice(0, dot);
    const signature = token.slice(dot + 1);

    const expected = Buffer.from(sign(payload), 'utf8');
    const actual = Buffer.from(signature, 'utf8');
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;

    try {
        const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
        if (typeof data?.u !== 'string' || typeof data?.exp !== 'number') return null;
        // İmza düzgün olsa da vaxtı keçmiş cookie qəbul edilmir. Bitmə vaxtı
        // imzanın İÇİNDƏDİR, yəni brauzerdə cookie-nin `Max-Age`-ini uzatmaqla
        // sessiyanı uzatmaq mümkün deyil.
        if (data.exp * 1000 < Date.now()) return null;
        return { username: data.u, expiresAt: data.exp };
    } catch {
        return null;
    }
}

/** Sessiyanı oxuyur. Yoxdursa, etibarsızdırsa və ya vaxtı keçibsə `null`. */
export async function getSession(): Promise<Session | null> {
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    if (!token) return null;

    try {
        return readToken(token);
    } catch {
        // `SESSION_SECRET` təyin olunmayıbsa `sign()` atır. Bu halda giriş
        // ümumiyyətlə mümkün deyil və doğru cavab "sessiya yoxdur"dur.
        return null;
    }
}

/**
 * Sessiya tələb edir; yoxdursa giriş səhifəsinə yönləndirir.
 *
 * HƏR admin səhifəsində VƏ HƏR server action-da çağırılır — yalnız birində yox.
 * Səbəb: layout-dakı yoxlama server action-ları QORUMUR. Action öz POST
 * sorğusu ilə gəlir və layout onun üçün işləmir, yəni yalnız layout-a güvənmək
 * "səhifəni görə bilmirsən, amma silmə əmrini göndərə bilirsən" deməkdir.
 *
 * Eyni səbəbdən middleware də istifadə olunmur: Next-in middleware qatı
 * autentifikasiya sərhədi kimi bir dəfə (CVE-2025-29927) başlıq hiyləsi ilə
 * yan keçilib. Yoxlama datanın yanında olmalıdır.
 */
export async function requireSession(): Promise<Session> {
    const session = await getSession();
    if (!session) redirect('/admin/login');
    return session;
}

export async function startSession(username: string): Promise<void> {
    const { token, expiresAt } = issueToken(username);
    (await cookies()).set(SESSION_COOKIE, token, {
        httpOnly: true,
        // Prod-da sayt HTTPS-dədir (Caddy sertifikatı idarə edir); yerli
        // inkişaf `http://localhost`-dur və `secure` orada cookie-ni tamamilə
        // bloklayardı.
        secure: process.env.NODE_ENV === 'production',
        // `lax` — giriş formasının özü POST-dur, `strict` isə xarici linkdən
        // gələndə sessiyanı görünməz edərdi.
        sameSite: 'lax',
        path: '/',
        maxAge: SESSION_TTL_SECONDS,
        expires: new Date(expiresAt * 1000),
    });
}

export async function endSession(): Promise<void> {
    (await cookies()).delete(SESSION_COOKIE);
}

// --- giriş cəhdlərinin məhdudlaşdırılması -----------------------------------

// Yaddaşdadır və bu, məhdudiyyəti ilə birlikdə qəbul edilib: prosess yenidən
// başlayanda sayğac sıfırlanır və bir neçə nüsxə işləsə hər birinin öz sayğacı
// olar. Burada bunların heç biri problem deyil — tətbiq TƏK nüsxədir və məqsəd
// botun parol siyahısını dəqiqələr ərzində yoxlamasının qarşısını almaqdır.
//
// Baza cədvəli variantı da var idi; hər uğursuz girişə bir INSERT yazmaq ortaq
// PostgreSQL instansiyasına heç nə qazandırmadan yük əlavə edərdi.
const attempts = new Map<string, { count: number; until: number }>();

const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

/** Kilidlidirsə, kilidin bitmə vaxtı (ms); deyilsə `null`. */
export function loginLockedUntil(key: string): number | null {
    const entry = attempts.get(key);
    if (!entry) return null;
    if (entry.until < Date.now()) {
        attempts.delete(key);
        return null;
    }
    return entry.count >= MAX_ATTEMPTS ? entry.until : null;
}

export function recordFailedLogin(key: string): void {
    const now = Date.now();
    const entry = attempts.get(key);
    if (!entry || entry.until < now) {
        attempts.set(key, { count: 1, until: now + LOCKOUT_MS });
        return;
    }
    entry.count += 1;
    entry.until = now + LOCKOUT_MS;
}

export function clearFailedLogins(key: string): void {
    attempts.delete(key);
}

// --- giriş ------------------------------------------------------------------

/**
 * İstifadəçi adı və parolu mühitdəki dəyərlərlə tutuşdurur.
 * Uğurlu olsa sessiya cookie-si qoyulur.
 */
export async function login(username: string, password: string): Promise<boolean> {
    const expectedUser = requireEnv('ADMIN_USERNAME');
    const expectedHash = requireEnv('ADMIN_PASSWORD_HASH');

    // İstifadəçi adı səhv olsa da parol yoxlaması İŞLƏDİLİR. Əks halda cavab
    // vaxtı "belə istifadəçi yoxdur" ilə "parol səhvdir" arasında fərq
    // göstərərdi.
    const givenUser = Buffer.from(username);
    const wantUser = Buffer.from(expectedUser);
    const userOk = givenUser.length === wantUser.length && timingSafeEqual(givenUser, wantUser);

    const passwordOk = await verifyPassword(password, expectedHash);

    if (!userOk || !passwordOk) return false;

    await startSession(expectedUser);
    return true;
}
