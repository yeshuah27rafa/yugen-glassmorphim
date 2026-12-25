import {useEffect} from "react";
import gsap from "gsap";
import {ScrollTrigger} from "gsap/ScrollTrigger";
import Lenis from "lenis";
gsap.registerPlugin(ScrollTrigger);
export default function Anime80sMotion(){
 useEffect(()=>{if(window.matchMedia("(prefers-reduced-motion: reduce)").matches)return undefined;
  const lenis=new Lenis({duration:1.05,smoothWheel:true,smoothTouch:false,wheelMultiplier:.9});
  const onScroll=()=>ScrollTrigger.update();lenis.on("scroll",onScroll);
  const tick=time=>lenis.raf(time*1000);gsap.ticker.add(tick);gsap.ticker.lagSmoothing(0);
  const ctx=gsap.context(()=>{gsap.utils.toArray("[data-parallax]").forEach(layer=>{const speed=Number(layer.dataset.parallax||.2);gsap.to(layer,{yPercent:speed*-34,ease:"none",scrollTrigger:{trigger:layer.closest("[data-parallax-section]")||layer,start:"top bottom",end:"bottom top",scrub:true}})});gsap.utils.toArray(".reveal").forEach(node=>gsap.fromTo(node,{y:34,opacity:0},{y:0,opacity:1,duration:.8,ease:"power3.out",scrollTrigger:{trigger:node,start:"top 88%",once:true}}))});
  return()=>{ctx.revert();gsap.ticker.remove(tick);lenis.off("scroll",onScroll);lenis.destroy();ScrollTrigger.getAll().forEach(t=>t.kill())};
 },[]);return <div className="vhs-overlay" aria-hidden="true"><span/></div>
}
