import {useState} from 'react';
import {AudioLines, Bluetooth, ChevronUp, Clipboard, Command, Folder, Grid2X2, Layers, Moon, Pause, Play, Settings, Wifi, X} from 'lucide-react';
import {slots, slotNames, type Slot} from '../../lib/skins/slots';
import './playground.css';

const layouts = ['Split into Widgets', 'Combine into Island', 'Docked Taskbar'];
const finishes = ['Default Living-Glass', 'Obsidian', 'Wallpaper-Adaptive Tint', 'Theme Accent'];
const start = 'Start', calendar = 'Calendar & Media Hub', quick = 'Quick Settings', studio = 'Settings Studio';
const petals = [[start,Grid2X2], [calendar,AudioLines], ['Clipboard',Clipboard], [studio,Settings]] as const;
type Panel = typeof petals[number][0] | typeof quick | 'Alt+Tab' | 'System tray' | 'File Shelf';
type Target = 'notch' | 'dock' | Panel;
const samples = ['Lahore', 'Pitch deck.pdf', 'Meeting at 14:00'];

function Calculator(){
  const [value,setValue]=useState('48 × 25');
  const parts=value.match(/^\s*(-?\d+(?:\.\d+)?)\s*([+×*/-])\s*(-?\d+(?:\.\d+)?)\s*$/);
  const a=Number(parts?.[1]), b=Number(parts?.[3]);
  const result=({'+':a+b,'-':a-b,'×':a*b,'*':a*b,'/':a/b} as Record<string,number>)[parts?.[2] ?? ''];
  return <><input aria-label="Inline calculator" value={value} maxLength={26} onChange={e=>setValue(e.target.value)}/>
    <output>{Number.isFinite(result) ? '= '+result : 'Try 48 × 25'}</output></>;
}

export default function Playground(){
  const [layout,setLayout]=useState(0);
  const [slot,setSlot]=useState<Slot>('taskbar');
  const [mix,setMix]=useState<Partial<Record<Slot,number>>>({});
  const [pinned,pin]=useState<Target|null>(null);
  const [hover,peek]=useState<'notch'|'dock'|null>(null);
  const [playing,play]=useState(true);
  const [file,shelve]=useState('');
  const [toggles,toggle]=useState(['Wi-Fi']);
  const [selected,select]=useState(samples[0]);
  const visible=hover ?? pinned;
  const expanded=visible==='notch', wheel=visible==='dock';
  const panel=expanded||wheel ? null : visible;
  function open(target:Target|null){
    peek(null);
    pin(target);
  }
  function reveal(key:Slot){
    setSlot(key);
    open(key==='notch_expanded'?'notch':key==='dock'?'dock':key==='settings'?studio:key==='start_menu'?start:null);
  }
  function trigger(target:Target){
    return {'aria-expanded':pinned===target||hover===target, onClick:()=>open(pinned===target?null:target)};
  }
  const glass=(key:Slot)=>'frost tint-'+(mix[key]??0);
  const shelf=<label className="drop" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();shelve(e.dataTransfer.files[0]?.name??'')}}>
    <Folder size={16}/>{file || 'File Shelf · Drop or choose a file'}
    <input className="sr-only" type="file" onChange={e=>shelve(e.target.files?.[0]?.name??'')}/>
  </label>;
  const transport=<button onClick={()=>play(!playing)}>{playing?<Pause/>:<Play/>}{playing?'Pause':'Play'} · Night drive</button>;
  return <section id="playground" className="wrap lab" tabIndex={-1} aria-label="Living Desktop Playground" onKeyDown={e=>{if(e.key==='Escape')open(null)}}>
    <header><h2 className="section-title">Living Desktop Playground</h2>
    <p>Try the notch, open the radial dock or pick an app below. This browser simulation uses sample data. Files stay on your device.</p></header>
    <div className="layouts" role="group" aria-label="Taskbar layout">{layouts.map((name,i)=>
      <button key={name} aria-pressed={layout===i} onClick={()=>setLayout(i)}>{name}</button>)}</div>
    <div className="desk" data-wall={mix.wallpaper??0} onClick={e=>{if(e.currentTarget===e.target)open(null)}}
      onDragOver={e=>e.preventDefault()} onDrop={e=>e.preventDefault()}>
      <div className={'notch '+glass(expanded?'notch_expanded':'notch_closed')} data-open={expanded}
        onPointerEnter={e=>{if(e.pointerType==='mouse')peek('notch')}} onPointerLeave={()=>peek(null)}>
        <button aria-label="Dynamic Notch" {...trigger('notch')}><AudioLines/> 10:42 <Moon/></button>
        {expanded&&<div className="notch-body"><div><button onClick={()=>open(calendar)}>Media</button><button onClick={()=>open(quick)}>Controls</button><button onClick={()=>open('Clipboard')}>Clipboard</button></div>{shelf}</div>}
      </div>
      <div className={'widget '+glass('widgets')}><span>Sunday · 27 Dec</span><strong>10:42</strong><span>Lahore</span></div>
      <div className={'wheel '+glass('dock')} data-open={wheel} onPointerEnter={e=>{if(e.pointerType==='mouse')peek('dock')}} onPointerLeave={()=>peek(null)}>
        <button aria-label="Floating Dock" {...trigger('dock')}><Command/></button>
        {wheel&&petals.map(([name,Icon])=><button key={name} aria-label={'Launch '+name} onClick={()=>open(name)}><Icon/></button>)}
      </div>
      {panel&&<div key={panel} className={'preview '+glass(panel===studio?'settings':'start_menu')} role="region" aria-label={panel}>
        <header><strong>{panel}</strong><button aria-label="Close preview" onClick={()=>open(null)}><X/></button></header>
        {panel===start&&<><Calculator/><div><button onClick={()=>open('File Shelf')}><Folder/>Shelf</button><button onClick={()=>open(studio)}><Settings/>Settings</button></div></>}
        {panel==='File Shelf'&&shelf}
        {panel===calendar&&<><span>Sunday, December 27</span>{transport}<span>Focus 25 · 25:00</span></>}
        {panel===quick&&['Wi-Fi','Bluetooth','Focus'].map(t=><button key={t} aria-pressed={toggles.includes(t)} onClick={()=>toggle(toggles.includes(t)?toggles.filter(v=>v!==t):[...toggles,t])}>{t}</button>)}
        {panel==='Clipboard'&&samples.map(t=><button key={t} aria-pressed={selected===t} onClick={()=>select(t)}>{t}</button>)}
        {panel===studio&&layouts.map((l,i)=><button key={l} aria-pressed={layout===i} onClick={()=>setLayout(i)}>{l}</button>)}
        {panel==='Alt+Tab'&&<><button onClick={()=>open('File Shelf')}>File Shelf</button><button onClick={()=>open(calendar)}>Media</button></>}
        {panel==='System tray'&&<><button onClick={()=>open(quick)}><Bluetooth/>Connections</button><button onClick={()=>open(studio)}><Settings/>Settings</button></>}
      </div>}
      <div className={'bar '+glass('taskbar')} data-layout={layout}>
        <div className="system">CPU 12%<br/>RAM 42%</div>
        <div><button aria-label="Now Playing" {...trigger(calendar)}><AudioLines/><span>{playing?'Night drive':'Paused'}</span></button></div>
        <div><button aria-label="Start" title="Start" {...trigger(start)}><Grid2X2/></button><button aria-label="File Shelf" title="File Shelf" {...trigger('File Shelf')}><Folder/></button><button aria-label="Alt+Tab" title="Alt+Tab" {...trigger('Alt+Tab')}><Layers/></button><button aria-label="Clipboard" title="Clipboard" {...trigger('Clipboard')}><Clipboard/></button></div>
        <div><button aria-label="System tray" {...trigger('System tray')}><ChevronUp/></button><button aria-label={quick} title={quick} {...trigger(quick)}><Wifi/></button><button aria-label={calendar} title={calendar} {...trigger(calendar)}>10:42</button></div>
      </div>
    </div>
    <div className="mixer"><label>Skin slot<select value={slot} onChange={e=>reveal(e.target.value as Slot)}>{slotNames.map(s=><option key={s} value={s}>{slots[s][0]}</option>)}</select></label>
      <div role="group" aria-label="Preview finish">{finishes.map((name,i)=><button key={name} aria-pressed={(mix[slot]??0)===i} onClick={()=>{setMix({...mix,[slot]:i});reveal(slot)}}><i data-color={i}/>{name}</button>)}</div>
      <button onClick={()=>{setMix({});reveal('taskbar');setLayout(0)}}>Reset style</button>
    </div>
  </section>;
}
