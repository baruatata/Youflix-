import { useCallback, useEffect, useState } from "react";
import { supabase } from "./supabase.js";
import { useStore } from "./store.jsx";

const panel = { marginTop: 18, padding: 16, borderRadius: 14, background: "#151515", color: "#fff" };
const muted = { color: "#aaa", fontSize: 13 };

export default function SocialPanel({ mediaId }) {
  const { state, notify } = useStore();
  const [likes, setLikes] = useState(0);
  const [liked, setLiked] = useState(false);
  const [comments, setComments] = useState([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const signedIn = !!state.me;

  const load = useCallback(async () => {
    if (!supabase || !mediaId) return;
    setLoading(true);
    try {
      const [countResult, commentResult] = await Promise.all([
        supabase.rpc("get_media_like_counts", { p_media_ids: [mediaId] }),
        supabase.from("media_comments")
          .select("id,media_id,user_id,author_name,content,created_at")
          .eq("media_id", mediaId)
          .order("created_at", { ascending: false })
          .limit(50),
      ]);
      if (countResult.error) throw countResult.error;
      if (commentResult.error) throw commentResult.error;
      setLikes(Number(countResult.data?.find(row => row.media_id === mediaId)?.like_count || 0));
      setComments(commentResult.data || []);
      if (signedIn) {
        const { data, error } = await supabase.from("media_likes")
          .select("media_id").eq("media_id", mediaId).eq("user_id", state.me).maybeSingle();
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
        const { error } = await supabase.from("media_likes").delete()
          .eq("media_id", mediaId).eq("user_id", state.me);
        if (error) throw error;
        setLiked(false);
        setLikes(value => Math.max(0, value - 1));
      } else {
        const { error } = await supabase.from("media_likes").insert({ media_id: mediaId, user_id: state.me });
        if (error && error.code !== "23505") throw error;
        setLiked(true);
        if (!error) setLikes(value => value + 1);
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

  return <section style={panel} aria-label="Maoni na Like">
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
      <h3 style={{ margin: 0, fontSize: 18 }}>Maoni na Like</h3>
      <button type="button" onClick={toggleLike} disabled={busy}
        aria-pressed={liked}
        style={{ border: "1px solid #e23b3b", borderRadius: 22, padding: "9px 15px", background: liked ? "#e23b3b" : "transparent", color: "#fff", fontWeight: 700, cursor: "pointer" }}>
        {liked ? "♥ Ume-like" : "♡ Like"} · {likes.toLocaleString("sw-TZ")}
      </button>
    </div>
    <p style={{ ...muted, margin: "8px 0 14px" }}>Like zinahesabiwa kwa video hii pekee. Maoni yanapatikana kwa kila mwenye akaunti ya Youflix, bila kujali kifurushi.</p>
    {signedIn ? <form onSubmit={submitComment} style={{ display: "flex", gap: 8, alignItems: "stretch" }}>
      <textarea value={draft} onChange={event => setDraft(event.target.value)} maxLength={1000}
        placeholder="Andika maoni yako..." rows={2} required
        style={{ flex: 1, minWidth: 0, resize: "vertical", borderRadius: 10, border: "1px solid #444", padding: 11, background: "#222", color: "#fff", font: "inherit" }} />
      <button type="submit" disabled={busy || !draft.trim()}
        style={{ border: 0, borderRadius: 10, padding: "0 14px", background: "#d71920", color: "#fff", fontWeight: 700, cursor: "pointer" }}>
        Tuma
      </button>
    </form> : <p style={muted}>Ingia kwenye akaunti yako ili kuandika maoni au kuweka Like.</p>}
    <div style={{ marginTop: 16 }}>
      <strong style={{ fontSize: 14 }}>Maoni ({comments.length})</strong>
      {loading ? <p style={muted}>Inapakia maoni...</p> : comments.length ? comments.map(comment => <article key={comment.id} style={{ borderTop: "1px solid #333", padding: "12px 0 4px", marginTop: 8 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
          <b style={{ fontSize: 13 }}>{comment.author_name || "Mtumiaji wa Youflix"}</b>
          <time style={{ ...muted, whiteSpace: "nowrap" }}>{new Date(comment.created_at).toLocaleDateString("sw-TZ")}</time>
        </div>
        <p style={{ margin: "7px 0", fontSize: 14, lineHeight: 1.5, overflowWrap: "anywhere" }}>{comment.content}</p>
      </article>) : <p style={muted}>Bado hakuna maoni. Kuwa wa kwanza kutoa maoni.</p>}
    </div>
  </section>;
}
