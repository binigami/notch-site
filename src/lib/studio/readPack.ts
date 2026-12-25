import {Inflate} from 'fflate';
import {manifestSchema,type SkinManifest} from '../skins/manifestSchema';

const KiB=1024, JSON_LIMIT=64*KiB,IMAGE_LIMIT=2*1024*KiB,ZIP_LIMIT=IMAGE_LIMIT+128*KiB;
const utf8=new TextDecoder('utf-8',{fatal:true});
const extension=(name:string)=>name.split('.').pop()?.toLowerCase()??'';
const byteString=(b:Uint8Array,i:number,n:number)=>String.fromCharCode(...b.subarray(i,i+n));
const assert=(ok:unknown,message:string):void=>{if(!ok)throw new Error(message);};
const CRC=Uint32Array.from({length:256},(_,x)=>{for(let j=0;j<8;j++)x=(x&1)?(0xedb88320^(x>>>1)):(x>>>1);return x>>>0;});
function crc32(data:Uint8Array){let v=0xffffffff;for(const b of data)v=CRC[(v^b)&255]!^(v>>>8);return (v^0xffffffff)>>>0;}
/** User-provided labels are text only; never use a filename as a DOM, URL, or filesystem path. */
export function safeLabel(name:string){return name.normalize('NFC').replace(/[^\p{L}\p{N} ._()-]/gu,'_').slice(0,80)||'Local file';}
function parseManifest(b:Uint8Array){
  assert(b.length>0&&b.length<=JSON_LIMIT,'The manifest must be under 64 KiB.');
  let obj:unknown;
  try{obj=JSON.parse(utf8.decode(b));}catch{throw new Error('The manifest is not valid UTF-8 JSON.');}
  const result=manifestSchema.safeParse(obj);
  if(!result.success){const e=result.error.issues[0];throw new Error('Invalid manifest: '+(e?.path.length?e.path.join('.')+' — ':'')+(e?.code==='unrecognized_keys'?'contains non-allowlisted fields.':(e?.message??'check the schema.')));}
  return result.data;
}
function imageDimensions(b:Uint8Array,mime:string):[number,number]{
  const d=new DataView(b.buffer,b.byteOffset,b.byteLength);
  if(mime==='image/png'&&b.length>=24&&d.getUint32(0)===0x89504e47&&d.getUint32(4)===0x0d0a1a0a&&byteString(b,12,4)==='IHDR')return[d.getUint32(16),d.getUint32(20)];
  if(mime==='image/webp'&&b.length>=30&&byteString(b,0,4)==='RIFF'&&byteString(b,8,4)==='WEBP'){
    if(byteString(b,12,4)==='VP8X')return[1+b[24]!+(b[25]!<<8)+(b[26]!<<16),1+b[27]!+(b[28]!<<8)+(b[29]!<<16)];
    if(byteString(b,12,4)==='VP8 '&&b[23]===0x9d&&b[24]===1&&b[25]===0x2a)return[d.getUint16(26,true)&0x3fff,d.getUint16(28,true)&0x3fff];
    if(byteString(b,12,4)==='VP8L'&&b[20]===0x2f){let n=d.getUint32(21,true);return[1+(n&0x3fff),1+((n>>>14)&0x3fff)];}
  }
  if(mime==='image/jpeg'&&b.length>=16&&d.getUint16(0)===0xffd8){
    let i=2;
    while(i+4<=b.length&&b[i]===255){while(b[i]===255)i++;const marker=b[i++]!;
      if(marker===0xda||marker===0xd9||i+2>b.length)break;
      const n=d.getUint16(i);if(n<2||i+n>b.length)break;
      if([0xc0,0xc1,0xc2].includes(marker)&&n>=8)return[d.getUint16(i+5),d.getUint16(i+3)];
      i+=n;
    }
  }
  throw new Error('This preview does not match its image format or is damaged.');
}
export async function validateImage(file:File):Promise<File>{
  const mime:Record<string,string>={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp'};
  const type=mime[extension(file.name)];
  if(!type || (file.type && file.type!==type))throw new Error('Choose a PNG, JPG or WebP with a matching file type.');
  assert(file.size>0&&file.size<=IMAGE_LIMIT,'Preview images must be 2 MiB or smaller.');
  const b=new Uint8Array(await file.arrayBuffer());const [w,h]=imageDimensions(b,type);
  assert(w>0&&h>0&&w<=4096&&h<=4096&&w*h<=8_388_608,'Preview images are limited to 4096 px per side and 8 megapixels.');
  const clean=new File([b],safeLabel(file.name),{type});
  // Decode only after enforcing dimensions. Only a non-executable raster is ever previewed, not an HTML document.
  if(typeof createImageBitmap==='function'){
    try{const bit=await createImageBitmap(clean);bit.close();}catch{throw new Error('This preview image could not be decoded.');}
  }
  return clean;
}
type Entry={name:string; data:Uint8Array<ArrayBuffer>};
function unzipManifest(bytes:Uint8Array<ArrayBuffer>):Entry[]{
  const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),n=bytes.length,u16=(i:number)=>d.getUint16(i,true),u32=(i:number)=>d.getUint32(i,true);
  const requireZip=(ok:unknown)=>assert(ok,'Invalid ZIP directory or unsupported ZIP options. Use an ordinary ZIP with a root manifest.json.');
  let end=-1;
  for(let i=n-22;i>=Math.max(0,n-65557);i--){if(u32(i)===0x06054b50&&i+22+u16(i+20)===n){end=i;break;}}
  requireZip(end>=0);requireZip(!u16(end+4)&&!u16(end+6)&&u16(end+8)===u16(end+10));
  const count=u16(end+10),central=u32(end+16);requireZip(count>=1&&count<=2&&central+u32(end+12)===end);
  let pos=central;const seen=new Set<string>(),files:Entry[]=[], ranges:[number,number][]=[];
  for(let i=0;i<count;i++){
    requireZip(pos+46<=end&&u32(pos)===0x02014b50&&!u16(pos+34));
    const flags=u16(pos+8),method=u16(pos+10),expectedCrc=u32(pos+16),packed=u32(pos+20),plain=u32(pos+24),nl=u16(pos+28),extra=u16(pos+30),comment=u16(pos+32),loc=u32(pos+42);
    const next=pos+46+nl+extra+comment;requireZip(next<=end&&nl<=32&&nl>0);
    const name=byteString(bytes,pos+46,nl);
    // Reject absolute, drive-qualified, UNC/backslash, and traversal names
    // explicitly before the allowlist. Reject duplicates after normalization
    // (including case aliases on Windows) even if their raw names differ.
    const normalized=name.replace(/\\/g,'/').normalize('NFC').toLowerCase();
    assert(!/^[\\/]/.test(name)&&!/[\\:]/.test(name)&&
      !normalized.split('/').some(part=>part==='..'||part==='.'||part===''),
      'The ZIP contains an absolute or unsafe path.');
    requireZip(!seen.has(normalized));seen.add(normalized);
    assert(name==='manifest.json'||/^preview\.(png|jpe?g|webp)$/.test(name),'The ZIP may only contain root manifest.json and one optional preview.png, .jpg or .webp.');
    const host=bytes[pos+5],mode=(u32(pos+38)>>>16)&0xf000;requireZip(host!==3||mode===0||mode===0x8000);
    requireZip((flags&~0x080e)===0&&(method===0||method===8));
    const limit=name==='manifest.json'?JSON_LIMIT:IMAGE_LIMIT;
    requireZip(plain>0&&plain<=limit&&packed>0&&packed<=limit+1024&&loc+30<=central&&u32(loc)===0x04034b50&&u16(loc+6)===flags&&u16(loc+8)===method&&u16(loc+26)===nl);
    const start=loc+30+nl+u16(loc+28);
    requireZip(start+packed<=central&&byteString(bytes,loc+30,nl)===name);
    if(!(flags&8))requireZip(u32(loc+14)===expectedCrc&&u32(loc+18)===packed&&u32(loc+22)===plain);
    // Check each small streaming chunk before copying it. A false size declaration
    // cannot force inflation of a whole oversized entry, or allocate its claimed expansion.
    const input=bytes.subarray(start,start+packed);
    let raw:Uint8Array<ArrayBuffer>=input;
    if(method===8){
      let used=0;const output=new Uint8Array(plain);
      const decoder=new Inflate(chunk=>{
        requireZip(used+chunk.byteLength<=plain);
        output.set(chunk,used);used+=chunk.byteLength;
      });
      for(let off=0;off<input.length;off+=512){
        decoder.push(input.subarray(off,off+512),off+512>=input.length);
      }
      requireZip(used===plain);raw=output;
    }
    requireZip(raw.length===plain&&crc32(raw)===expectedCrc);
    let recordEnd=start+packed;
    if(flags&8){if(recordEnd+4<=central&&u32(recordEnd)===0x08074b50)recordEnd+=4;requireZip(recordEnd+12<=central&&u32(recordEnd)===expectedCrc&&u32(recordEnd+4)===packed&&u32(recordEnd+8)===plain);recordEnd+=12;}
    ranges.push([loc,recordEnd]);files.push({name,data:new Uint8Array(raw)});pos=next;
  }
  requireZip(pos===end&&seen.has('manifest.json'));ranges.sort((a,b)=>a[0]-b[0]);
  // No prepended, overlapping or unaccounted local records.
  requireZip(ranges[0]![0]===0&&ranges[ranges.length-1]![1]===central&&ranges.every((r,i)=>!i||ranges[i-1]![1]===r[0]));
  return files;
}
export async function readPack(file:File):Promise<{manifest:SkinManifest;image?:File}>{
  const ext=extension(file.name);
  if(ext==='json'){
    assert(!file.type||['application/json','text/json','text/plain','application/octet-stream'].includes(file.type),'The selected file is not a JSON document.');
    assert(file.size<=JSON_LIMIT,'The manifest must be under 64 KiB.');return {manifest:parseManifest(new Uint8Array(await file.arrayBuffer()))};
  }
  assert(ext==='zip'&&(!file.type||['application/zip','application/x-zip-compressed','application/octet-stream'].includes(file.type)),'Choose a JSON manifest or ZIP pack.');
  assert(file.size>0&&file.size<=ZIP_LIMIT,'The ZIP is too large (maximum 2 MiB plus 128 KiB for metadata).');
  const entries=unzipManifest(new Uint8Array(await file.arrayBuffer()));
  const manifest=parseManifest(entries.find(e=>e.name==='manifest.json')!.data),img=entries.find(e=>e.name!=='manifest.json');
  if(!img)return {manifest};
  return {manifest,image:await validateImage(new File([img.data],img.name))};
}
