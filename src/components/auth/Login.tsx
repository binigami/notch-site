import {useEffect,useRef,useState,type SubmitEvent} from 'react';
import {ArrowRight,Check,Eye,EyeOff,GitFork,Globe2,KeyRound,LoaderCircle,Monitor} from 'lucide-react';
import {afterPreviewSignIn,authAdapter,previewCredentialsSchema} from '../../lib/auth/adapter';
import Dialog from './Dialog';
import {useProfile} from './useProfile';
import './studio.css';
type Errors={email?:string;password?:string};
export default function Login(){
  const [mode,setMode]=useState<'in'|'new'>('in');
  const [email,setEmail]=useState(''),[password,setPassword]=useState('');
  const [touched,setTouched]=useState({email:false,password:false});
  const [revealed,setRevealed]=useState(false),[loading,setLoading]=useState(false),[notice,setNotice]=useState('');
  const [provider,setProvider]=useState<'google'|'github'|null>(null);
  const {profile,ready}=useProfile();
  const opener=useRef<HTMLButtonElement|null>(null);
  const result=previewCredentialsSchema.safeParse({email,password});
  const issues:Errors={};
  if(!result.success) for(const i of result.error.issues){const k=i.path[0];if((k==='email'||k==='password')&&!issues[k])issues[k]=i.message;}
  const socialLabel=provider==='google'?'Google':'GitHub',local=authAdapter.mode==='local-preview';
  const openProvider=async(p:'google'|'github',trigger:HTMLButtonElement)=>{
    opener.current=trigger;setNotice('');
    try{
      const next=await authAdapter.beginProvider(p,afterPreviewSignIn(location.search));
      if(next==='preview-consent')setProvider(p);
    }catch{setNotice('This sign-in option could not be opened. Please try again.');}
  };
  const strength=password.length>=14 && /\d/.test(password) && /[^a-zA-Z0-9]/.test(password)?3:password.length>=10?2:password.length>=8?1:0;
  const [enterStarted,setEnterStarted]=useState(false);
  useEffect(()=>{if(ready&&profile&&!enterStarted)location.replace(afterPreviewSignIn(location.search));},[ready,profile,enterStarted]);
  const enter=async(kind:'email'|'github'|'google')=>{
    if(loading)return;
    setLoading(true);setEnterStarted(true);setNotice('');
    try{
      if(kind==='email'){
        const action=mode==='in'?'sign-in':'create';
        if(local)await authAdapter.authenticateEmail({kind:'local-preview',email,action});
        else await authAdapter.authenticateEmail({kind:'connected',email,password,action});
      }else await authAdapter.signInPreview({provider:kind});
      // Never retain the demo password or include it in the adapter, storage, URL or a request.
      setPassword('');location.assign(afterPreviewSignIn(location.search));
    }catch(e){setEnterStarted(false);setNotice(e instanceof Error?e.message:'Local browser storage is unavailable.');setLoading(false);setProvider(null);}
  };
  const submit=(e:SubmitEvent<HTMLFormElement>)=>{
    e.preventDefault();setTouched({email:true,password:true});
    if(!result.success){(e.currentTarget.querySelector(issues.email?'#preview-email':'#preview-password') as HTMLInputElement|null)?.focus();return;}
    void enter('email');
  };
  return <div className="studio login-route">
    <section className="login-frame">
      <div className="key-plate" aria-hidden="true"><div className="key-plate-lines"/><KeyRound size={27} strokeWidth={1.4}/><span>01</span></div>
      <p className="studio-label">COLLECTOR ACCESS</p>
      <h1>{mode==='in'?'Welcome back.':'Make it yours.'}</h1>
      <p className="studio-lede">One {local?'local profile':'account'} for the skins you keep<br className="studio-wide"/> and the ones you make.</p>
      <div className="login-card">
        <div className="studio-switch" aria-label="Account mode" role="group" data-index={mode==='in'?0:1}>
          <button type="button" aria-pressed={mode==='in'} onClick={()=>{setMode('in');setTouched({email:false,password:false});setNotice('');}}>Sign in</button>
          <button type="button" aria-pressed={mode==='new'} onClick={()=>{setMode('new');setTouched({email:false,password:false});setNotice('');}}>Create account</button>
        </div>
        <div className="provider-buttons">{(['google','github'] as const).map(p=><button type="button" className="studio-button" key={p} disabled={loading} onClick={e=>void openProvider(p,e.currentTarget)}>
          {p==='google'?<Globe2/>:<GitFork/>}Continue with {p==='google'?'Google':'GitHub'}<ArrowRight className="end-arrow"/></button>)}</div>
        <div className="studio-divider"><span/>OR USE EMAIL<span/></div>
        <form onSubmit={submit} noValidate className="studio-form">
          <div><label htmlFor="preview-email">Email address</label><div className="input-wrap">
            <input id="preview-email" autoComplete="off" inputMode="email" type="email" maxLength={254} value={email} placeholder="you@example.com"
              onChange={e=>setEmail(e.target.value)} onBlur={()=>setTouched(t=>({...t,email:true}))} aria-invalid={touched.email&&!!issues.email} aria-describedby={touched.email&&issues.email?'email-help':undefined}/>
            {email&&!issues.email&&<span className="field-check" aria-hidden="true"><Check size={15}/></span>}
          </div>{touched.email&&issues.email&&<span className="field-message" id="email-help">{issues.email}</span>}</div>
          <div><label htmlFor="preview-password">{local?'Demo password':'Password'}</label><div className="input-wrap">
            <input id="preview-password" autoComplete="new-password" type={revealed?'text':'password'} maxLength={128} value={password} placeholder="At least 8 characters"
              onChange={e=>setPassword(e.target.value)} onBlur={()=>setTouched(t=>({...t,password:true}))} aria-invalid={touched.password&&!!issues.password} aria-describedby={'pass-note'+(touched.password&&issues.password?' password-help':'')}/>
            <button type="button" aria-label={revealed?'Hide password':'Show password'} aria-pressed={revealed} className="field-action" onClick={()=>setRevealed(v=>!v)}>{revealed?<EyeOff size={17}/>:<Eye size={17}/>}</button>
          </div>{touched.password&&issues.password&&<span className="field-message" id="password-help">{issues.password}</span>}
            {mode==='new'&&<div className="strength-meter" aria-label={'Demo password strength: '+(['Too short','Basic','Moderate','Strong'][strength])}><i data-lit={strength>=1}/><i data-lit={strength>=2}/><i data-lit={strength>=3}/><small>{['Too short','Basic','Moderate','Strong'][strength]}</small></div>}
            <p className="field-note" id="pass-note">{local?'Use a made-up password. It is never sent, verified or stored.':'Use the password for your account.'}</p>
          </div>
          {notice&&<p className="studio-alert" role="alert">{notice}</p>}
          <button className="studio-button studio-primary" type="submit" disabled={loading||!ready}>{loading?<><LoaderCircle className="studio-spin"/>Opening preview</>:<>{local?(mode==='in'?'Sign in to preview':'Create preview profile'):(mode==='in'?'Sign in':'Create account')}<ArrowRight className="end-arrow"/></>}</button>
        </form>
      </div>
      {local&&<p className="studio-local"><Monitor size={15}/> Preview mode — OAuth &amp; database not linked yet</p>}
    </section>
    <Dialog open={provider!==null} onDismiss={()=>{if(!loading)setProvider(null);}} labelId="provider-title" returnFocus={opener.current}>
      <p className="studio-label">LOCAL PREVIEW</p>
      <h2 id="provider-title">{socialLabel} isn’t connected yet.</h2><p>Real OAuth will open here once the backend is connected. For now, try your collection and upload queue with a profile stored only in this browser. No {socialLabel} account is accessed.</p>
      <button className="studio-button studio-primary" disabled={loading} type="button" onClick={()=>{if(provider)void enter(provider);}}>Continue in local preview mode <ArrowRight size={16}/></button>
      <button className="studio-button studio-secondary" type="button" disabled={loading} onClick={()=>setProvider(null)}>Not now</button>
    </Dialog>
  </div>;
}
