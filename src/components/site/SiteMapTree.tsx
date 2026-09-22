import type { Lang } from '@/lib/lang-shared';
import { routeLabel, type RouteNode } from '@/lib/sites-data';

// Bir saytın yol ağacı.
//
// ---------------------------------------------------------------------------
// XƏTLƏR CSS-DƏDİR, İŞARƏ SİMVOLLARI DEYİL
// ---------------------------------------------------------------------------
//
// `├─` və `└─` simvolları ilə çəkmək asan olardı, amma iki qüsuru var:
// ekran oxuyucusu onları mətn kimi oxuyur («bölmə işarəsi tire ana səhifə»),
// və şrift dəyişəndə düzülüş sürüşür. Xətlər `::before`/`::after` ilə
// çəkilir (`globals.css` → `.tree-*`), yəni `aria` üçün görünməzdir.
//
// ---------------------------------------------------------------------------
// HANSI DÜYÜN LİNKDİR
// ---------------------------------------------------------------------------
//
//   page    — link. Açılır.
//   auth    — link, amma yanında "giriş tələb edir" yazılır. Ziyarətçi
//             login formasına düşəndə bunu qüsur sanmasın deyə.
//   api     — LİNK DEYİL. JSON cavabını brauzerdə açmaq faydasızdır və
//             `POST` olanı ümumiyyətlə açılmır.
//   dynamic — LİNK DEYİL. `/polls/<id>` konkret ünvan deyil; hansısa id
//             uydurub link vermək 404 deməkdir.

const KIND_KEY: Record<string, string> = {
    auth: 'sites.kind_auth',
    api: 'sites.kind_api',
    dynamic: 'sites.kind_dynamic',
};

/** Yalnız həqiqətən açıla bilən yollar linkdir. */
function isLinkable(kind: string): boolean {
    return kind === 'page' || kind === 'auth';
}

function join(base: string, path: string): string {
    return base.replace(/\/$/, '') + path;
}

function Branch({
    node,
    base,
    lang,
    t,
}: {
    node: RouteNode;
    base: string;
    lang: Lang;
    t: (key: string) => string;
}) {
    const { route } = node;
    const label = routeLabel(route, lang);
    const linkable = isLinkable(route.kind);
    const kindKey = KIND_KEY[route.kind];

    return (
        <li className="tree-node">
            <div className="tree-row">
                {linkable ? (
                    <a
                        href={join(base, node.path)}
                        target="_blank"
                        rel="noreferrer"
                        className="tree-link"
                    >
                        <span className="tree-label">{label}</span>
                        <span className="tree-path">{node.path}</span>
                    </a>
                ) : (
                    <span className="tree-link tree-link-dead">
                        <span className="tree-label">{label}</span>
                        <span className="tree-path">{node.path}</span>
                    </span>
                )}

                {kindKey && <span className="tree-kind">{t(kindKey)}</span>}
            </div>

            {node.children.length > 0 && (
                <ul className="tree-children">
                    {node.children.map((child) => (
                        <Branch key={child.path} node={child} base={base} lang={lang} t={t} />
                    ))}
                </ul>
            )}
        </li>
    );
}

export default function SiteMapTree({
    nodes,
    base,
    lang,
    t,
}: {
    nodes: RouteNode[];
    base: string;
    lang: Lang;
    t: (key: string) => string;
}) {
    return (
        <ul className="tree-root">
            {nodes.map((node) => (
                <Branch key={node.path} node={node} base={base} lang={lang} t={t} />
            ))}
        </ul>
    );
}
