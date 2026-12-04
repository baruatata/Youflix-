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
        <button className="pill red" onClick={onAccount}>{me ? "👤 " + me.name.split(" ")[0] : t("login")}</button>
      </div>
    </header>
    {searchOpen && <div className="searchbar"><input id="q" type="search" autoComplete="off" autoFocus value={query}
      placeholder={t("search_ph")} onChange={(e) => setQuery(e.target.value)} /></div>}
  </>;
}
