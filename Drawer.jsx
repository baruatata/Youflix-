import { useState } from "react";
import Icon from "./Icon";
import { useStore } from "./store.jsx";

const CATS = [
  ["drama", "drama", "c_drama"], ["mawaidha", "story", "c_story"], ["movie", "movies", "c_movie"],
  ["comedy", "comedy", "c_comedy"], ["documentary", "story", "Documentary"],
];
export default function Drawer({ open, onClose, route, filt, onCategory, onSearch, onLogin }) {
  const { t, me, logout } = useStore();
  const [dq, setDq] = useState("");
  const home = route === "home";
  const cat = (k, icon, label) => <a key={k} href="#home" className={home && filt === k ? "on" : ""}
    onClick={(e) => { e.preventDefault(); onCategory(k); }}><Icon name={icon} /><span>{label}</span></a>;
  return <>
    <div className={"scrim" + (open ? " on" : "")} onClick={onClose} />
    <aside className={"drawer" + (open ? " on" : "")} aria-label={t("menu")}>
      <div className="dr-head"><a className="brand" href="#home" aria-label="Youflix" onClick={onClose} />
        <button className="icon-btn" aria-label={t("close")} onClick={onClose}><Icon name="back" /></button></div>
      <form className="dr-search" onSubmit={(e) => { e.preventDefault(); onSearch(dq); setDq(""); }}>
        <Icon name="search" /><input type="search" autoComplete="off" value={dq} placeholder={t("search_ph")} onChange={(e) => setDq(e.target.value)} />
      </form>
      <nav className="dr-nav">
        <p className="dr-h">MENYU KUU</p>
        <a href="#home" className={home && filt === "all" ? "on" : ""} onClick={(e) => { e.preventDefault(); onCategory("all"); }}><Icon name="home" /><span>{t("nav_home")}</span></a>
        <a href="#movies" className={route === "movies" ? "on" : ""} onClick={onClose}><Icon name="movies" /><span>{t("nav_movies")}</span></a>
        <a href="#saved" className={route === "saved" ? "on" : ""} onClick={onClose}><Icon name="mylist" /><span>Zilizohifadhiwa</span></a>\n        <a href="#liked" className={route === "liked" ? "on" : ""} onClick={onClose}><Icon name="fire" /><span>Nilizopenda</span></a>
        <div className="dr-sep" /><p className="dr-h">MAKUNDI MAARUFU</p>
        {CATS.map(([k, icon, label]) => cat(k, icon, t(label)))}
        <div className="dr-sep" />
        <a href="#join" className={route === "join" ? "on" : ""} onClick={onClose}><Icon name="package" /><span>Kujiunga</span></a>
        <a href="#settings" className={route === "settings" ? "on" : ""} onClick={onClose}><Icon name="user" /><span>Kifurushi Changu</span></a>
        <a href="#" onClick={(e) => { e.preventDefault(); onClose(); me ? logout() : onLogin(); }}><Icon name="user" /><span>{me ? me.name + " · " + t("a_logout") : t("login")}</span></a>
      </nav>
      <div className="drawer-bottom">© 2026 Youflix <span>● HD</span></div>
    </aside>
  </>;
}
