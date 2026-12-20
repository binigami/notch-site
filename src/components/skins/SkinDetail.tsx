import { useEffect, useState } from 'react';
import { ArrowDownToLine, ArrowUpRight, ChevronDown, Frame, Maximize2, Minimize2, Moon, Sun } from 'lucide-react';
import { TARGET_LABELS } from '../../lib/skins/manifestSchema';
import type { Skin } from '../../lib/skins/repository';
import type { PackMetadata } from '../../lib/skins/packMetadata';
import { CopyButton, SegmentedControl } from '../ui/MotionPrimitives';
import { SkinPlate, normalMode, type ShellMode } from './SkinPlate';
import { FavoriteButton } from './FavoriteButton';
import './skins.css';
const modes: {value:ShellMode;label:string}[]=[{value:'Notch',label:'Notch'},{value:'Island',label:'Island'},{value:'Dock',label:'Dock'}];
const backdrops=[{value:'dark',label:<><Moon size={13} aria-hidden="true"/> Dark</>},{value:'light',label:<><Sun size={13} aria-hidden="true"/> Light</>}] as const;
export default function SkinDetail({skin:s,pack}:{skin:Skin;pack:PackMetadata}){
  const [mode,setMode]=useState<ShellMode>(normalMode(s.art)),[bg,setBg]=useState<'dark'|'light'>(s.art==='relay'||s.art==='ceramic'?'light':'dark');
  const [expanded,setExpanded]=useState(false),[url,setUrl]=useState('');
  useEffect(()=>{setUrl(new URL(location.pathname,location.origin).href);},[]);
  return <div className="skin-detail">
    <div className="skin-detail-top">
      <section aria-label="Live skin preview" className="skin-viewer">
        <div className="skin-viewer-label"><span><Frame size={13}/> Interactive specimen</span><span>Plate {s.number}</span></div>
        <div className="skin-stage" data-mode={mode} data-backdrop={bg}><SkinPlate kind={s.art} mode={mode} backdrop={bg} expanded={expanded} large/>
          <button type="button" className="skin-expand" aria-pressed={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?<Minimize2 size={14}/>:<Maximize2 size={14}/>} {expanded?'Collapse preview':'Expand preview'}</button>
        </div>
        <div className="skin-stage-controls"><SegmentedControl label="Preview shell" options={modes} value={mode} onChange={setMode}/><SegmentedControl label="Preview backdrop" options={backdrops} value={bg} onChange={setBg}/></div>
      </section>
      <div className="skin-detail-copy">
        <p className="eyebrow">Study {s.number} <span aria-hidden="true">/</span> {TARGET_LABELS[s.manifest.target]}</p>
        <h1>{s.title}<span>.</span></h1><p className="skin-lead">{s.note}</p>
        <dl className="skin-detail-meta"><div><dt>Material</dt><dd>{s.finish}</dd></div><div><dt>Designed for</dt><dd>{TARGET_LABELS[s.manifest.target]}</dd></div><div><dt>Compatibility</dt><dd>Windows 11 · Shell API {s.manifest.compatibility.shellApi}</dd></div><div><dt>Edition</dt><dd>Sample · v{s.manifest.version}</dd></div></dl>
        <div className="skin-actions"><a className="btn btn-primary" href={pack.url} download={s.slug+'.json'}><ArrowDownToLine size={16}/>Download pack</a><FavoriteButton slug={s.slug} title={s.title} label/></div>
        <p className="skin-footnote">Sample manifest pack · JSON · {pack.bytes} bytes. No installer, media or executable code.</p>
      </div>
    </div>
    <section className="skin-evidence" aria-labelledby="skin-files">
      <div className="skin-evidence-intro"><p className="eyebrow">Package / 01</p><h2 id="skin-files">Inside the pack.</h2><p>A readable description of this study, ready to inspect or try in the local <a href="/skins/upload/">upload workspace</a>. It does not install a desktop skin.</p>
        <div className="skin-tags">{s.manifest.tags.map(t=><span key={t}>{t}</span>)}</div></div>
      <div className="skin-inspect">
        <div className="skin-hash"><div><p className="eyebrow">SHA-256 checksum</p><code>{pack.sha256}</code></div><CopyButton label="Copy SHA-256" text={pack.sha256}/></div>
        <details className="skin-manifest"><summary>Manifest JSON <ChevronDown size={16}/></summary><pre tabIndex={0} aria-label="Manifest contents">{pack.text.trim()}</pre></details>
        <div className="skin-inspect-foot"><a className="skin-inline" href="/schemas/skin-manifest.schema.json">Schema contract <ArrowUpRight size={14}/></a>
          {url&&<CopyButton label="Copy share link" text={url}/>}</div>
      </div>
    </section>
  </div>;
}
