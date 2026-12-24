import { z } from 'zod';
import { manifestSchema, type SkinManifest } from '../skins/manifestSchema';

const SESSION = 'startup.preview.profile.v1';
const DRAFT_PREFIX = 'startup.preview.queue.v1:';
const SIGNAL = 'startup:preview-account';
const providerSchema = z.enum(['email', 'google', 'github', 'local']);

const profileSchema = z.object({
  id: z.string().regex(/^(?:local-guest|name-[a-f0-9]{64}|mail-[a-f0-9]{64}|local-(?:google|github))$/),
  provider: providerSchema,
  name: z.string().min(1).max(48).regex(/^[\p{L}\p{N} ._-]+$/u),
  email: z.string().max(254)
}).strict();
export type PreviewProfile = z.infer<typeof profileSchema>;
const displayName = z.string().trim().min(1).max(48).regex(/^[\p{L}\p{N} ._-]+$/u);
const draftSchema = z.object({ id:z.uuid(), savedAt:z.iso.datetime(), manifest:manifestSchema }).strict();
export type PreviewDraft = z.infer<typeof draftSchema>;
const draftList = z.array(draftSchema).max(40);
export interface AuthAdapter {
  readonly mode:'local-preview';
  ready(): Promise<void>;
  getProfile(): PreviewProfile | null;
  signInPreview(name?:string): Promise<PreviewProfile>;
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
  getProfile,
  async signInPreview(raw){
    const name = raw === undefined ? 'Guest' : displayName.parse(raw);
    let id = 'local-guest';
    if(raw !== undefined){
      const hash = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(name));
      id = 'name-' + Array.from(new Uint8Array(hash), b=>b.toString(16).padStart(2,'0')).join('');
    }
    const profile:PreviewProfile = {id,name,email:'',provider:'local'};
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
