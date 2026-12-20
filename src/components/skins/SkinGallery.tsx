import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { ArrowDownUp, ArrowUpRight, Search, X } from 'lucide-react';
import { z } from 'zod';
import type { Skin } from '../../lib/skins/repository';
import { TARGETS, TARGET_LABELS, type SkinTarget } from '../../lib/skins/manifestSchema';
import { SkinPlate } from './SkinPlate';
import { FavoriteButton } from './FavoriteButton';
import { SegmentedControl } from '../ui/MotionPrimitives';
import './skins.css';
const filters=[{value:'all',label:'All'},...TARGETS.map(value=>({value,label:TARGET_LABELS[value]}))] as const;
const querySchema = z.string().max(80);
const sortSchema=z.enum(['curated','title','reverse']);
type Filter='all'|SkinTarget;
export default function SkinGallery({skins}:{skins:Skin[]}) {
  const [filter,setFilter]=useState<Filter>('all'),[query,setQuery]=useState(''),[sort,setSort]=useState<z.infer<typeof sortSchema>>('curated');
  const [changing,setChanging]=useState(false),timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const input=useRef<HTMLInputElement>(null);
  useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);},[]);
  function flash(){if(timer.current)clearTimeout(timer.current);if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;setChanging(true);timer.current=setTimeout(()=>setChanging(false),185);}
  const items=useMemo(()=>{
    const q=query.trim().toLocaleLowerCase();
    const result=skins.filter(s=>(filter==='all'||s.manifest.target===filter)&&[s.title,s.manifest.description,s.finish,s.art,TARGET_LABELS[s.manifest.target],...s.manifest.tags,...(s.art==='vector'?['Omnitrix inspired watch']:s.art==='relay'?['Poké style orb','Poke style orb']:[])].join(' ').toLocaleLowerCase().includes(q));
    if(sort==='title') result.sort((a,b)=>a.title.localeCompare(b.title,'en'));if(sort==='reverse') result.reverse();
    return result;
  },[skins,query,sort,filter]);
  function search(e:ChangeEvent<HTMLInputElement>){const v=querySchema.safeParse(e.currentTarget.value);if(v.success){setQuery(v.data);flash();}}
  return <section className="skin-library" aria-label="Skin catalog">
    <div className="skin-toolbar">
      <div className="skin-filters"><SegmentedControl<Filter> label="Filter skins" options={filters} value={filter} onChange={v=>{setFilter(v);flash();}}/></div>
      <div className="skin-query"><Search size={16} aria-hidden="true"/><input type="search" ref={input} value={query} aria-label="Search skins" maxLength={80} placeholder="Search skins" onChange={search}/>{query&&<button type="button" title="Clear search" aria-label="Clear search" onClick={()=>{setQuery('');input.current?.focus();flash();}}><X size={15}/></button>}</div>
    </div>
    <div className="skin-list-meta"><p aria-live="polite"><span className="skin-mark"/> {String(items.length).padStart(2,'0')} {items.length===1?'study':'studies'} on view</p>
      <label className="skin-sort" data-sort={sort}><span className="skin-sort-track" aria-hidden="true"><i/></span><ArrowDownUp size={13} aria-hidden="true"/><select aria-label="Sort skins" value={sort} onChange={e=>{const v=sortSchema.safeParse(e.target.value);if(v.success){setSort(v.data);flash();}}}><option value="curated">Curated order</option><option value="title">Title: A–Z</option><option value="reverse">Reverse index</option></select></label>
    </div>
    <div className={'skin-grid'+(changing?' changing':'')} aria-busy={changing}>
      {items.map(s=><article className="skin-card" key={s.slug}>
        <a className="skin-image-link" href={'/skins/'+s.slug+'/'} tabIndex={-1} aria-hidden="true"><SkinPlate kind={s.art}/><span className="skin-image-code">S / {s.number}</span><span className="skin-open-icon"><ArrowUpRight size={17}/></span></a>
        <div className="skin-card-data"><div><span className="skin-kicker">{TARGET_LABELS[s.manifest.target]} <span aria-hidden="true">/</span> {s.finish}</span>
          <h2><a href={'/skins/'+s.slug+'/'}>{s.title}</a></h2></div><FavoriteButton title={s.title} slug={s.slug}/></div>
      </article>)}
    </div>
    {!items.length&&<div className="skin-empty"><Search size={28}/><h2>No studies in view.</h2><p>Try another term or browse the complete collection.</p><button type="button" className="btn" onClick={()=>{setQuery('');setFilter('all');flash();}}>Reset filters</button></div>}
  </section>;
}
