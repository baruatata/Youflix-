import Hero from "./Hero.jsx";
import Chips from "./Chips.jsx";
import { Grid, Rail } from "./VideoCard.jsx";
import { useStore } from "./store.jsx";
import { canonicalGenre, filterVideos } from "./utils.js";

const GROUPS = [
  ["Tamthilia", "drama"],
  ["Filamu", "movie"],
  ["Mawaidha", "mawaidha"],
  ["Vichekesho", "comedy"],
  ["Documentary", "documentary"],
];

export default function Home({ filt, setFilt, onOpen }) {
  const { t, videos } = useStore();
  const visibleVideos = filterVideos(videos, filt);
  const titles = { all: "Video zote", drama: t("c_drama"), movie: t("c_movie"), mawaidha: t("c_story"), comedy: t("c_comedy"), documentary: "Documentary" };
  const grouped = GROUPS.map(([title, key]) => ({
    title,
    items: videos.filter((video) => canonicalGenre(video.genre) === title),
  })).filter((group) => group.items.length);

  return <>
    <Hero onOpen={onOpen} />
    <Chips filt={filt} setFilt={setFilt} />
    {filt === "all" ? (
      <section className="catalog category-catalog">
        <div className="catalog-heading">
          <h2 className="sec">Video kwa makundi</h2>
          <span className="catalog-count">{videos.length} video</span>
        </div>
        {grouped.length ? grouped.map((group) => (
          <section className="category-row" key={group.title}>
            <div className="category-row-heading">
              <h2 className="sec">{group.title}</h2>
              <button type="button" className="category-see-all" onClick={() => setFilt(GROUPS.find((x) => x[0] === group.title)?.[1] || "all")}>Tazama zote</button>
            </div>
            <Rail title="" items={group.items} onOpen={onOpen} />
          </section>
        )) : <p className="empty">{t(videos.length ? "nogroup" : "nocat")}</p>}
      </section>
    ) : (
      <section className="catalog">
        <div className="catalog-heading">
          <h2 className="sec">{titles[filt] || "Video zote"}</h2>
          <span className="catalog-count">{visibleVideos.length} video</span>
        </div>
        <Grid items={visibleVideos} emptyMsg={t(videos.length ? "nogroup" : "nocat")} onOpen={onOpen} />
      </section>
    )}
  </>;
}
