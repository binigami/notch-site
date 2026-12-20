import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Check, Copy, LoaderCircle } from 'lucide-react';
const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
export type SegmentOption<T extends string = string> = { value:T; label:ReactNode; title?:string };
export function SegmentedControl<T extends string>({label,options,value,onChange,className=''}:{label:string;options:readonly SegmentOption<T>[];value:T;onChange:(v:T)=>void;className?:string}) {
 const box=useRef<HTMLDivElement>(null);
 const [ink,setInk]=useState<CSSProperties>({opacity:0});
 useBrowserLayoutEffect(()=>{
   const root=box.current;if(!root)return;
   const measure=()=>{const b=root.querySelector<HTMLButtonElement>('[aria-pressed="true"]');if(b)setInk({width:b.offsetWidth,height:b.offsetHeight,transform:`translate(${b.offsetLeft}px,${b.offsetTop}px)`,opacity:1});};
   measure();const ob=new ResizeObserver(measure);ob.observe(root);for(const b of root.querySelectorAll('button'))ob.observe(b);return()=>ob.disconnect();
 },[value,options]);
 return <div ref={box} role="group" aria-label={label} className={'segment '+className}><span className="segment-ink" aria-hidden="true" style={ink}/>{options.map(o=><button type="button" key={o.value} title={o.title} aria-pressed={value===o.value} onClick={()=>onChange(o.value)}>{o.label}</button>)}</div>;
}
export function CountUp({value,suffix=''}:{value:number;suffix?:string}) {
 const el=useRef<HTMLSpanElement>(null);
 useEffect(()=>{const node=el.current;if(!node)return;const media=matchMedia('(prefers-reduced-motion: reduce)');if(media.matches)return;
 let raf=0; const observer=new IntersectionObserver(entries=>{if(!entries[0]?.isIntersecting)return;observer.disconnect();const start=performance.now();const tick=(t:number)=>{const p=Math.min(1,(t-start)/700);node.textContent=String(Math.round(value*(1-(1-p)**3)))+suffix;if(p<1)raf=requestAnimationFrame(tick);};raf=requestAnimationFrame(tick);}); observer.observe(node);
 const motion=()=>{if(media.matches){cancelAnimationFrame(raf);observer.disconnect();node.textContent=String(value)+suffix;}};media.addEventListener('change',motion);return()=>{observer.disconnect();cancelAnimationFrame(raf);media.removeEventListener('change',motion);};},[value,suffix]);
 return <span ref={el} aria-label={String(value)+suffix} className="metric-number">{value}{suffix}</span>;
}
export function CopyButton({text,label='Copy',copiedLabel='Copied'}:{text:string;label?:string;copiedLabel?:string}){
 const [s,setS]=useState<'idle'|'copied'|'failed'>('idle');const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current)},[]);
 const copy=async()=>{try{await navigator.clipboard.writeText(text);setS('copied');}catch{setS('failed');}if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(()=>setS('idle'),2300);};
 return <button type="button" className="btn copy-btn" onClick={copy} aria-live="polite">{s==='copied'?<Check aria-hidden="true" size={15}/>:<Copy aria-hidden="true" size={15}/>} {s==='idle'?label:s==='copied'?copiedLabel:'Copy unavailable'}</button>;
}
export function PendingGlyph({pending}:{pending:boolean}){return pending?<LoaderCircle size={16} aria-hidden="true" className="loading-spin"/>:null;}
