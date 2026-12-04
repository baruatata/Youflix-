import { useEffect, useRef, useState } from "react";
import { useStore } from "./store.jsx";

export default function Hero({ onOpen }) {
  const { promos, videos, t, state, update, notify } = useStore();
  const [i, setI] = useState(0);
  const x0 = useRef(null);
  const n = promos.length;
  const activePromo = promos.length ? promos[i % promos.length] : null;
  const featured = (activePromo?.media_id && videos.find((v) => String(v.id) === String(activePromo.media_id))) || videos.find((v) => v.featured) || videos[0] || null;

  useEffect(() => {
    if (n < 2) return undefined;
    const id = setInterval(() => { if (!document.hidden) setI((k) => (k + 1) % n); }, 7000);
    return () => clearInterval(id);
  }, [n]);
  useEffect(() => { setI((k) => (n ? k % n : 0)); }, [n]);

  const onEnd = (e) => {
    if (n < 2 || x0.current == null) return;
    const dx = e.changedTouches[0].clientX - x0.current;
    x0.current = null;
    if (Math.abs(dx) > 40) setI((k) => (k + (dx < 0 ? 1 : -1) + n) % n);
  };

  return (
    <section className="hero hero-feature" aria-roledescription="carousel"
      onTouchStart={(e) => { x0.current = e.touches[0].clientX; }}
      onTouchEnd={onEnd}>
      {n ? promos.map((p, k) => (
        <div key={p.id ?? p.video} className={"slide promo" + (k === i % n ? " on" : "")} aria-hidden={k !== i % n}>
          <video className="hero-image hero-video" src={p.video} autoPlay muted loop playsInline
            preload={k === 0 ? "auto" : "metadata"} disablePictureInPicture />
        </div>
      )) : <div className="slide promo on" aria-hidden="true" />}
      <div className="hero-shade" />
      <div className="hero-copy hero-buttons-only">
        <div className="hero-actions">
          {featured && <>
          <button className="hero-watch" onClick={() => onOpen(featured.id)}>
            <span className="hero-play-icon" aria-hidden="true">▶</span><span>{t("play")}</span>
          </button>
          <button className="hero-list" onClick={() => {
            const saved = (state.list || []).includes(featured.id);
            update({ list: saved ? state.list.filter((id) => id !== featured.id) : [...(state.list || []), featured.id] });
            notify(saved ? "Imeondolewa kwenye orodha" : "Imeongezwa kwenye orodha");
          }}>
            <span className="hero-bookmark" aria-hidden="true">{(state.list || []).includes(featured.id) ? "✓" : "♧"}</span>
            <span>{(state.list || []).includes(featured.id) ? "Imehifadhiwa" : "Ongeza kwenye orodha"}</span>
          </button>
          </>}
        </div>
      </div>
      {n > 1 && <div className="dots">{promos.map((p, k) => (
        <button type="button" aria-label={"Tangazo " + (k + 1)} key={p.id ?? p.video}
          className={k === i % n ? "on" : ""} onClick={() => setI(k)} />
      ))}</div>}
    </section>
  );
}
