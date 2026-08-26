import { useLang } from "../i18n/LanguageContext.jsx";
import { useReveal } from "../lib/useReveal.js";
import Newsletter from "../components/Newsletter.jsx";

export default function Wellness() {
  const { t } = useLang();
  useReveal([]);
  const w = t.wellness;

  return (
    <>
      <section className="page-head">
        <div className="container">
          <span className="eyebrow">{w.index} · {w.time}</span>
          <h1>{w.title}</h1>
          <p className="lead">{t.wellnessPage.lead}</p>
        </div>
      </section>

      <section className="section-pad" style={{ paddingTop: 0 }}>
        <div className="container">
          <ul className="ed-list reveal" style={{ maxWidth: 640 }}>
            {w.items.map((i) => (
              <li key={i}><span className="ed-list-mk">↳</span>{i}</li>
            ))}
          </ul>
        </div>
      </section>

      <Newsletter />
    </>
  );
}
