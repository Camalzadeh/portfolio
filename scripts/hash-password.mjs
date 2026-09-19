#!/usr/bin/env node
// Admin parolunun hash-ini çıxarır. Nəticə `ADMIN_PASSWORD_HASH`-ə yazılır.
//
//   docker compose run --rm tools npm run admin:hash
//
// Parol STDIN-dən oxunur, arqumentdən yox: arqument shell tarixçəsinə və
// `ps` çıxışına düşür. Boru ilə də verilə bilər:
//
//   echo -n 'parol' | docker compose run --rm -T tools node scripts/hash-password.mjs
//
// ⚠️ Format `src/lib/auth.ts`-dəki ilə EYNİ olmalıdır:
//     scrypt.N.r.p.<duz-base64url>.<hash-base64url>
//
// NÖQTƏ ilə ayrılır və `base64url` işlənir, çünki `$` `docker compose`-un
// `env_file`-ında DƏYİŞƏN kimi oxunur və hash səssizcə korlanır (hostda
// ölçüldü). `base64url` nə `+`, nə `/`, nə `=` verir.
// Təkrarlanır, çünki bu skript TypeScript qatını import etmir — `npm run`
// mühitində Next-in modul həlli yoxdur və bu on sətir üçün onu qurmaq
// artıqdır. Formatı dəyişsən, İKİ yerdə dəyişməlisən.

import { randomBytes, scrypt as scryptCallback } from 'node:crypto';
import { promisify } from 'node:util';
import { createInterface } from 'node:readline';

const scrypt = promisify(scryptCallback);

const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 32 };

function readPassword() {
    if (process.stdin.isTTY) {
        const rl = createInterface({ input: process.stdin, output: process.stderr });
        return new Promise((resolve) => {
            rl.question('Parol: ', (answer) => {
                rl.close();
                resolve(answer);
            });
        });
    }

    // Borudan gələn parol. Sondakı yeni sətir atılır — `echo` onu özü əlavə
    // edir və o simvol parolun bir hissəsi sayılsa, giriş heç vaxt alınmazdı.
    return new Promise((resolve) => {
        let buf = '';
        process.stdin.setEncoding('utf8');
        process.stdin.on('data', (chunk) => { buf += chunk; });
        process.stdin.on('end', () => resolve(buf.replace(/\r?\n$/, '')));
    });
}

const password = await readPassword();

if (password.length < 12) {
    console.error('\nParol ən azı 12 simvol olmalıdır. Bu hash internetə açıq bir paneli qoruyur.');
    process.exit(1);
}

const salt = randomBytes(16);
const hash = await scrypt(password, salt, SCRYPT.keylen, SCRYPT);

const encoded = [
    'scrypt',
    SCRYPT.N,
    SCRYPT.r,
    SCRYPT.p,
    salt.toString('base64url'),
    hash.toString('base64url'),
].join('.');

// İzah STDERR-ə, dəyər STDOUT-a gedir ki, çıxış birbaşa fayla yönləndirilə bilsin.
console.error('\nBunu mühit faylına yaz (dırnaqsız):\n');
console.log(`ADMIN_PASSWORD_HASH=${encoded}`);
console.error('\nSESSION_SECRET üçün təsadüfi dəyər:\n');
console.error(`SESSION_SECRET=${randomBytes(32).toString('base64url')}\n`);
