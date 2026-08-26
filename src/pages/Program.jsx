import { useLang } from "../i18n/LanguageContext.jsx";
import { useContent } from "../lib/content.js";
import { useReveal } from "../lib/useReveal.js";
import ContentCard from "../components/ContentCard.jsx";
import Newsletter from "../components/Newsletter.jsx";

// Program = Events + Workshops merged under one menu item.
export default function Program() {
  const { t } = useLang();
  const { content, loading } = useContent();
  useReveal([loading]);
  const p = t.program;

  const Section = ({ title, items, badgeFor }) => (
    <section className="section-pad" style={{ paddingTop: 0 }}>
      <div className="container">
        <h2 className="section-title reveal" style={{ marginBottom: 32 }}>{title}</h2>
        {loading ? (
          <div className="skeleton-grid">
            <div className="skeleton" /><div className="skeleton" /><div className="skeleton" />
          </div>
        ) : items.length ? (
          <div className="grid grid-3">
            {items.map((it) => (
              <ContentCard key={it.id} item={it} badge={badgeFor ? badgeFor(it) : undefined} />
            ))}
          </div>
        ) : (
          <p className="state">{p.empty}</p>
        )}
      </div>
    </section>
  );

  return (
    <>
      <section className="page-head">
        <div className="container">
          <span className="eyebrow">{p.eyebrow}</span>
          <h1>{p.title}</h1>
          <p className="lead">{p.lead}</p>
        </div>
      </section>

      <Section title={p.eventsTitle} items={content.events} />
      <Section
        title={p.workshopsTitle}
        items={content.workshops}
        badgeFor={(it) => (it.level ? `${p.workshopsTitle} · ${it.level}` : undefined)}
      />

      <Newsletter />
    </>
  );
}
