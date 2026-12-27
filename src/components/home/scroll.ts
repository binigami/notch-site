export async function startHomeMotion(root:HTMLElement,signal:AbortSignal){
 const [{gsap},{ScrollTrigger},{default:Lenis}]=await Promise.all([import('gsap'),import('gsap/ScrollTrigger'),import('lenis')]);
 if(signal.aborted)return;gsap.registerPlugin(ScrollTrigger);const match=gsap.matchMedia();
 match.add('(prefers-reduced-motion: no-preference)',()=>{
  const lenis=new Lenis({smoothWheel:true,duration:.85,anchors:{offset:-70},prevent:el=>el.closest('dialog,[data-lenis-prevent]')!==null});
  lenis.on('scroll',ScrollTrigger.update);const tick=(t:number)=>lenis.raf(t*1000);gsap.ticker.add(tick);
  const hero=root.querySelector('.home-hero'),etch=root.querySelector('.stage-etch'),stage=root.querySelector('.shell-pin');
  if(hero){const vars={trigger:hero,start:'top top',end:'bottom top',scrub:true};if(etch)gsap.to(etch,{yPercent:8,rotation:2.4,ease:'none',scrollTrigger:vars});if(stage)gsap.to(stage,{y:-26,ease:'none',scrollTrigger:vars});}
  root.querySelectorAll<HTMLElement>('[data-rise]').forEach(el=>{
   if(el.getBoundingClientRect().top<window.innerHeight*.96)return;
   gsap.fromTo(el,{y:19,opacity:.35},{y:0,opacity:1,duration:.58,ease:'power2.out',scrollTrigger:{trigger:el,start:'top 96%',once:true}});
  });
  return ()=>{gsap.ticker.remove(tick);lenis.destroy()};
 },root);
 signal.addEventListener('abort',()=>match.revert(),{once:true});
}
