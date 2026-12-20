// Build-time only: hash the exact downloadable bytes; no placeholder checksum.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { manifestSchema } from './manifestSchema';
import type { Skin } from './repository';
export async function packMetadata(skin:Skin) {
  const url='/sample-packs/'+skin.slug+'.json';
  const bytes=await readFile(resolve('public','sample-packs',skin.slug+'.json'));
  const text=bytes.toString('utf8');
  const parsed=manifestSchema.parse(JSON.parse(text));
  if(JSON.stringify(parsed)!==JSON.stringify(skin.manifest)) throw new Error('Sample and catalog disagree: '+skin.slug);
  return {url,text,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
}
export type PackMetadata = Awaited<ReturnType<typeof packMetadata>>;
