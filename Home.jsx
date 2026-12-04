import Hero from "./Hero.jsx";
import Chips from "./Chips.jsx";
import { Grid } from "./VideoCard.jsx";
import { useStore } from "./store.jsx";
import { filterVideos } from "./utils.js";

export default function Home({ filt, setFilt, onOpen }) {
  const { t, videos } = useStore();
  const visibleVideos = filterVideos(videos, filt);
  const titles = {
    all: "Video zote",
    drama: t("c_drama"),
    movie: t("c_movie"),
    mawaidha: t("c_story"),
    comedy: t("c_comedy"),
    documentary: "Documentary",
  };

  return (
    <>
      <Hero />
      <Chips filt={filt} setFilt={setFilt} />
      <section className="catalog">
        <div className="catalog-heading">
          <h2 className="sec">{titles[filt] || "Video zote"}</h2>
          <span className="catalog-count">{visibleVideos.length}</span>
        </div>
        <Grid
          items={visibleVideos}
          emptyMsg={t(videos.length ? "nogroup" : "nocat")}
          onOpen={onOpen}
        />
      </section>
    </>
  );
}
