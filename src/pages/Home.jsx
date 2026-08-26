import { Link } from "react-router-dom";
import { useLang } from "../i18n/LanguageContext.jsx";
import { useReveal } from "../lib/useReveal.js";
import { useParallax } from "../lib/useParallax.js";
import { TICKET_URL } from "../lib/config.js";
import Newsletter from "../components/Newsletter.jsx";

function Split({ side, tone, index, time, eyebrow, title, text, items, cta, cta2 }) {
  const media = useParallax(0.1);
  return (
    <section className={`ed-split ${side === "right" ? "ed-split-rev" : ""}`}>
      <div className="ed-split-media-wrap">
        <div ref={media} className={`ed-split-media ed-media-${tone}`} aria-hidden="true" />
      </div>
      <div className="ed-split-body reveal">
        <div className="ed-split-meta">
          <span>{index}</span>
          {time && <span>{time}</span>}
        </div>
        {eyebrow && <span className="eyebrow ed-split-eyebrow">{eyebrow}</span>}
        <h2 className="ed-split-title">{title}</h2>
        <p className="ed-split-text">{text}</p>
        <ul className="ed-list">
          {items.map((i) => (
            <li key={i}><span className="ed-list-mk">↳</span>{i}</li>
          ))}
        </ul>
        <div className="ed-split-cta">
          <Link className="btn btn-primary" to="/sergiler">{cta}</Link>
          {cta2 && <a className="btn btn-secondary" href={TICKET_URL} target="_blank" rel="noreferrer">{cta2}</a>}
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  const { t } = useLang();
  useReveal([]);

  return (
    <>
      {/* Hero — editorial museum */}
      <section className="hero-ed">
        <div className="container hero-ed-grid">
          <div className="hero-ed-left">
            <span className="eyebrow">{t.hero.eyebrow}</span>
            <h1 className="hero-ed-title">
              {t.hero.title} <em className="hero-ed-accent">{t.hero.titleAccent}</em> {t.hero.titleRest}
            </h1>
            <p className="hero-ed-sub">{t.hero.subtitle}</p>
            <div className="hero-cta">
              <Link className="btn btn-primary" to="/sergiler">{t.hero.ctaExplore}</Link>
              <a className="btn btn-secondary" href={TICKET_URL} target="_blank" rel="noreferrer">{t.hero.ctaTickets}</a>
            </div>
          </div>
          <Link to="/sergiler" className="hero-ed-media">
            <span className="hero-ed-media-label">{t.hero.fridaLabel}</span>
            <span className="hero-ed-media-title">{t.hero.fridaTitle}</span>
          </Link>
        </div>
        <div className="container hero-ed-meta">
          <span>↓ {t.hero.scrollHint}</span>
          <span>{t.hero.metaMid}</span>
          <span>{t.hero.metaRight}</span>
        </div>
      </section>

      {/* Three times of day — parallax splits */}
      <Split
        side="left" tone="wellness"
        index={t.wellness.index} time={t.wellness.time}
        title={t.wellness.title} text={t.wellness.text}
        items={t.wellness.items} cta={t.wellness.cta}
      />
      <Split
        side="right" tone="frida"
        index={t.frida.index} eyebrow={t.frida.eyebrow}
        title={t.frida.title} text={t.frida.text}
        items={t.frida.items} cta={t.frida.cta1} cta2={t.frida.cta2}
      />
      <Split
        side="left" tone="nocturne"
        index={t.nocturne.index} time={t.nocturne.time}
        title={t.nocturne.title} text={t.nocturne.text}
        items={t.nocturne.items} cta={t.nocturne.cta}
      />

      {/* Experiences — editorial grid */}
      <section className="ed-grid-wrap">
        <div className="container ed-grid-head reveal">
          <span className="eyebrow">{t.xgrid.eyebrow}</span>
          <h2 className="ed-grid-title">{t.xgrid.title}</h2>
        </div>
        <div className="ed-grid">
          {t.xgrid.blocks.map((b, i) => (
            <Link key={b.no} to="/sergiler" className={`ed-block ed-block-${i} reveal`}>
              <div className="ed-block-top">
                <span>{b.no}</span>
                <span>{b.tag}</span>
              </div>
              <div className="ed-block-body">
                <h3 className="ed-block-name">{b.name}</h3>
                <p className="ed-block-text">{b.text}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <Newsletter />
    </>
  );
}
