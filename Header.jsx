import { useEffect, useRef, useState } from "react";
import Icon from "./Icon";
import NotificationCenter from "./NotificationCenter.jsx";
import { useStore } from "./store.jsx";

export default function Header({ onMenu, onSearch, onAccount, searchOpen, query, setQuery }) {
  const { t, me } = useStore();
  const [userOpen, setUserOpen] = useState(false);
  const userBox = useRef(null);
  useEffect(() => {
    const closeOutside = (event) => {
      if (userBox.current && !userBox.current.contains(event.target)) setUserOpen(false);
    };
    const closeEscape = (event) => { if (event.key === "Escape") setUserOpen(false); };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeEscape);
    };
  }, []);
  const openAccount = () => { setUserOpen(false); onAccount(); };
  return <>
    <header className="top">
      <button className="icon-btn" aria-label={t("menu")} onClick={onMenu}><Icon name="menu" /></button>
      <a className="brand" href="/" aria-label="Youflix" onClick={(e) => { e.preventDefault(); window.location.hash = "#home"; window.scrollTo(0,0); }} />
      <div className="top-search">
        <Icon name="search" />
        <input type="search" autoComplete="off" value={query} placeholder={t("search_ph")} onChange={(e) => { setQuery(e.target.value); if (!searchOpen) onSearch(); }} />
        {query && <button type="button" aria-label="Futa utafutaji" onClick={() => setQuery("")}>×</button>}
      </div>
      <div className="tr">
        <NotificationCenter />
        <button className="icon-btn mobile-search-btn" aria-label={t("search_ph")} onClick={onSearch}><Icon name="search" /></button>
        <div className="profile-wrap" ref={userBox}>
          <button className={me ? "profile-pill" : "icon-btn profile-icon-btn"} type="button"
            onClick={() => setUserOpen(value => !value)} aria-expanded={userOpen}
            aria-label={userOpen ? "Funga menyu ya akaunti" : "Fungua menyu ya akaunti"}>
            {me ? <><span className="header-avatar">{me.avatarUrl ? <img src={me.avatarUrl} alt="" /> : <span>{(me.name || "M").trim().charAt(0).toUpperCase()}</span>}</span><span className="profile-pill-name">{(me.name || "Akaunti").trim().split(" ")[0]}</span></> : <Icon name="user" />}
          </button>
          {userOpen && <div className="profile-menu">
            <strong>{me ? (me.name || "Akaunti yangu") : "Karibu Youflix"}</strong>
            <button type="button" onClick={openAccount}>{me ? "Akaunti yangu" : "Ingia / Jisajili"}</button>
          </div>}
        </div>
      </div>
    </header>
    {searchOpen && <div className="searchbar"><input id="q" type="search" autoComplete="off" autoFocus value={query}
      placeholder={t("search_ph")} onChange={(e) => setQuery(e.target.value)} /></div>}
  </>;
}