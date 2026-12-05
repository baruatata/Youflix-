import Icon from "./Icon";
import NotificationCenter from "./NotificationCenter.jsx";
import { useStore } from "./store.jsx";

export default function Header({ onMenu, onSearch, onAccount, searchOpen, query, setQuery }) {
  const { t, me } = useStore();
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
        {me && <NotificationCenter />}
        <button className="icon-btn mobile-search-btn" aria-label={t("search_ph")} onClick={onSearch}><Icon name="search" /></button>
        <button className={me ? "profile-pill" : "pill red"} onClick={onAccount} aria-label={me ? "Fungua akaunti" : t("login")}>
          {me ? <>
            <span className="header-avatar">{me.avatarUrl ? <img src={me.avatarUrl} alt="" /> : <span>{(me.name || "M").trim().charAt(0).toUpperCase()}</span>}</span>
            <span className="profile-pill-name">{(me.name || "Akaunti").trim().split(" ")[0]}</span>
          </> : t("login")}
        </button>
      </div>
    </header>
    {searchOpen && <div className="searchbar"><input id="q" type="search" autoComplete="off" autoFocus value={query}
      placeholder={t("search_ph")} onChange={(e) => setQuery(e.target.value)} /></div>}
  </>;
}
