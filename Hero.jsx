import { useEffect, useRef, useState } from "react";
import { useStore } from "./store.jsx";

export default function Hero({ onOpen }) {
  const { promos, videos, t, state, update, notify } = useStore();
  const [failedIds, setFailedIds] = useState([]);
  const [i, setI] = useState(0);
  const x0 = useRef(null);
  const visiblePromos = promos.filter((p) => p?.img && !failedIds.includes(String(p.id ?? p.img)));
  const n = visiblePromos.length;
  const featured = videos.find((v) => v.featured) || videos[0] || null;
  const saved = !!featured && (state.list || []).some((id) => String(id) === String(featured.id));

  useEffect(() => { setFailedIds([]); setI(0); }, [promos]);
  useEffect(() => {
    if (n < 2) return undefined;
    const id = setInterval(() => { if (!document.hidden) setI((k) => (k + 1) % n); }, 5000);
    return () => clearInterval(id);
  }, [n]);
  useEffect(() => { setI((k) => (n ? k % n : 0)); }, [n]);

  const failImage = (p, e) => {
    const image = e.currentTarget;
    const fallback = image.dataset.fallback;
    if (fallback && !image.dataset.fallbackTried) {
      image.dataset.fallbackTried = "1";
      image.src = fallback;
      return;
    }
    setFailedIds((ids) => ids.includes(String(p.id ?? p.img)) ? ids : [...ids, String(p.id ?? p.img)]);
  };
  const onEnd = (e) => {
    if (n < 2 || x0.current == null) return;
    const dx = e.changedTouches[0].clientX - x0.current;
    x0.current = null;
    if (Math.abs(dx) > 40) setI((k) => (k + (dx < 0 ? 1 : -1) + n) % n);
  };
  const toggleList = () => {
    if (!featured) return;
    const current = state.list || [];
    const exists = current.some((id) => String(id) === String(featured.id));
    update({ list: exists ? current.filter((id) => String(id) !== String(featured.id)) : [...current, featured.id] });
    notify(exists ? "Imeondolewa kwenye orodha yako." : "Imeongezwa kwenye orodha yako.");
  };

  return (
    <section className="hero hero-feature" aria-roledescription="carousel"
      onTouchStart={(e) => { x0.current = e.touches[0].clientX; }}
      onTouchEnd={onEnd}>
      {n ? visiblePromos.map((p, k) => (
        <div key={p.id ?? p.img} className={"slide promo" + (k === i % n ? " on" : "")} aria-hidden={k !== i % n}>
          <img className="hero-image" src={p.img} alt={p.alt || "Youflix"}
            data-fallback={p.fallbackImg || ""}
            onError={(e) => failImage(p, e)}
            loading={k === 0 ? "eager" : "lazy"} decoding="async" />
        </div>
      )) : <div className="slide promo on" aria-hidden="true" />}
      <div className="hero-shade" />
      <div className="hero-copy">
        <div className="hero-tags">
          <span className="hero-featured">YOUFLIX • BURUDANI BILA KIKOMO</span>
          {featured?.genre && <span className="hero-category">{featured.genre}</span>}
        </div>
        <h1>{featured?.title || "Karibu Youflix"}</h1>
        <p>{featured?.desc || "Tazama filamu, tamthilia, mawaidha na burudani mbalimbali."}</p>
        <div className="hero-actions">
          {featured && <button className="hero-watch" onClick={() => onOpen(featured.id)}>
            <span className="hero-play-icon" aria-hidden="true">▶</span><span>{t("play")}</span>
          </button>}
          {featured && <button className={"hero-list" + (saved ? " saved" : "")} onClick={toggleList} aria-pressed={saved}>
            <span className="hero-bookmark" aria-hidden="true">{saved ? "✓" : "♧"}</span>
            <span>{saved ? "Imehifadhiwa" : "Ongeza kwenye orodha"}</span>
          </button>}
        </div>
      </div>
      {n > 1 && <div className="dots">{visiblePromos.map((p, k) => (
        <button type="button" aria-label={"Banner " + (k + 1)} key={p.id ?? p.img}
          className={k === i % n ? "on" : ""} onClick={() => setI(k)} />
      ))}</div>}
    </section>
  );
}
