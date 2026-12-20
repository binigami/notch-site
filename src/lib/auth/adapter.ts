import { z } from 'zod';
import { manifestSchema, type SkinManifest } from '../skins/manifestSchema';

const SESSION = 'startup.preview.profile.v1';
const DRAFT_PREFIX = 'startup.preview.queue.v1:';
const SIGNAL = 'startup:preview-account';
const providerSchema = z.enum(['email', 'google', 'github']);
const emailAddress = z.string().trim().toLowerCase().max(254).pipe(z.email({error:'Enter an email address, for example name@example.com.'}));
const profileSchema = z.object({
  id: z.string().regex(/^(?:mail-[a-f0-9]{64}|local-(?:google|github))$/),
  provider: providerSchema,
  name: z.string().min(1).max(48).regex(/^[\p{L}\p{N} ._-]+$/u),
  email: z.string().max(254)
}).strict();
export type PreviewProfile = z.infer<typeof profileSchema>;
const previewIntent = z.discriminatedUnion('provider', [
  z.object({provider:z.literal('email'), email:emailAddress}).strict(),
  z.object({provider:z.literal('google')}).strict(),
  z.object({provider:z.literal('github')}).strict()
]);
const credentials = z.object({
  email: emailAddress,
  password: z.string().min(8, 'Use at least 8 characters in your demo password.').max(128, 'Use 128 characters or fewer.')
}).strict();
export const previewCredentialsSchema = credentials;
const draftSchema = z.object({ id:z.uuid(), savedAt:z.iso.datetime(), manifest:manifestSchema }).strict();
export type PreviewDraft = z.infer<typeof draftSchema>;
const draftList = z.array(draftSchema).max(40);
export type EmailAction='sign-in'|'create';
export type EmailAuthInput =
  | {kind:'local-preview'; action:EmailAction; email:string}
  | {kind:'connected'; action:EmailAction; email:string; password:string};
export interface AuthAdapter {
  readonly mode:'local-preview'|'connected';
  ready(): Promise<void>;
  beginProvider(provider:'google'|'github',returnTo:string): Promise<'preview-consent'|'redirecting'>;
  authenticateEmail(input:EmailAuthInput): Promise<PreviewProfile>;
  getProfile(): PreviewProfile | null;
  signInPreview(input:z.input<typeof previewIntent>): Promise<PreviewProfile>;
  signOut(): Promise<void>;
  subscribe(listener:()=>void):()=>void;
  listDrafts(): Promise<PreviewDraft[]>;
  stashEditor(manifest:SkinManifest): void;
  resumeEditor(): SkinManifest|null;
  saveDraft(manifest:SkinManifest): Promise<PreviewDraft>;
  deleteDraft(id:string): Promise<void>;
}
function notify(){ window.dispatchEvent(new Event(SIGNAL)); }
function getProfile():PreviewProfile|null {
  if(typeof window==='undefined') return null;
  try {
    const s=localStorage.getItem(SESSION);
    if(!s || s.length>2048) return null;
    const v=profileSchema.safeParse(JSON.parse(s));
    return v.success ? v.data : null;
  }catch{ return null; }
}
function activeKey(){
  const user=getProfile();
  if (!user) throw new Error('Sign in to a local preview profile first.');
  return DRAFT_PREFIX+user.id;
}
function readDrafts(key:string):PreviewDraft[] {
  const s=localStorage.getItem(key);
  if(s===null) return [];
  if(s.length>600_000) throw new Error('This local queue could not be read. Existing drafts have not been changed.');
  try {return draftList.parse(JSON.parse(s));}
  catch {throw new Error('This local queue could not be read. Existing drafts have not been changed.');}
}
function write(key:string,value:unknown){
  try{localStorage.setItem(key,JSON.stringify(value));}
  catch{throw new Error('Browser storage is unavailable or full. Nothing was saved.');}
}
export const authAdapter:AuthAdapter={
  mode:'local-preview',
  async ready(){ /* Local storage is immediately available; a server adapter can await its session here. */ },
  async beginProvider(provider,returnTo){
    z.enum(['google','github']).parse(provider);
    if(returnTo!=='/account/' && afterPreviewSignIn(new URLSearchParams({next:returnTo}).toString())!==returnTo)throw new Error('Invalid continuation.');
    return 'preview-consent'; // A connected adapter starts the server's OAuth flow and returns 'redirecting'.
  },
  async authenticateEmail(input){
    const v=z.object({kind:z.literal('local-preview'),action:z.enum(['sign-in','create']),email:emailAddress}).strict().parse(input);
    return authAdapter.signInPreview({provider:'email',email:v.email});
  },
  getProfile,
  async signInPreview(raw){
    const data=previewIntent.parse(raw);
    let profile:PreviewProfile;
    if(data.provider==='email'){
      // Stable per-address labels only. This is not credential verification, a token, or a session secret.
      const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data.email));
      const id='mail-'+Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
      const name=data.email.split('@')[0]!.replace(/[^\p{L}\p{N} ._-]/gu,' ').trim().slice(0,48)||'Local collector';
      profile={id,email:data.email,name,provider:'email'};
    }else{
      profile={id:'local-'+data.provider,name:'Local collector',email:'',provider:data.provider};
    }
    write(SESSION,profileSchema.parse(profile)); notify(); return profile;
  },
  async signOut(){localStorage.removeItem(SESSION); notify();},
  subscribe(listener){
    if(typeof window==='undefined')return ()=>{};
    const onStorage=(e:StorageEvent)=>{if(!e.key||e.key===SESSION||e.key.startsWith(DRAFT_PREFIX)) listener();};
    window.addEventListener('storage',onStorage);window.addEventListener(SIGNAL,listener);
    return ()=>{window.removeEventListener('storage',onStorage);window.removeEventListener(SIGNAL,listener);};
  },
  stashEditor(manifest){sessionStorage.setItem('startup.preview.editor.return',JSON.stringify(manifestSchema.parse(manifest)));},
  resumeEditor(){
    try{
      const key='startup.preview.editor.return', value=sessionStorage.getItem(key);if(!value)return null;
      sessionStorage.removeItem(key);if(value.length>65536)return null;const r=manifestSchema.safeParse(JSON.parse(value));return r.success?r.data:null;
    }catch{return null;}
  },
  async listDrafts(){return readDrafts(activeKey());},
  async saveDraft(manifest){
    const clean=manifestSchema.parse(manifest), key=activeKey(), rows=readDrafts(key);
    if(rows.length>=40)throw new Error('Your queue has 40 drafts. Export or delete one before adding another.');
    const row:PreviewDraft={id:crypto.randomUUID(),savedAt:new Date().toISOString(),manifest:clean};
    write(key,[row,...rows]);notify();return row;
  },
  async deleteDraft(id){
    if(!z.uuid().safeParse(id).success)throw new Error('Invalid draft reference.');
    const key=activeKey(), rows=readDrafts(key);write(key,rows.filter(row=>row.id!==id));notify();
  }
};
/** Only a site-local collection route is a valid sign-in continuation. */
export function afterPreviewSignIn(query:string):string{
  const path=new URLSearchParams(query).get('next');
  return path && /^\/skins\/(?:[a-z0-9]+(?:-[a-z0-9]+)*\/)?$/.test(path) && path.length<=120 ? path : '/account/';
}
