import { useCallback, useEffect, useState } from "react";
import Header from "./Header.jsx";
import Drawer from "./Drawer.jsx";
import Footer from "./Footer.jsx";
import Player from "./Player.jsx";
import Auth from "./Auth.jsx";
import Admin from "./Admin.jsx";
import Toast from "./Toast.jsx";
import { Grid } from "./VideoCard.jsx";
import Home from "./Home.jsx";
import Settings from "./Settings.jsx";
import Join from "./Join.jsx";
import { useStore } from "./store.jsx";
import { supabase } from "./supabase.js";

const ROUTES = ["home", "movies", "saved", "liked", "settings", "join"];
const readRoute = () => {
  const r = (location.hash || "#home").slice(1);
  return ROUTES.includes(r) ? r : "home";
};
function useRoute() {
  const [route, setRoute] = useState(readRoute);
  useEffect(() => {
    const f = () => setRoute(readRoute());
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);
  return route;
}

export default function App() {
  const { t, videos, me, logout, notify } = useStore();
  const route = useRoute();
  const [drawer, setDrawer] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [filt, setFilt] = useState("all");
  const [playingId, setPlayingId] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [savedVideos, setSavedVideos] = useState([]);
  const [likedVideos, setLikedVideos] = useState([]);

  useEffect(() => { setSearchOpen(false); setQuery(""); window.scrollTo(0, 0); }, [route]);
  useEffect(() => {
    let alive = true;
    const loadPersonalLists = async () => {
      if (!me?.id || !supabase) { setSavedVideos([]); setLikedVideos([]); return; }
      const [savedResult, likedResult] = await Promise.all([
        supabase.from("watchlist").select("media_id").eq("user_id", me.id),
        supabase.from("media_likes").select("media_id").eq("user_id", me.id),
      ]);
      if (!alive) return;
      if (savedResult.error) notify("Orodha ya video ulizohifadhi haijapatikana.");
      if (likedResult.error) notify("Orodha ya video ulizopenda haijapatikana.");
      const byId = new Map(videos.map((video) => [String(video.id), video]));
      setSavedVideos((savedResult.data || []).map((row) => byId.get(String(row.media_id))).filter(Boolean));
      setLikedVideos((likedResult.data || []).map((row) => byId.get(String(row.media_id))).filter(Boolean));
    };
    loadPersonalLists();
    return () => { alive = false; };
  }, [me?.id, videos, route, notify]);

  const playing = playingId ? videos.find((v) => v.id === playingId) : null;
  const overlay = !!playing || authOpen || adminOpen;
  useEffect(() => { document.body.style.overflow = overlay ? "hidden" : ""; }, [overlay]);

  useEffect(() => {
    const f = (e) => {
      if (e.key !== "Escape") return;
      if (drawer) setDrawer(false);
      else if (adminOpen) setAdminOpen(false);
      else if (authOpen) setAuthOpen(false);
      else if (playingId) setPlayingId(null);
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [drawer, adminOpen, authOpen, playingId]);

  const goCategory = useCallback((k) => {
    setFilt(k); setDrawer(false);
    if (location.hash !== "#home") location.hash = "#home"; else window.scrollTo(0, 0);
  }, []);
  const doSearch = useCallback((q) => { setDrawer(false); setSearchOpen(true); setQuery(q); }, []);
  const account = () => (me ? logout() : setAuthOpen(true));
  const open = (id) => setPlayingId(id);

  const q = query.trim().toLowerCase();
  let page;
  if (searchOpen && q) {
    const r = videos.filter((v) => ((v.title || "") + " " + (v.genre || "") + " " + (v.desc || "")).toLowerCase().includes(q));
    page = (<><h2 className="sec">{t("results")}: {q}</h2><Grid items={r} emptyMsg={t("none")} onOpen={open} /></>);
  } else if (route === "movies") {
    page = (<><h2 className="sec">{t("nav_movies")}</h2><Grid items={videos.filter((v) => v.type === "movie")} emptyMsg={t("nomovies")} onOpen={open} /></>);
  } else if (route === "series") {
    page = (<><h2 className="sec">{t("nav_series")}</h2><Grid items={videos.filter((v) => v.type === "series")} emptyMsg={t("noseries")} onOpen={open} /></>);
  } else if (route === "settings") {
    page = <Settings onLogin={() => setAuthOpen(true)} />;
  } else if (route === "join") {
    page = <Join onLogin={() => setAuthOpen(true)} mode="join" />;
  } else {
    page = <Home filt={filt} setFilt={setFilt} onOpen={open} />;
  }

  return (
    <>
      <Header onMenu={() => setDrawer(true)} onAccount={account}
        onSearch={() => { if (searchOpen) { setSearchOpen(false); setQuery(""); } else setSearchOpen(true); }}
        searchOpen={searchOpen} query={query} setQuery={setQuery} />
      <Drawer open={drawer} onClose={() => setDrawer(false)} route={route} filt={filt}
        onCategory={goCategory} onSearch={doSearch} onLogin={() => setAuthOpen(true)} />
      <main id="app" tabIndex={-1}>{page}</main>
      <Footer onAdmin={() => setAdminOpen(true)} />
      {playing && <Player key={playing.id} video={playing} onClose={() => setPlayingId(null)} />}
      {authOpen && <Auth onClose={() => setAuthOpen(false)} />}
      {adminOpen && <Admin onClose={() => setAdminOpen(false)} />}
      <Toast />
    </>
  );
}
