import { useEffect, useRef, useState } from "react";
import { useStore } from "./store.jsx";
import { fmtPhone } from "./utils.js";
import { supabase } from "./supabase.js";

const dateText = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("sw-TZ", { day: "numeric", month: "long", year: "numeric" });
};

export default function Settings({ onLogin }) {
  const { t, me, logout, state, notify, update } = useStore();
  const [cacheBusy, setCacheBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const photoInput = useRef(null);

  const uploadProfilePhoto = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || photoBusy) return;
    if (!me || !supabase) return notify("Ingia kwenye akaunti kwanza.");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return notify("Chagua picha ya JPG, PNG au WEBP.");
    if (file.size > 2 * 1024 * 1024) return notify("Picha isizidi MB 2.");
    setPhotoBusy(true);
    try {
      const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
      const path = me.id + "/profile-" + Date.now() + "." + ext;
      const { error: uploadError } = await supabase.storage.from("avatars").upload(path, file, {
        cacheControl: "3600", upsert: false, contentType: file.type,
      });
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from("avatars").getPublicUrl(path);
      const avatarUrl = data?.publicUrl;
      if (!avatarUrl) throw new Error("Kiungo cha picha hakikupatikana.");
      const { error: profileError } = await supabase.auth.updateUser({ data: { avatar_url: avatarUrl } });
      if (profileError) throw profileError;
      update((s) => ({ users: (s.users || []).map((u) => u.id === me.id ? { ...u, avatarUrl } : u) }));
      notify("Picha ya profile imehifadhiwa.");
    } catch (error) {
      notify(error?.message || "Imeshindikana kupakia picha.");
    } finally {
      setPhotoBusy(false);
    }
  };

  const clearYouflixCache = async () => {
    if (cacheBusy) return;
    setCacheBusy(true);
    try {
      if ("caches" in window) {
        const keys = await window.caches.keys();
        await Promise.all(keys.filter((key) => key.startsWith("youflix-react-")).map((key) => window.caches.delete(key)));
      }
      notify("Cache ya Youflix imesafishwa. Inasasisha maudhui...");
      window.location.reload();
    } catch (error) {
      setCacheBusy(false);
      notify("Imeshindikana kusafisha cache. Tafadhali jaribu tena.");
    }
  };
  const sub = state.subscription;
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  const startsAt = sub?.starts_at ? new Date(sub.starts_at).getTime() : null;
  const endsAt = sub?.ends_at ? new Date(sub.ends_at).getTime() : null;
  const validStart = startsAt === null || Number.isFinite(startsAt) && startsAt <= now;
  const validEnd = endsAt !== null && Number.isFinite(endsAt);
  const active = !!sub && sub.status === "active" && validStart && validEnd && endsAt > now;
  const expired = !!sub && (sub.status === "expired" || sub.status === "active" && validEnd && endsAt <= now);
  const remainingMinutes = active ? Math.max(0, Math.ceil((endsAt - now) / 60000)) : null;
  const remainingHours = remainingMinutes === null ? null : Math.floor(remainingMinutes / 60);
  const remainingRemainder = remainingMinutes === null ? null : remainingMinutes % 60;
  const remainingLabel = remainingMinutes === null ? "" :
    remainingMinutes < 1 ? "Chini ya dakika 1" :
    remainingHours > 0 ? `${remainingHours} saa na ${remainingRemainder} dakika` :
    `${remainingRemainder} dakika`;
  const statusLabel = active ? "KINAENDELEA" : expired ? "KIMEISHA" :
    sub?.status === "pending" ? "INASUBIRI UTHIBITISHO" :
    sub?.status === "cancelled" ? "IMEFUTWA" : sub?.status || "HAIJAAMILISHWA";

  return (
    <>
      <h2 className="sec">Akaunti</h2>
      <div className="set profile-settings">
        {me ? (
          <div className="profile-card">
            <div className="profile-identity">
              <div className="profile-avatar">
                {me.avatarUrl ? <img src={me.avatarUrl} alt="Picha ya profile" /> : <span>{(me.name || "M").trim().charAt(0).toUpperCase()}</span>}
              </div>
              <div className="profile-details">
                <strong>{me.name || "Mteja"}</strong>
                <small>{fmtPhone(me.contact)}</small>
                <span className="profile-status">Akaunti ya Youflix</span>
              </div>
            </div>
            <input ref={photoInput} className="profile-file-input" type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadProfilePhoto} />
            <button className="btn profile-photo-btn" type="button" onClick={() => photoInput.current?.click()} disabled={photoBusy}>
              {photoBusy ? "Inapakia picha..." : me.avatarUrl ? "Badilisha picha" : "Weka picha ya profile"}
            </button>
            <p className="help profile-help">JPG, PNG au WEBP. Ukubwa wa juu MB 2.</p>
            <button className="btn ghost" onClick={logout}>{t("a_logout")}</button>
          </div>
        ) : (
          <div className="toggle"><span>Hujaingia kwenye akaunti</span><button className="btn" onClick={onLogin}>{t("login")}</button></div>
        )}
      </div>

      <h2 className="sec">Hali ya kifurushi</h2>
      <div className="set">
        {!me ? (
          <p className="help">Ingia kwenye akaunti yako ili kuona hali ya kifurushi.</p>
        ) : !sub ? (
          <div className="toggle"><span>Huna kifurushi kilichowashwa kwa sasa.</span></div>
        ) : (
          <>
            <div className="toggle"><span>Kifurushi</span><strong>{sub.plan || "—"}</strong></div>
            <div className="toggle"><span>Hali</span><strong style={{ color: active ? "#35d07f" : expired ? "#ff5963" : "var(--tx)" }}>{statusLabel}</strong></div>
            <div className="toggle"><span>Tarehe ya kuanza</span><strong>{dateText(sub.starts_at)}</strong></div>
            <div className="toggle"><span>Tarehe ya mwisho</span><strong>{dateText(sub.ends_at)}</strong></div>
            {active && remainingLabel && <div className="toggle"><span>Muda uliobaki</span><strong>{remainingLabel}</strong></div>}
            {expired && (
              <div role="alert" style={{ padding: 15, borderRadius: 10, border: "1px solid #e5091466", background: "#e5091418" }}>
                <strong style={{ color: "#ff5963" }}>KIFURUSHI CHAKO KIMEISHA</strong>
                <p style={{ margin: "7px 0 12px", color: "var(--tx)", fontSize: 14 }}>Muda wa kifurushi hiki umefika mwisho. Ili kuendelea kutazama filamu na tamthilia, tafadhali omba kifurushi kipya.</p>
                <a className="btn" href="#join" style={{ display: "inline-block", textAlign: "center" }}>JIUNGE UPYA</a>
              </div>
            )}
            {!active && !expired && sub.status === "pending" && <p className="help">Malipo yako yanahakikiwa. Kifurushi kitaanza baada ya Admin kuthibitisha malipo.</p>}
          </>
        )}
      </div>
      {me && !active && !expired && !sub && <div className="set" style={{ marginTop: 14 }}><a className="btn" href="#join" style={{ display: "block", textAlign: "center", textDecoration: "none" }}>Jiunge na Youflix</a></div>}
      <h2 className="sec">Safisha cache</h2>
      <div className="set">
        <p className="help">Ikiwa picha za matangazo au mabango ya Hero hazijasasishwa, safisha cache ili Youflix ipakue taarifa mpya.</p>
        <button className="btn" type="button" onClick={clearYouflixCache} disabled={cacheBusy}>{cacheBusy ? "Inasafisha..." : "Safisha cache"}</button>
        <p className="help">Haitafuta akaunti, vifurushi, historia au video zako.</p>
      </div>
      <p className="help">Hapa unaweza kuona kifurushi chako na muda uliobaki.</p>
    </>
  );
}
