import type { CvSnapshot } from '@/lib/cv-data';

// CV-nin görünüşü. Həm panelin önizləməsi, həm də publik səhifə bunu işlədir —
// yəni ekranda gördüyün şey çap olunan şeydir.
//
// ⚠️ ÇAP ÜÇÜN QURULUB. Stillər `src/app/cv/cv.css`-dədir və orada `@page`
// kənarları, səhifə qırılması qaydaları və ekranda görünüb çapda görünməyən
// elementlər var. Komponentin özündə rəng və kölgə YOXDUR: printer onları ya
// atır, ya da tonerlə boz ləkəyə çevirir.
//
// PDF-i server yaratmır — brauzerin çap funksiyası yaradır. Səbəb `0004_cv.sql`
// faylının başındadır (qısası: Chromium bu hostun yaddaş tavanına sığmır).
export default function CvDocument({ snapshot }: { snapshot: CvSnapshot }) {
    return (
        <article className="cv">
            <header className="cv-head">
                <h1 className="cv-name">{snapshot.name}</h1>
                <p className="cv-role">{snapshot.role}</p>

                {snapshot.contact.length > 0 && (
                    <ul className="cv-contact">
                        {snapshot.contact.map((c) => (
                            <li key={c.label}>
                                {c.href
                                    ? <a href={c.href}>{c.value}</a>
                                    : c.value}
                            </li>
                        ))}
                    </ul>
                )}
            </header>

            {snapshot.summary && <p className="cv-summary">{snapshot.summary}</p>}

            {snapshot.sections.map((section) => (
                <section key={section.key} className="cv-section">
                    <h2 className="cv-section-title">{section.title}</h2>

                    {section.entries.map((entry) => (
                        // `cv-entry` çapda İKİYƏ BÖLÜNMÜR (`break-inside: avoid`).
                        // Başlığı bir səhifədə, maddələri digərində qalan yazı
                        // CV-ni oxunmaz edir.
                        <div key={entry.id} className="cv-entry">
                            <div className="cv-entry-head">
                                <h3 className="cv-entry-title">{entry.title}</h3>
                                {entry.meta && <span className="cv-entry-meta">{entry.meta}</span>}
                            </div>

                            {(entry.org || entry.note) && (
                                <p className="cv-entry-org">
                                    {entry.org}
                                    {entry.org && entry.note && ' · '}
                                    {entry.note}
                                </p>
                            )}

                            {entry.lines.length > 0 && (
                                <ul className="cv-lines">
                                    {entry.lines.map((line, i) => <li key={i}>{line}</li>)}
                                </ul>
                            )}

                            {(entry.tags.length > 0 || entry.links.length > 0) && (
                                <p className="cv-entry-foot">
                                    {entry.tags.join(' · ')}
                                    {entry.tags.length > 0 && entry.links.length > 0 && ' — '}
                                    {entry.links.map((link, i) => (
                                        <span key={link.url}>
                                            {i > 0 && ' · '}
                                            <a href={link.url}>{link.url.replace(/^https?:\/\//, '')}</a>
                                        </span>
                                    ))}
                                </p>
                            )}
                        </div>
                    ))}
                </section>
            ))}

            {snapshot.skills.length > 0 && (
                <section className="cv-section">
                    <h2 className="cv-section-title">
                        {snapshot.lang === 'az' ? 'Bacarıqlar' : 'Skills'}
                    </h2>
                    <p className="cv-skills">{snapshot.skills.join(' · ')}</p>
                </section>
            )}

            {/* Yaradılma tarixi sənədin İÇİNDƏDİR. CV çap olunub əldən-ələ
                gedir; hansı variant olduğunu başqa cür bilmək mümkün deyil. */}
            <footer className="cv-foot">
                {snapshot.generatedAt.slice(0, 10)}
            </footer>
        </article>
    );
}
