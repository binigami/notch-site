import {useEffect,useState} from 'react';
import {authAdapter,type PreviewProfile} from '../../lib/auth/adapter';
export function useProfile(){
  const [profile,setProfile]=useState<PreviewProfile|null>(null);
  const [ready,setReady]=useState(false);
  useEffect(()=>{
    let mounted=true;
    const read=()=>{if(mounted)setProfile(authAdapter.getProfile());};
    const stop=authAdapter.subscribe(read);
    void authAdapter.ready().then(()=>{if(mounted){read();setReady(true);}},()=>{if(mounted){setProfile(null);setReady(true);}});
    return ()=>{mounted=false;stop();};
  },[]);
  return {profile,ready};
}
