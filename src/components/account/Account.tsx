import {useEffect,useRef,useState} from 'react';
import {ArrowRight,ArrowUpRight,Download,FileJson,FolderOpen,Heart,Layers2,LogOut,Monitor,Plus,Trash2} from 'lucide-react';
import {authAdapter,type PreviewDraft} from '../../lib/auth/adapter';
import {skinRepository,type Skin} from '../../lib/skins/repository';
import {TARGET_LABELS} from '../../lib/skins/manifestSchema';
import {SkinPlate} from '../skins/SkinPlate';
import Dialog from '../auth/Dialog';
import {useProfile} from '../auth/useProfile';
import '../auth/studio.css';
const number=(n:number)=>String(n).padStart(2,'0');
export default function Account(){
  const {profile,ready}=useProfile();
  const [saved,setSaved]=useState<Skin[]>([]),[drafts,setDrafts]=useState<PreviewDraft[]>([]),[loaded,setLoaded]=useState(false),[err,setErr]=useState(''),[notice,setNotice]=useState(''),[confirm,setConfirm]=useState<PreviewDraft|null>(null);
  const [loggingOut,setLoggingOut]=useState(false),[deleting,setDeleting]=useState(false);
  const opener=useRef<HTMLButtonElement|null>(null),queueHead=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{
    if(!ready)return;if(!profile){location.replace('/login/');return;}
    let alive=true,rev=0;const id=profile.id;
    const load=async()=>{const seq=++rev;if(authAdapter.getProfile()?.id!==id)return;
      const [f,q]=await Promise.allSettled([skinRepository.favorites(id).then(async ids=>(await Promise.all(ids.map(s=>skinRepository.get(s)))).filter((s):s is Skin=>!!s)),authAdapter.listDrafts()]);
      if(!alive||seq!==rev||authAdapter.getProfile()?.id!==id)return;
      setSaved(f.status==='fulfilled'?f.value:[]);setDrafts(q.status==='fulfilled'?q.value:[]);
      setErr(f.status==='rejected'||q.status==='rejected'?'Part of your local collection could not be read. Stored entries have not been changed.':'');setLoaded(true);
    };
    void load();const onChange=()=>{void load();},unsubscribeAuth=authAdapter.subscribe(onChange),unsubscribeSkins=skinRepository.subscribe(onChange);
    return()=>{alive=false;unsubscribeAuth();unsubscribeSkins();};
  },[ready,profile?.id]);
  const exportOne=(d:PreviewDraft)=>{
    const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(d.manifest,null,2)+'\n'],{type:'application/json'}));
    a.href=url;a.download=d.manifest.slug+'.json';document.body.append(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),2500);
    setNotice('Exported '+d.manifest.title+' as JSON.');
  };
  const signOut=async()=>{if(loggingOut)return;setLoggingOut(true);try{await authAdapter.signOut();}catch{setErr('Could not clear the local profile. Try again.');setLoggingOut(false);}};
  const remove=async()=>{if(!confirm||deleting)return;setDeleting(true);try{await authAdapter.deleteDraft(confirm.id);setNotice('Deleted '+confirm.manifest.title+'.');setConfirm(null);requestAnimationFrame(()=>queueHead.current?.focus({preventScroll:true}));}catch{setErr('Could not delete this local draft. It has not been changed.');setConfirm(null);}finally{setDeleting(false);}};
  if(!ready||!profile)return <div className="studio wrap account-loading" role="status"><p className="studio-label">COLLECTION INDEX</p><p>Opening your local collection…</p></div>;
  return <div className="studio wrap studio-account">
    <header className="studio-heading"><div><p className="studio-label">COLLECTOR TOOLS <i>/</i> ACCOUNT</p><h1>Your collection.</h1></div>
      <button className="studio-button studio-secondary" type="button" onClick={()=>void signOut()} disabled={loggingOut}><LogOut size={16}/>Sign out</button></header>
    <div className="profile-strip">
      <div className="profile-monogram" aria-hidden="true">{profile.name.slice(0,1).toUpperCase()}</div><div className="profile-names"><p className="studio-label">LOCAL PROFILE</p><h2>{profile.name}</h2><p>{profile.email||((profile.provider==='google'?'Google':'GitHub')+' preview · no OAuth connection')}</p></div>
      <dl className="profile-stats"><div><dt>Saved skins</dt><dd>{loaded?number(saved.length):'··'}</dd></div><div><dt>Local drafts</dt><dd>{loaded?number(drafts.length):'··'}</dd></div></dl>
    </div>
    <p className="studio-local"><Monitor size={15}/>Preview mode — OAuth &amp; database not linked yet. This collection stays in this browser.</p>
    {err&&<p className="studio-alert" role="alert">{err}</p>}
    <div className="collection-head"><div><p className="studio-label">SHELF <i>/</i> 01</p><h2>Saved skins</h2></div><a className="studio-inline" href="/skins/">Browse skins <ArrowUpRight size={15}/></a></div>
    {!loaded?<p className="collection-empty">Reading your shelf…</p>:saved.length===0?<div className="collection-empty"><span className="shelf-glyph"><Heart size={21}/></span><div><strong>A shelf for your favorites.</strong><p>Save a heart in the gallery to keep a skin here.</p></div><a href="/skins/" aria-label="Find a skin"><ArrowRight/></a></div>:<ul className="collection-list">{saved.map(s=><li key={s.slug}><a className="saved-link" href={'/skins/'+s.slug+'/'}><span className="saved-art"><SkinPlate kind={s.art}/></span><span><strong>{s.title}</strong><small>{TARGET_LABELS[s.manifest.target]} · v{s.manifest.version}</small></span></a>
      <button type="button" className="studio-icon" aria-label={'Remove favorite: '+s.title} onClick={async()=>{try{await skinRepository.toggleFavorite(profile.id,s.slug);}catch{setErr('Could not update favorites in this browser.');}}}><Heart size={18} fill="currentColor"/></button></li>)}</ul>}
    <div className="collection-head"><div><p className="studio-label">WORKBENCH <i>/</i> 02</p><h2 tabIndex={-1} ref={queueHead}>Local preview queue</h2></div><a className="studio-inline" href="/skins/upload/"><Plus size={15}/>New draft</a></div>
    {!loaded?<p className="collection-empty">Reading your queue…</p>:drafts.length===0?<div className="collection-empty"><span className="shelf-glyph"><FolderOpen size={21}/></span><div><strong>No drafts yet.</strong><p>Build a manifest in the submission studio. Nothing is published.</p></div><a href="/skins/upload/" aria-label="Open the submission studio"><ArrowRight/></a></div>:<ul className="collection-list">{drafts.map(d=><li key={d.id}><span className="draft-icon"><FileJson/></span><span className="draft-name"><strong>{d.manifest.title}</strong><small>{TARGET_LABELS[d.manifest.target]} · v{d.manifest.version}</small></span>
      <div className="draft-actions"><button type="button" className="studio-icon" title="Export manifest JSON" aria-label={'Export manifest: '+d.manifest.title} onClick={()=>exportOne(d)}><Download size={17}/></button>
      <button type="button" className="studio-icon" title="Delete draft" aria-label={'Delete draft: '+d.manifest.title} onClick={e=>{opener.current=e.currentTarget;setConfirm(d);}}><Trash2 size={17}/></button></div></li>)}</ul>}
    <p role="status" className="field-note">{notice}</p>
    <Dialog open={confirm!==null} labelId="delete-title" onDismiss={()=>{if(!deleting)setConfirm(null);}} returnFocus={opener.current}><p className="studio-label"><Layers2 size={15}/> LOCAL PREVIEW QUEUE</p>
      <h2 id="delete-title">Delete this draft?</h2><p>“{confirm?.manifest.title}” will be removed from this browser. Any exported JSON file is unaffected.</p>
      <button type="button" className="studio-button studio-primary" onClick={()=>void remove()} disabled={deleting}>Delete draft</button>
      <button type="button" className="studio-button studio-secondary" onClick={()=>setConfirm(null)} disabled={deleting}>Keep draft</button></Dialog>
  </div>;
}
