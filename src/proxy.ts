// Köhnə `/fixed_data/…` ünvanlarını yeni fayl adlarına yönləndirir (0018).
//
// NİYƏ BURADA, `next.config` `redirects()`-də YOX. Köhnə adlarda boşluq,
// mötərizə (`MEDAL(1).pdf`) və `ü`, `ə` var; `redirects()` mənbəni
// path-to-regexp şablonu kimi oxuyur, mötərizə orada sintaksisdir. Xəritədən
// dəqiq axtarış heç bir simvolu xüsusi saymır.
//
// `Location` ƏL İLƏ YAZILMIR. İlk variant nisbi `Location` başlığı olan xam
// `NextResponse` idi — həqiqi image-də hər köhnə ünvan 500 verdi
// (`ERR_INVALID_URL`: Next proxy cavabının `Location`-unu mütləq URL kimi
// parse edir). `nextUrl.clone()` + `redirect()` ilə Next eyni mənşəli ünvanı
// özü nisbi yazır — ölçüldü: həm birbaşa, həm `Host: jamalzadeh.me` +
// `X-Forwarded-Proto: https` ilə `location: /fixed_data/…`, query saxlanılır.
// Yəni ziyarətçi konteynerin daxili ünvanına göndərilmir.
//
// `/fixed_data/*`-i Caddy özü vermir, tətbiqə ötürür — yəni bu fayl prod-da da
// işləyir. Xəritədə olmayan ünvan toxunulmadan keçir.

import { NextResponse, type NextRequest } from 'next/server';

import { legacyFixedDataTarget } from '@/lib/legacy-paths';

export function proxy(request: NextRequest) {
    const target = legacyFixedDataTarget(request.nextUrl.pathname);
    if (!target) return NextResponse.next();

    const url = request.nextUrl.clone();
    url.pathname = target;
    return NextResponse.redirect(url, 308);
}

export const config = {
    matcher: '/fixed_data/:path*',
};
