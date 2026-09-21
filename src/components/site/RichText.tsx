// Mənbə mətnindəki markdown-u həqiqi HTML elementlərinə çevirir.
//
// NİYƏ LAZIMDIR
//
// Element təsvirləri əl ilə yazılıb və markdown işarələri daşıyır. Ölçüldü,
// `middle-mobile-fullstack-dev` elementinin təsviri belə başlayır:
//
//     Key Technical Contributions:
//
//     * **Mobile Mastery (Flutter & Riverpod):** Architected apps using…
//     * **Advanced Backend (Django & AI):** Developed complex backend…
//
// Köhnə sayt bunu `<p>{description}</p>` kimi verirdi, yəni ziyarətçi ekranda
// ulduzları və ikiqat ulduzları OLDUĞU KİMİ görürdü. Bu, saytın ən uzun və ən
// vacib mətnidir — iş təcrübəsinin təsviri.
//
// NİYƏ KİTABXANA GƏTİRİLMİR
//
// `react-markdown` + `remark` ağacı 100 KB-dan çoxdur və layihənin qaydası
// aydındır: yeganə runtime asılılığı `pg`-dir. Burada lazım olan markdown
// alt çoxluğu dörddür — paraqraf, maddə siyahısı, qalın mətn, inline kod —
// və mənbə mətni bizimdir, yəni naməlum girişə qarşı müdafiə lazım deyil.
//
// TƏHLÜKƏSİZLİK: `dangerouslySetInnerHTML` İŞLƏNMİR. Mətn React elementlərinə
// çevrilir, yəni içindəki `<script>` və ya `<img onerror=…>` sadəcə mətn kimi
// görünür. Mətn admin panelindən gəlir; panel bir nəfərindir, amma "bir nəfər
// yazır" ilə "HTML kimi icra olunur" arasındakı fərq bir gün əhəmiyyət
// kəsb edəcək.

import React from 'react';

/** `**qalın**` və `` `kod` `` işarələrini elementlərə çevirir. */
function inline(text: string, keyPrefix: string): React.ReactNode[] {
    const out: React.ReactNode[] = [];
    // Tək regex ilə hər iki forma tutulur; qruplardan hansının dolu olduğu
    // hansı elementin qurulacağını göstərir.
    const pattern = /\*\*(.+?)\*\*|`([^`]+?)`/g;

    let last = 0;
    let match: RegExpExecArray | null;
    let n = 0;

    while ((match = pattern.exec(text)) !== null) {
        if (match.index > last) out.push(text.slice(last, match.index));
        if (match[1] !== undefined) {
            out.push(<strong key={`${keyPrefix}-b${n}`}>{match[1]}</strong>);
        } else {
            out.push(<code key={`${keyPrefix}-c${n}`}>{match[2]}</code>);
        }
        last = match.index + match[0].length;
        n += 1;
    }

    if (last < text.length) out.push(text.slice(last));
    return out;
}

/**
 * Mətni bloklara ayırır və render edir.
 *
 * Blok qaydaları qəsdən sadədir:
 *   * `* ` və ya `- ` ilə başlayan ardıcıl sətirlər bir siyahıdır;
 *   * boş sətir paraqrafı bitirir;
 *   * qalan hər şey paraqrafdır.
 *
 * İç-içə siyahı, başlıq və cədvəl DƏSTƏKLƏNMİR, çünki mənbə datasında yoxdur.
 * Olsaydı, onlar da sadəcə paraqraf kimi görünərdi — pozulmuş səhifə yox.
 */
export default function RichText({ text, className }: { text: string | null; className?: string }) {
    if (!text || !text.trim()) return null;

    const lines = text.replace(/\r\n/g, '\n').split('\n');
    const blocks: React.ReactNode[] = [];

    let paragraph: string[] = [];
    let list: string[] = [];

    const flushParagraph = () => {
        if (paragraph.length === 0) return;
        const joined = paragraph.join(' ').trim();
        blocks.push(<p key={`p${blocks.length}`}>{inline(joined, `p${blocks.length}`)}</p>);
        paragraph = [];
    };

    const flushList = () => {
        if (list.length === 0) return;
        const items = list;
        blocks.push(
            <ul key={`u${blocks.length}`}>
                {items.map((item, i) => (
                    <li key={i}>{inline(item, `u${blocks.length}-${i}`)}</li>
                ))}
            </ul>,
        );
        list = [];
    };

    for (const raw of lines) {
        const line = raw.trim();

        if (line === '') {
            flushList();
            flushParagraph();
            continue;
        }

        const bullet = /^[*-]\s+(.*)$/.exec(line);
        if (bullet) {
            // Siyahı başlayırsa, yarımçıq paraqraf əvvəlcə bağlanmalıdır —
            // yoxsa "Key Technical Contributions:" sətri birinci maddənin
            // içinə düşərdi.
            flushParagraph();
            list.push(bullet[1]);
            continue;
        }

        flushList();
        paragraph.push(line);
    }

    flushList();
    flushParagraph();

    return <div className={className ?? 'flow'}>{blocks}</div>;
}
