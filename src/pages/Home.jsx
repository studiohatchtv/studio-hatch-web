import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useLang } from "../i18n/LanguageContext.jsx";
import { useReveal } from "../lib/useReveal.js";
import { TICKET_URL } from "../lib/config.js";
import Newsletter from "../components/Newsletter.jsx";

// Pinned scene: one sticky stage, scroll swaps Wellness → Frida → Nocturne.
function PinnedScene() {
  const { t } = useLang();
  const ref = useRef(null);
  const [idx, setIdx] = useState(0);

  const scenes = [
    { tone: "wellness", meta: t.wellness.index, sub: t.wellness.time, title: t.wellness.title, text: t.wellness.text, items: t.wellness.items, cta: t.wellness.cta },
    { tone: "frida", meta: t.frida.index, sub: t.frida.eyebrow, title: t.frida.title, text: t.frida.text, items: t.frida.items, cta: t.frida.cta1, cta2: t.frida.cta2 },
    { tone: "nocturne", meta: t.nocturne.index, sub: t.nocturne.time, title: t.nocturne.title, text: t.nocturne.text, items: t.nocturne.items, cta: t.nocturne.cta },
  ];

  useEffect(() => {
    const onScroll = () => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight;
      const scrolled = Math.min(Math.max(-rect.top, 0), Math.max(total, 1));
      const p = scrolled / Math.max(total, 1);
      setIdx(Math.min(scenes.length - 1, Math.floor(p * scenes.length + 0.001)));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section ref={ref} className="pin-scene" style={{ height: `${scenes.length * 100}vh` }}>
      <div className="pin-sticky">
        {scenes.map((s, i) => (
          <div key={s.tone} className={`pin-layer pin-${s.tone} ${i === idx ? "on" : i < idx ? "past" : ""}`}>
            <div className="container pin-inner">
              <div className="pin-meta">
                <span>{s.meta}</span>
                <span>{s.sub}</span>
              </div>
              <h2 className="pin-title">{s.title}</h2>
              <p className="pin-text">{s.text}</p>
              <ul className="pin-list">
                {s.items.map((it) => (
                  <li key={it}><span className="pin-mk">↳</span>{it}</li>
                ))}
              </ul>
              <div className="pin-cta">
                <Link className="btn btn-primary" to="/sergiler">{s.cta}</Link>
                {s.cta2 && <a className="btn btn-secondary" href={TICKET_URL} target="_blank" rel="noreferrer">{s.cta2}</a>}
              </div>
            </div>
          </div>
        ))}
        <div className={`pin-nav ${scenes[idx].tone === "wellness" ? "nav-dark" : "nav-light"}`} aria-hidden="true">
          {scenes.map((s, i) => (
            <span key={s.tone} className={i === idx ? "on" : ""}>0{i + 1}</span>
          ))}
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

      {/* Three times of day — pinned scroll scene */}
      <PinnedScene />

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
