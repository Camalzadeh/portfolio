import React from 'react';

// `items.details` JSONB-sini səhifəyə çevirir.
//
// NİYƏ ÜMUMİ RENDER, AÇAR-AÇAR KOD YOX
//
// Sxem SABİT DEYİL və bu, 0001 miqrasiyasında yazılmış qəsdi qərardır: otuz
// fərqli açar var və növə görə dəyişir — oyunda `gameplay_features`,
// kriptoqrafiyada `cryptographic_blueprint`, backend layihəsində
// `api_endpoints`.
//
// Köhnə sayt bu açarların bir neçəsini ƏL İLƏ, `ProjectDetailView` içində
// render edirdi. Nəticə: paneldən yeni açar əlavə etmək saytda HEÇ NƏ
// dəyişmirdi — məzmun bazaya düşürdü, göstərən kod yox idi. Panel varsa,
// bu, qüsurdur: redaktə edilə bilən, amma görünə bilməyən sahə.
//
// Burada dəyərin FORMASI onun necə göstəriləcəyini təyin edir:
//
//   sətir           -> paraqraf
//   sətir massivi   -> maddə siyahısı
//   obyekt          -> "açar: dəyər" cədvəli (dəyər massivdirsə iç siyahı)
//
// Naməlum forma (rəqəm, boolean, iç-içə massiv) SƏSSİZCƏ ATILMIR — mətnə
// çevrilib göstərilir. Səssiz atmaq, məzmunun harada itdiyini axtarmağa
// məcbur edən davranışdır; köhnə `aggregate_items.js` tam bunu edirdi və
// 70 teq bağı o səbəbdən itmişdi.

/** Səhifənin BAŞQA yerində göstərilən açarlar — burada təkrarlanmamalıdır. */
const HANDLED_ELSEWHERE = new Set([
    // başlıq sətrindəki metadata
    'organization', 'position', 'place', 'duration', 'award', 'score', 'status', 'team',
    // link bölməsi
    'github_url', 'web_url', 'release_url', 'play_store_url', 'app_store_url', 'documentation',
    // teqlərlə eyni şeyi deyir
    'topics',
    // köhnə fayl sistemindən qalan izlər
    'data_folder', 'path',
]);

/** Açarları göstərilmə sırası. Burada olmayanlar əlifba sırası ilə sonda. */
const ORDER = [
    'project_context', 'key_features', 'technical_details', 'cryptographic_blueprint',
    'system_workflow', 'gameplay_features', 'api_endpoints', 'project_structure',
    'gamification_badges', 'achievements', 'impact_goals', 'installation', 'how_to_use',
    'future_plans', 'tech_notes',
];

/** `cryptographic_blueprint` -> `Cryptographic blueprint` */
function humanise(key: string): string {
    const words = key.replace(/_/g, ' ').trim();
    return words.charAt(0).toUpperCase() + words.slice(1);
}

function isStringList(value: unknown): value is string[] {
    return Array.isArray(value) && value.every((v) => typeof v === 'string');
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** `{açar: dəyər}` obyektini "etiket / dəyər" cütlükləri kimi verir. */
function Pairs({ record }: { record: Record<string, unknown> }) {
    return (
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[minmax(7rem,auto)_1fr]">
            {Object.entries(record).map(([k, v]) => (
                <React.Fragment key={k}>
                    <dt className="meta pt-0.5">{humanise(k)}</dt>
                    <dd className="text-sm leading-relaxed text-ink-muted">
                        {isStringList(v)
                            ? (
                                <ul className="flow">
                                    {v.map((entry, i) => <li key={i} className="text-sm">{entry}</li>)}
                                </ul>
                            )
                            : typeof v === 'string' || typeof v === 'number'
                                ? String(v)
                                : JSON.stringify(v)}
                    </dd>
                </React.Fragment>
            ))}
        </dl>
    );
}

function Value({ value }: { value: unknown }) {
    if (typeof value === 'string') {
        return <p className="text-sm leading-relaxed text-ink-muted">{value}</p>;
    }

    if (isStringList(value)) {
        return (
            <ul className="flow">
                {value.map((entry, i) => (
                    <li key={i} className="text-sm">{entry}</li>
                ))}
            </ul>
        );
    }

    if (isPlainObject(value)) {
        return <Pairs record={value} />;
    }

    // Obyektlərdən ibarət massiv. Ölçüldü: `tech_notes` belədir —
    // `[{kind: "3d_model", library: "Three.js", description: "…"}]`, üç
    // elementdə. Əvvəl bu, `isStringList` yoxlamasından keçmir və aşağıdakı
    // xam JSON blokuna düşürdü, yəni saytda fiqurlu mötərizələr görünürdü.
    if (Array.isArray(value) && value.every(isPlainObject)) {
        return (
            <div className="space-y-4">
                {value.map((entry, i) => (
                    <div key={i} className="card p-4">
                        <Pairs record={entry} />
                    </div>
                ))}
            </div>
        );
    }

    // Gözlənilməyən forma. Atılmır — görünür, deməli düzəldilə bilir.
    return (
        <pre className="overflow-x-auto rounded bg-paper-sunken p-3 font-mono text-xs text-ink-muted">
            {JSON.stringify(value, null, 2)}
        </pre>
    );
}

export default function DetailBlocks({ details }: { details: Record<string, unknown> }) {
    const keys = Object.keys(details)
        .filter((k) => !HANDLED_ELSEWHERE.has(k))
        .filter((k) => {
            const v = details[k];
            if (v === null || v === undefined) return false;
            if (typeof v === 'string') return v.trim() !== '';
            if (Array.isArray(v)) return v.length > 0;
            if (isPlainObject(v)) return Object.keys(v).length > 0;
            return true;
        })
        .sort((a, b) => {
            const ia = ORDER.indexOf(a);
            const ib = ORDER.indexOf(b);
            if (ia !== -1 && ib !== -1) return ia - ib;
            if (ia !== -1) return -1;
            if (ib !== -1) return 1;
            return a.localeCompare(b);
        });

    if (keys.length === 0) return null;

    return (
        <div className="space-y-10">
            {keys.map((key) => (
                <section key={key}>
                    <h2 className="display mb-4 border-b border-rule pb-2 text-lg text-ink">
                        {humanise(key)}
                    </h2>
                    <Value value={details[key]} />
                </section>
            ))}
        </div>
    );
}
