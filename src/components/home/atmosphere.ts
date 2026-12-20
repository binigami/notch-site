/** Only imported by the visible Home specimen. Never imported by the shell or catalog. */
export async function mountAtmosphere(host:HTMLElement, signal:AbortSignal){
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 if(motion.matches || signal.aborted)return;
 const canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');
 const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power',premultipliedAlpha:true});
 if(!context || signal.aborted){host.dataset.atmosphere='static';return;}
 let running=false,visible=true,last=-100,raf=0,ptr=0,off=0;
 let renderer:import('three').WebGLRenderer|undefined,geo:import('three').BufferGeometry|undefined,mat:import('three').LineBasicMaterial|undefined;
 let observer:ResizeObserver|undefined,view:IntersectionObserver|undefined;
 const destroy=()=>{cancelAnimationFrame(raf);observer?.disconnect();view?.disconnect();geo?.dispose();mat?.dispose();renderer?.dispose();canvas.remove();host.dataset.atmosphere='static'};
 signal.addEventListener('abort',destroy,{once:true});
 try {
  const THREE=await import('three');if(signal.aborted||motion.matches){destroy();return;}
  renderer=new THREE.WebGLRenderer({canvas,context,alpha:true,antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.setClearColor(0,0);
  const camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,10);camera.position.z=3;
  const scene=new THREE.Scene(),pts:number[]=[];
  for(let band=0;band<3;band++){
   const r=.72+band*.073;
   for(let i=0;i<144;i++){
    if((i+band*17)%44>31)continue;
    for(const j of [i,i+1]){const a=j/144*Math.PI*2;const x=Math.cos(a)*r*1.22, y=Math.sin(a)*r*.72;pts.push(x*Math.cos(-.24)-y*Math.sin(-.24),x*Math.sin(-.24)+y*Math.cos(-.24),0);}
   }
  }
  geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));mat=new THREE.LineBasicMaterial({color:0xa8b4c0,transparent:true,opacity:.21});
  const line=new THREE.LineSegments(geo,mat);scene.add(line);
  const resize=()=>{if(host.clientWidth&&host.clientHeight)renderer?.setSize(host.clientWidth,host.clientHeight,false)};
  let lost=false;
  const loop=(t:number)=>{if(!running||lost)return;if(t-last>1000/24){last=t;off+=(ptr-off)*.075;line.rotation.z=.015*Math.sin(t*.00023)+off*.018;line.position.x=off*.024;line.position.y=Math.min(.09,window.scrollY*.00012);renderer?.render(scene,camera);}raf=requestAnimationFrame(loop)};
  const sync=()=>{const desired=!signal.aborted&&visible&&!document.hidden&&!motion.matches&&!lost;if(desired&&!running){running=true;last=-100;raf=requestAnimationFrame(loop)}else if(!desired&&running){running=false;cancelAnimationFrame(raf)}canvas.hidden=motion.matches};
  const parent=host.parentElement;
  parent?.addEventListener('pointermove',(e:PointerEvent)=>{const b=host.getBoundingClientRect();ptr=Math.max(-1,Math.min(1,(e.clientX-b.x)/Math.max(1,b.width)*2-1))},{passive:true,signal});
  parent?.addEventListener('pointerleave',()=>ptr=0,{signal});document.addEventListener('visibilitychange',sync,{signal});motion.addEventListener('change',sync,{signal});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;host.dataset.atmosphere='static';sync()},{signal});
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;host.dataset.atmosphere='webgl';resize();sync()},{signal});
  observer=new ResizeObserver(resize);observer.observe(host);view=new IntersectionObserver(([entry])=>{visible=entry?.isIntersecting??false;sync()});view.observe(host);
  host.append(canvas);host.dataset.atmosphere='webgl';resize();sync();
 }catch{destroy();}
}
