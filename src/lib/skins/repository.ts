import catalog from './catalog.json';
import { manifestSchema, type SkinManifest } from './manifestSchema';

export type ArtKind = 'carbon'|'vector'|'relay'|'ceramic'|'tidal'|'field';
export type Skin = {
  slug: string; title: string; manifest: SkinManifest; art: ArtKind;
  number: string; series: string; finish: string; note: string;
};
export interface SkinRepository {
  list(): Promise<Skin[]>; get(slug:string): Promise<Skin|undefined>;
  favorites(profileId:string): Promise<string[]>;
  toggleFavorite(profileId:string,slug:string): Promise<boolean>;
  subscribe(listener:()=>void):()=>void;
}
const kinds = new Set<ArtKind>(['carbon','vector','relay','ceramic','tidal','field']);
const samples: Skin[] = catalog.map(({manifest: input,art,...rest})=>{
  const manifest = manifestSchema.parse(input);
  if (!kinds.has(art as ArtKind) || rest.title!==manifest.title || rest.slug!==manifest.slug) throw new Error('Invalid catalog record.');
  return {...rest,manifest,art:art as ArtKind};
});
const validSlugs = new Set(samples.map(s=>s.slug));
const prefix = 'startup.web.favorites.v1:';
const change = 'startup:web-favorites';
function key(profileId:string) {
  if (!profileId || profileId.length>240) throw new Error('Preview profile unavailable.');
  return prefix+encodeURIComponent(profileId);
}
function read(profileId:string) {
  if(typeof window==='undefined') return [];
  try {
    const raw=localStorage.getItem(key(profileId));
    if(!raw || raw.length>8192) return [];
    const parsed:unknown=JSON.parse(raw);
    return Array.isArray(parsed) ? [...new Set(parsed.filter((x):x is string=>typeof x==='string' && validSlugs.has(x)))] : [];
  } catch { return []; }
}
export const skinRepository: SkinRepository = {
  async list(){return [...samples];},
  async get(slug){return samples.find(s=>s.slug===slug);},
  async favorites(profileId){return read(profileId);},
  async toggleFavorite(profileId,slug) {
    if(!validSlugs.has(slug)) throw new Error('Unknown sample.');
    const saved=new Set(read(profileId)), next=!saved.has(slug);
    if(next) saved.add(slug); else saved.delete(slug);
    localStorage.setItem(key(profileId),JSON.stringify([...saved]));
    window.dispatchEvent(new Event(change));
    return next;
  },
  subscribe(callback) {
    if(typeof window==='undefined') return ()=>{};
    const onStorage=(e:StorageEvent)=>{if(!e.key || e.key.startsWith(prefix)) callback();};
    window.addEventListener('storage',onStorage); window.addEventListener(change,callback);
    return ()=>{window.removeEventListener('storage',onStorage);window.removeEventListener(change,callback);};
  },
};
export const skinLibrary=skinRepository;
