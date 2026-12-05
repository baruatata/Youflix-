import { useCallback, useEffect, useState } from "react";
import { supabase } from "./supabase.js";
import { useStore } from "./store.jsx";

const muted = { color: "#aaa", fontSize: 13 };

export default function SocialPanel({ mediaId, onShare }) {
  const { state, notify } = useStore();
  const [likes, setLikes] = useState(0);
  const [liked, setLiked] = useState(false);
  const [comments, setComments] = useState([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const signedIn = !!state.me;

  const load = useCallback(async () => {
    if (!supabase || !mediaId) return;
    setLoading(true);
    try {
      const [countResult, commentResult] = await Promise.all([
        supabase.rpc("get_media_like_counts", { p_media_ids: [mediaId] }),
        supabase.from("media_comments").select("id,media_id,user_id,author_name,content,created_at")
          .eq("media_id", mediaId).order("created_at", { ascending: false }).limit(50),
      ]);
      if (countResult.error) throw countResult.error;
      if (commentResult.error) throw commentResult.error;
      setLikes(Number(countResult.data?.find(row => row.media_id === mediaId)?.like_count || 0));
      setComments(commentResult.data || []);
      if (signedIn) {
        const { data, error } = await supabase.from("media_likes").select("media_id")
          .eq("media_id", mediaId).eq("user_id", state.me).maybeSingle();
        if (error) throw error;
        setLiked(!!data);
      } else setLiked(false);
    } catch (error) {
      notify(error?.message || "Imeshindikana kupakia maoni na Like.");
    } finally { setLoading(false); }
  }, [mediaId, signedIn, state.me, notify]);

  useEffect(() => { load(); }, [load]);

  async function toggleLike() {
    if (!signedIn) { notify("Ingia kwenye akaunti ya Youflix ili kuweka Like."); return; }
    if (busy) return;
    setBusy(true);
    try {
      if (liked) {
        const { error } = await supabase.from("media_likes").delete().eq("media_id", mediaId).eq("user_id", state.me);
        if (error) throw error;
        setLiked(false); setLikes(value => Math.max(0, value - 1));
      } else {
        const { error } = await supabase.from("media_likes").insert({ media_id: mediaId, user_id: state.me });
        if (error && error.code !== "23505") throw error;
        setLiked(true); if (!error) setLikes(value => value + 1);
      }
    } catch (error) { notify(error?.message || "Imeshindikana kuhifadhi Like."); }
    finally { setBusy(false); }
  }

  async function submitComment(event) {
    event.preventDefault();
    const content = draft.trim();
    if (!signedIn) { notify("Ingia kwenye akaunti ya Youflix ili kuandika maoni."); return; }
    if (!content || busy) return;
    setBusy(true);
    try {
      const { error } = await supabase.from("media_comments").insert({ media_id: mediaId, user_id: state.me, content });
      if (error) throw error;
      setDraft("");
      await load();
      notify("Maoni yako yamechapishwa.");
    } catch (error) { notify(error?.message || "Imeshindikana kutuma maoni."); }
    finally { setBusy(false); }
  }

  return <section className="social-panel" aria-label="Vitendo vya video">
    <div className="social-actions">
      <button type="button" className={"social-action" + (liked ? " active" : "")} onClick={toggleLike} disabled={busy} aria-pressed={liked}>
        <span aria-hidden="true">{liked ? "♥" : "♡"}</span><b>Like</b><small>{likes.toLocaleString("sw-TZ")}</small>
      </button>
      <button type="button" className={"social-action" + (commentsOpen ? " active" : "")}
        onClick={() => setCommentsOpen(value => !value)} aria-expanded={commentsOpen}>
        <span aria-hidden="true">▤</span><b>Comment</b><small>{comments.length.toLocaleString("sw-TZ")}</small>
      </button>
      <button type="button" className="social-action" onClick={onShare}>
        <span aria-hidden="true">↗</span><b>Share</b>
      </button>
    </div>
    {commentsOpen && <div className="social-comments">
      {signedIn ? <form onSubmit={submitComment} className="social-comment-form">
        <textarea value={draft} onChange={event => setDraft(event.target.value)} maxLength={1000}
          placeholder="Andika maoni yako..." rows={2} required />
        <button type="submit" disabled={busy || !draft.trim()}>Tuma</button>
      </form> : <p style={muted}>Ingia kwenye akaunti yako ili kuandika maoni.</p>}
      <div className="social-comment-list">
        {loading ? <p style={muted}>Inapakia maoni...</p> : comments.length ? comments.map(comment => <article key={comment.id}>
          <div><b>{comment.author_name || "Mtumiaji wa Youflix"}</b>
            <time>{new Date(comment.created_at).toLocaleDateString("sw-TZ")}</time></div>
          <p>{comment.content}</p>
        </article>) : <p style={muted}>Bado hakuna maoni.</p>}
      </div>
    </div>}
  </section>;
}
