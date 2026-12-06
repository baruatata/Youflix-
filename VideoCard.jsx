import { useStore } from "./store.jsx";
import { posterStyle } from "./utils.js";

export function Card({ video, onOpen, showMeta = true }) {
  const { state } = useStore();
  return (
    <div className="card" role="button" tabIndex={0} aria-label={`Tazama ${video.title || "video"}`} onClick={() => onOpen(video.id)}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(video.id); } }}>
      <div className="poster" style={posterStyle(video, state.saver)} aria-label={video.title}>
        <span className="poster-play" aria-hidden="true"><i /></span>
        {video.featured && <span className="badge">FEATURED</span>}
      </div>
    </div>
  );
}

export function Rail({ title, items, onOpen, showMeta = true }) {
  if (!items.length) return null;
  return (
    <>
      {title ? <h2 className="sec">{title}</h2> : null}
      <div className="rail" role="region" aria-label={title || "Orodha ya video"} tabIndex={0}>
        {items.map((v) => <Card key={v.id} video={v} onOpen={onOpen} showMeta={showMeta} />)}
      </div>
    </>
  );
}

export function Grid({ items, emptyMsg, onOpen }) {
  if (!items.length) return <p className="empty">{emptyMsg}</p>;
  return <div className="grid">{items.map((v) => <Card key={v.id} video={v} onOpen={onOpen} />)}</div>;
}
