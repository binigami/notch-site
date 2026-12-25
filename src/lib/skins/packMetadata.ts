// Build-time only: hash the exact downloadable bytes; no placeholder checksum.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { manifestSchema } from './manifestSchema';
import {skinRepository, type Skin} from './repository';
export async function packMetadata(skin: Skin | undefined) {
  // Unknown route input is not a filename. Resolve through the curated catalog
  // before touching disk; known catalog entries with absent/corrupt assets still
  // fail the build instead of masking a packaging error.
  if (!skin || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(skin.slug)) return undefined;
  const known = await skinRepository.get(skin.slug);
  if (!known) return undefined;
  const url='/sample-packs/'+skin.slug+'.json';
  const bytes=await readFile(resolve('public','sample-packs',skin.slug+'.json'));
  const text=bytes.toString('utf8');
  const parsed=manifestSchema.parse(JSON.parse(text));
  if(JSON.stringify(parsed)!==JSON.stringify(known.manifest)) throw new Error('Sample and catalog disagree: '+skin.slug);
  return {url,text,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
}
export type PackMetadata = NonNullable<Awaited<ReturnType<typeof packMetadata>>>;
