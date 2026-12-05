import {useEffect,useRef,useState} from "react";
import {useStore} from "./store.jsx";
export default function Hero({onOpen}){
  const {promos,videos}=useStore();
  const [i,setI]=useState(0);
  const x0=useRef(null);
  const n=promos.length;
  const p=n?promos[i%n]:null;
  const featured=p?.media_id?videos.find(v=>String(v.id)===String(p.media_id)):null;
  useEffect(()=>{if(n<2)return;const id=setInterval(()=>{if(!document.hidden)setI(k=>(k+1)%n)},7000);return()=>clearInterval(id)},[n]);
  useEffect(()=>setI(k=>n?k%n:0),[n]);
  const end=e=>{if(n<2||x0.current==null)return;const dx=e.changedTouches[0].clientX-x0.current;x0.current=null;if(Math.abs(dx)>40)setI(k=>(k+(dx<0?1:-1)+n)%n)};
  return <section className="hero hero-feature hero-clean" onTouchStart={e=>x0.current=e.touches[0].clientX} onTouchEnd={end} aria-roledescription="carousel">
    {n?promos.map((item,k)=><div key={item.id??item.video} className={"slide promo"+(k===i%n?" on":"")} aria-hidden={k!==i%n}><video className="hero-image hero-video" src={item.video} autoPlay muted loop playsInline preload={k===0?"auto":"metadata"} disablePictureInPicture/></div>):<div className="slide promo on"/>}
    <div className="hero-shade"/>
    <div className="hero-copy"><div className="hero-actions"><button className="hero-watch" onClick={()=>featured?onOpen(featured.id):location.hash="#join"}><span className="hero-play-icon">▶</span><span>Watch now</span></button></div></div>
    {n>1&&<div className="dots">{promos.map((item,k)=><button key={item.id??item.video} aria-label={"Tangazo "+(k+1)} className={k===i%n?"on":""} onClick={()=>setI(k)}/>)}</div>}
  </section>;
}