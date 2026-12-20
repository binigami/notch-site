import {useEffect,useRef,useState} from 'react';
import {AudioLines,Check,Command,Focus,Layers,Moon,MousePointer2} from 'lucide-react';
import {SegmentedControl} from '../ui/MotionPrimitives';

type Mode='Notch'|'Island'|'Dock';
const modes=[{value:'Notch',label:'Notch'},{value:'Island',label:'Island'},{value:'Dock',label:'Dock'}] as const;
const surfaces=[
 ['obsidian','Obsidian','#35383d'],['pure','Pure Black','#131313'],['chroma','Chroma','#65928a'],
 ['rose','Rosé','#bb7c7e'],['sakura','Sakura','#d8a9b1'],['candy','Candy Glass','#9f9bbb'],['video','Live Video','#477ba3'],
] as const;
const skins=[['icon','Icon Orb','#596674'],['watch','Vector Dial','#76a846'],['relay','Relay Orb','#b94d4b'],['pet','Pet in Orb','#ad996e']] as const;
const ord:Record<Mode,string>={Notch:'01',Island:'02',Dock:'03'};
const captions:Record<Mode,string>={Notch:'Edge-mounted bar',Island:'Detached capsule',Dock:'Floating instrument'};
function Cat(){return <svg className="spec-cat" aria-hidden="true" viewBox="0 0 56 28" fill="currentColor" shapeRendering="crispEdges"><path d="M3 14h3v4h6v-7h3V8h12v3h4v3h3v-4h3V6h3v4h6V7h3v4h3v10h-3v3H12v-3H6v-3H3z"/><path fill="#141414" d="M37 16h3v2h-3zm9 0h3v2h-3zM15 21h8v2h-8z"/></svg>}
export default function Specimen(){
 const [mode,setMode]=useState<Mode>('Notch'),[surface,setSurface]=useState<string>('obsidian'),[skin,setSkin]=useState<string>('icon'),[opened,setOpened]=useState(false),[hover,setHover]=useState(false),[time,setTime]=useState('09:41');
 const stage=useRef<HTMLDivElement>(null),atmos=useRef<HTMLDivElement>(null);
 const expanded=opened||hover;
 useEffect(()=>{const update=()=>setTime(new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit'}).format(new Date()));update();const it=window.setInterval(update,15000);return()=>window.clearInterval(it);},[]);
 useEffect(()=>{const host=atmos.current;if(!host)return;const ac=new AbortController();let loaded=false;const mq=matchMedia('(prefers-reduced-motion: reduce)');let inView=false;
 const init=()=>{if(!loaded&&!mq.matches&&inView){loaded=true;void import('./atmosphere').then(x=>x.mountAtmosphere(host,ac.signal)).catch(()=>{host.dataset.atmosphere='static'})}};
 const io=new IntersectionObserver(([e])=>{inView=e?.isIntersecting??false;init()},{rootMargin:'48px'});io.observe(host);mq.addEventListener('change',init);return()=>{ac.abort();io.disconnect();mq.removeEventListener('change',init)}},[]);
 function changeMode(m:Mode){setMode(m);setHover(false);setOpened(false)}
 const choices=mode==='Dock'?skins:surfaces, active=mode==='Dock'?skin:surface;
 return <div className="spec-instrument" data-hero-stage data-mode={mode} ref={stage}>
 <div className="visual-stage" data-surface={mode==='Dock'?'obsidian':surface}>
 <div className="stage-topline"><span><i className="live-dot"/> INTERACTIVE STUDY</span><span>FIG. 01 / {ord[mode]}</span></div>
 <div className="stage-cross cross-l" aria-hidden="true">+</div><div className="stage-cross cross-r" aria-hidden="true">+</div>
 <div className="stage-etch" aria-hidden="true"><img src="/art/milled-loop.svg" alt="" width="740" height="470" fetchPriority="high"/></div>
 <div className="atmosphere" data-atmosphere="static" ref={atmos} aria-hidden="true"/>
 <div className="shell-pin"><button type="button" aria-label={(expanded?'Collapse ':'Expand ')+mode+' preview'} aria-expanded={expanded} className={'spec-shell spec-'+mode.toLowerCase()+(expanded?' is-expanded':'')} data-skin={skin} data-surface={surface}
 onPointerEnter={e=>{if(e.pointerType==='mouse')setHover(true)}} onPointerLeave={()=>{setHover(false);setOpened(false)}} onClick={()=>setOpened(v=>!v)} onKeyDown={e=>{if(e.key==='Escape'){setHover(false);setOpened(false)}}}>
 {mode!=='Dock'?<><span className="shell-idle"><Cat/><span className="shell-clock">{time}</span><span className="shell-audio"><i/><i/><i/><i/></span></span><span className="shell-contents" aria-hidden={!expanded}><span><Moon size={17}/>Focus</span><span><AudioLines size={17}/>Audio</span><span><Layers size={17}/>Shelf</span></span></>:<><span className={'spec-orb orb-'+skin}>{skin==='icon'?<Command size={28}/>:skin==='watch'?<i className="hourglass"/>:skin==='relay'?<i className="orb-key"/>:<Cat/>}</span><span className="orb-satellites" aria-hidden="true"><i><Focus size={14}/></i><i><Layers size={14}/></i><i><AudioLines size={14}/></i></span></>}
 </button></div>
 <div className="stage-caption"><span><b>{captions[mode]}</b><small>{mode==='Dock'?'Tap for the concept ring':'Hover or tap to expand'}</small></span><MousePointer2 aria-hidden="true" size={17}/></div>
 </div>
 <div className="spec-console"><div className="mode-row"><span className="console-label">Shell</span><SegmentedControl label="Shell mode" value={mode} options={modes} onChange={changeMode}/></div>
 <div className="finish-row"><span className="console-label">{mode==='Dock'?'Skin':'Finish'}</span><div className="finish-choices" role="group" aria-label={mode==='Dock'?'Dock skin':'Surface finish'}>{choices.map(([key,label,color])=><button key={key} type="button" className="swatch" aria-label={label} title={key==='watch'?'Vector Dial · Omnitrix-inspired watch':key==='relay'?'Relay Orb · Poké-style finish':label} aria-pressed={active===key} style={{backgroundColor:color}} onClick={()=>mode==='Dock'?setSkin(key):setSurface(key)}>{active===key?<Check size={12}/>:null}</button>)}</div><span className="finish-name">{choices.find(c=>c[0]===active)?.[1]}</span></div>
 </div></div>;
}
