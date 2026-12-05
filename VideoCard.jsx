import { useStore } from "./store.jsx";
import { useEffect, useRef } from "react";
import { posterStyle } from "./utils.js";

export function Card({ video, onOpen, showMeta = true }) {
  const { state } = useStore();
  return (
    <div className="card" role="button" tabIndex={0} onClick={() => onOpen(video.id)}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(video.id); } }}>
      <div className="poster" style={posterStyle(video, state.saver)} aria-label={video.title}>
        <span className="poster-play" aria-hidden="true"><i /></span>
        {video.featured && <span className="badge">FEATURED</span>}
      </div>
    </div>
  );
}

export function Rail({ title, items, onOpen, showMeta = true }) {
  const railRef = useRef(null);
  useEffect(() => {
    const el = railRef.current;
    if (!el || items.length < 2) return;
    const timer = setInterval(() => {
      const card = el.querySelector(".card");
      if (!card) return;
      const step = card.getBoundingClientRect().width + 14;
      const end = el.scrollWidth - el.clientWidth;
      if (el.scrollLeft >= end - 8) el.scrollTo({ left: 0, behavior: "smooth" });
      else el.scrollBy({ left: step, behavior: "smooth" });
    }, 3200);
    return () => clearInterval(timer);
  }, [items.length]);
  if (!items.length) return null;
  return (
    <>
      {title ? <h2 className="sec">{title}</h2> : null}
      <div className="rail" ref={railRef}>{items.map((v) => <Card key={v.id} video={v} onOpen={onOpen} showMeta={showMeta} />)}</div>
    </>
  );
}

export function Grid({ items, emptyMsg, onOpen }) {
  if (!items.length) return <p className="empty">{emptyMsg}</p>;
  return <div className="grid">{items.map((v) => <Card key={v.id} video={v} onOpen={onOpen} />)}</div>;
}
