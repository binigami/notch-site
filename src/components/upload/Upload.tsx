import {useEffect,useRef,useState,type CSSProperties,type SubmitEvent} from 'react';
import {ArrowRight,ArrowUpRight,Check,CheckCheck,FileJson,FolderOpen,ImagePlus,Layers2,LoaderCircle,Monitor,Upload as UploadIcon,X} from 'lucide-react';
import {authAdapter} from '../../lib/auth/adapter';
import {manifestSchema,TARGETS,TARGET_LABELS,type SkinManifest,type SkinTarget} from '../../lib/skins/manifestSchema';
import {readPack,safeLabel,validateImage} from '../../lib/studio/readPack';
import {useProfile} from '../auth/useProfile';
import '../auth/studio.css';
type Fields={title:string;target:SkinTarget;description:string;version:string;tags:string;accent:string;slug:string};
const initial:Fields={title:'',target:'notch',description:'',version:'1.0.0',tags:'',accent:'#9BA7B4',slug:''};
function mapFields(m:SkinManifest):Fields{return {...m,tags:m.tags.join(', ')};}
function slugFrom(s:string){return s.trim().toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,64).replace(/-$/,'');}
function parseFields(v:Fields){return manifestSchema.safeParse({schemaVersion:1,title:v.title.trim(),target:v.target,description:v.description.trim(),version:v.version.trim(),tags:v.tags.split(',').map(t=>t.trim().toLowerCase()).filter(Boolean),accent:v.accent,slug:v.slug||slugFrom(v.title),compatibility:{platform:'windows-11',shellApi:1}});}
const COLOR_SWATCHES=['#9BA7B4','#CFB99F','#ADC9AD','#7C96BB','#C69FAD','#D4D1BE'];
export default function Upload(){
  const [v,setV]=useState<Fields>(initial),[filename,setFilename]=useState(''),[fileState,setFileState]=useState<'none'|'checking'|'ok'|'bad'>('none');
  const [fileError,setFileError]=useState(''),[image,setImage]=useState<File|null>(null),[imageUrl,setImageUrl]=useState(''),[imageMsg,setImageMsg]=useState(''),[imageBusy,setImageBusy]=useState(false);
  const [drag,setDrag]=useState(false),[attempt,setAttempt]=useState(false),[saving,setSaving]=useState(false),[saved,setSaved]=useState(false),[saveError,setSaveError]=useState('');
  const packRevision=useRef(0),imgRevision=useRef(0),fieldsRevision=useRef(0);
  const titleRef=useRef<HTMLInputElement>(null);
  const {profile,ready}=useProfile();
  const validation=parseFields(v);
  const fieldErrors:Record<string,string>={};
  if(!validation.success){for(const issue of validation.error.issues){const k=String(issue.path[0]);if(!fieldErrors[k]){
    fieldErrors[k]=({title:'Use 1–64 letters, numbers, spaces, hyphens or apostrophes.',description:'Use 1–280 characters of plain text. Links, code and markup are not accepted.',version:'Use a semantic version, for example 1.0.0.',tags:'Use up to six plain-text tags, 24 characters each.',accent:'Choose a six-digit hex color.',slug:'Use a title containing a letter or number.'} as Record<string,string>)[k]??'Check this field.';
  }}}
  const set=<K extends keyof Fields>(key:K,value:Fields[K])=>{fieldsRevision.current++;setV(prev=>({...prev,[key]:value,...(key==='title'?{slug:''}:{})}));setSaved(false);setSaveError('');};
  useEffect(()=>{if(ready&&profile){const restored=authAdapter.resumeEditor();if(restored)setV(mapFields(restored));}},[ready,profile?.id]);
  useEffect(()=>{if(!image){setImageUrl('');return;}const u=URL.createObjectURL(image);setImageUrl(u);return ()=>URL.revokeObjectURL(u);},[image]);
  const importPack=async(file:File)=>{
    const rev=++packRevision.current, ir=++imgRevision.current;fieldsRevision.current++;setFileState('checking');setFilename(safeLabel(file.name));setFileError('');setSaveError('');setSaved(false);setAttempt(false);setImageBusy(false);
    try{
      if(file.name.toLowerCase().endsWith('.startskin')) throw new Error('Open this desktop pack in Start Up Settings → Skins.');
      const pack=await readPack(file);if(rev!==packRevision.current)return;setV(mapFields(pack.manifest));setFileState('ok');if(ir===imgRevision.current){setImage(pack.image??null);setImageMsg('');}}
    catch(e){if(rev!==packRevision.current)return;setFileState('bad');setFileError(e instanceof Error?e.message:'This file could not be read.');}
  };
  const importImage=async(file:File)=>{
    const rev=++imgRevision.current;setImageBusy(true);setImageMsg('');setSaved(false);
    try{const checked=await validateImage(file);if(rev===imgRevision.current)setImage(checked);}
    catch(e){if(rev===imgRevision.current){setImage(null);setImageMsg(e instanceof Error?e.message:'This image could not be opened.');}}
    finally{if(rev===imgRevision.current)setImageBusy(false);}
  };
  const submit=async(e:SubmitEvent<HTMLFormElement>)=>{
    e.preventDefault();if(saving||saved||!ready||imageBusy||fileState==='bad'||fileState==='checking')return;setAttempt(true);setSaveError('');
    if(!validation.success){requestAnimationFrame(()=>{const first=document.querySelector<HTMLElement>('.studio-form [aria-invalid="true"]');(first??titleRef.current)?.focus();});return;}
    if(!authAdapter.getProfile()){
      try{authAdapter.stashEditor(validation.data);location.assign('/login/?next=/skins/upload/');}catch{setSaveError('Allow browser storage to continue with a local profile.');}
      return;
    }
    const rev=fieldsRevision.current;setSaving(true);try{await authAdapter.saveDraft(validation.data);if(fieldsRevision.current===rev)setSaved(true);}
    catch(e){setSaveError(e instanceof Error?e.message:'Could not save this draft.');}finally{setSaving(false);}
  };
  const err=(key:string)=>attempt&&fieldErrors[key]?<span className="field-message" id={'err-'+key}>{fieldErrors[key]}</span>:null;
  const aria=(key:string)=>({'aria-invalid':attempt&&!!fieldErrors[key],'aria-describedby':attempt&&fieldErrors[key]?'err-'+key:undefined});
  return <div className="studio studio-upload wrap">
    <nav className="studio-crumb" aria-label="Breadcrumb"><a href="/skins/">Skins</a><span>/</span><span>Submission studio</span></nav>
    <header className="studio-heading"><div><p className="studio-label">CREATOR TOOLS <i>/</i> 01</p><h1>Draft a Browser Material Study (JSON)</h1></div><p>This local browser preview uses JSON. Import downloaded .startskin packs in Start Up Settings → Skins.</p></header>
    <a className="studio-mobile-jump studio-inline" href="#gallery-proof">View live proof <ArrowRight size={14}/></a>
    <div className="upload-layout">
      <form id="manifest-workspace" className="studio-form upload-form" onSubmit={submit} noValidate>
        <div className="studio-rule"><span>01</span><h2>Study manifest</h2><span>OPTIONAL</span></div>
        <div className={'drop-zone '+(drag?'is-over ':'')+(fileState==='checking'?'is-busy':'')}
          onDragOver={e=>{e.preventDefault();setDrag(true);}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);const files=e.dataTransfer.files;if(files.length!==1){++packRevision.current;setFileState('bad');setFileError('Drop one manifest or pack at a time.');return;}if(files[0])void importPack(files[0]);}}>
          <span className="source-icon">{fileState==='checking'?<LoaderCircle className="studio-spin"/>:fileState==='ok'?<Check/>:<UploadIcon/>}</span>
          <div><strong>{filename||'Drop your manifest or ZIP'}</strong><small>{fileState==='checking'?'Validating locally…':fileState==='ok'?'Manifest validated':'Or start with the fields below.'}</small></div>
          <div className="studio-file-wrap"><span>Browse</span><input type="file" accept=".json,.zip" aria-label="Choose manifest or ZIP" data-testid="manifest-file" onChange={e=>{const f=e.currentTarget.files?.[0];if(f)void importPack(f);e.currentTarget.value='';}}/></div>
        </div>
        {fileState==='bad'&&<div className="studio-alert" role="alert">{fileError} <button type="button" className="studio-inline" onClick={()=>{++packRevision.current;setFileState('none');setFileError('');setFilename('');}}>Discard rejected file</button></div>}
        <p className="field-note">Data-only JSON (64 KiB max), or a ZIP with root manifest.json and an optional preview image. <a href="/schemas/skin-manifest.schema.json" download>Get the schema <ArrowUpRight size={12}/></a></p>
        <div className="studio-rule"><span>02</span><h2>Manifest details</h2><FileJson size={17}/></div>
        <div><label htmlFor="skin-title">Title</label><input id="skin-title" ref={titleRef} maxLength={64} value={v.title} placeholder="e.g. Silverline" onChange={e=>set('title',e.target.value)} {...aria('title')}/>{err('title')}</div>
        <div className="studio-pair"><div><label htmlFor="skin-target">Target</label><select id="skin-target" value={v.target} onChange={e=>set('target',e.target.value as SkinTarget)}>{TARGETS.map(t=><option key={t} value={t}>{TARGET_LABELS[t]}</option>)}</select></div>
        <div><label htmlFor="skin-version">Version</label><input id="skin-version" maxLength={48} value={v.version} onChange={e=>set('version',e.target.value)} {...aria('version')}/>{err('version')}</div></div>
        <div><label htmlFor="skin-description">Description</label><textarea id="skin-description" maxLength={280} rows={3} value={v.description} placeholder="Describe the surface, mood or material." onChange={e=>set('description',e.target.value)} {...aria('description')}/>{err('description')}</div>
        <div><label htmlFor="skin-tags">Tags <small>COMMA-SEPARATED</small></label><input id="skin-tags" maxLength={160} value={v.tags} placeholder="metal, minimal" onChange={e=>set('tags',e.target.value)} {...aria('tags')}/>{err('tags')}</div>
        <div className="swatch-field"><label htmlFor="skin-accent">Accent swatch</label><div className="swatch-row">{COLOR_SWATCHES.map(c=><button type="button" key={c} aria-label={'Set accent '+c} aria-pressed={c.toLowerCase()===v.accent.toLowerCase()} style={{'--swatch':c} as CSSProperties} onClick={()=>set('accent',c)}/>)}
          <label className="custom-color" htmlFor="skin-accent"><input id="skin-accent" type="color" value={v.accent} onChange={e=>set('accent',e.target.value)}/><span>{v.accent.toUpperCase()}</span></label></div></div>
        <div className="image-row"><ImagePlus size={19}/><div><strong>Preview image</strong><small>{image?safeLabel(image.name):'PNG, JPG or WebP · 2 MiB max'}</small></div>
          {image&&<button type="button" className="studio-icon" aria-label="Remove preview image" onClick={()=>{++imgRevision.current;setImageBusy(false);setImage(null);setImageMsg('');}}><X size={16}/></button>}
          <div className="studio-file-wrap"><span>{imageBusy?'Checking…':image?'Replace':'Choose'}</span><input type="file" accept=".png,.jpg,.jpeg,.webp" aria-label="Choose optional preview image" onChange={e=>{const f=e.currentTarget.files?.[0];if(f)void importImage(f);e.currentTarget.value='';}}/></div>
        </div>
        {imageMsg&&<p role="alert" className="studio-alert">{imageMsg}</p>}
        <p className="field-note">The image is a temporary studio preview. Only manifest data is saved or exported.</p>
        {saveError&&<p className="studio-alert" role="alert">{saveError}</p>}
        <div className="submit-line"><button type="submit" className="studio-button studio-primary" disabled={!ready||saving||saved||imageBusy||fileState==='bad'||fileState==='checking'}>{saving?<><LoaderCircle className="studio-spin"/>Saving locally</>:saved?<><CheckCheck/>Saved to local queue</>:<>{profile?'Save to local queue':'Sign in to save draft'}<ArrowRight className="end-arrow"/></>}</button>
          {saved&&<a className="studio-inline" href="/account/">View queue <ArrowUpRight size={14}/></a>}</div>
        <p className="visually-hidden" role="status">{saved?'Saved to local queue. Open your account to export or delete this draft.':fileState==='ok'?'Manifest validated.':''}</p>
      </form>
      <aside id="gallery-proof" className="studio-preview">
        <div className="preview-head"><span className="studio-label">GALLERY PROOF</span><span className="studio-led"/>Live preview</div>
        <div className="proof-card"><div className={'proof-art art-'+v.target+(fileState==='checking'?' is-busy':'')} style={{'--specimen':v.accent} as CSSProperties}>
          {imageUrl?<img src={imageUrl} alt="Selected skin preview"/>:<><div className="proof-rings" aria-hidden="true"/><div className="proof-device" aria-hidden="true"><i/><i/><b/></div></>}
          <span className="proof-corner">FIG. 01</span><span className="proof-register">+</span></div>
          <div className="proof-caption"><span className="studio-label">{TARGET_LABELS[v.target]} <i>/</i> SAMPLE MANIFEST</span><h2>{v.title.trim()||'Untitled study'}</h2><p>{v.description.trim()||'Your description will appear here as you edit.'}</p><div><span><Layers2 size={14}/>Shell API 1</span><span>v{v.version||'—'}</span></div></div>
        </div>
        <div className="studio-preview-note"><Monitor size={17}/><div><strong>Local browser preview</strong><p>No files leave this device. Drafts are kept in this browser, not a public marketplace.</p></div></div>
        <a className="studio-mobile-jump studio-inline" href="#manifest-workspace">Back to editor <ArrowUpRight size={14}/></a><a className="studio-inline" href="/skins/"><FolderOpen size={15}/>Browse the sample gallery <ArrowRight size={14}/></a>
      </aside>
    </div>
  </div>;
}
