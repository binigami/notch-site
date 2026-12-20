import { useCallback, useEffect, useRef, useState } from 'react';
import { Heart } from 'lucide-react';
import { authAdapter } from '../../lib/auth/adapter';
import { skinRepository } from '../../lib/skins/repository';
export function FavoriteButton({slug,title,label=false}:{slug:string;title:string;label?:boolean}) {
  const [saved,setSaved]=useState(false),[err,setErr]=useState(''),[busy,setBusy]=useState(false);
  const guard=useRef(false);
  const read=useCallback(async()=>{
    const who=authAdapter.getProfile();if(!who){setSaved(false);return;}
    const all=await skinRepository.favorites(who.id);if(authAdapter.getProfile()?.id===who.id)setSaved(all.includes(slug));
  },[slug]);
  useEffect(()=>{void read();const a=authAdapter.subscribe(read),b=skinRepository.subscribe(read);return()=>{a();b();};},[read]);
  async function toggle(){
    const who=authAdapter.getProfile();
    if(!who){window.location.assign('/login/?next='+encodeURIComponent(location.pathname));return;}
    if(guard.current)return;guard.current=true;setBusy(true);setErr('');
    try{const next=await skinRepository.toggleFavorite(who.id,slug); if(authAdapter.getProfile()?.id===who.id)setSaved(next);}
    catch{setErr('Could not save. Check browser storage.');}finally{guard.current=false;setBusy(false);}
  }
  return <span className={'skin-fav-wrap'+(label?' skin-fav-wide':'')}><button className={'skin-fav'+(label?' labeled':'')} type="button" disabled={busy} aria-pressed={saved}
    aria-label={saved?'Remove '+title+' from saved skins':'Save '+title} title={saved?'Remove from saved skins':'Save to your preview profile'} onClick={toggle}>
    <Heart size={17} fill={saved?'currentColor':'none'} strokeWidth={1.65}/>{label&&(saved?'Saved':'Save skin')}</button>
    {err&&<span role="status" className="skin-fav-error">{err}</span>}</span>;
}
