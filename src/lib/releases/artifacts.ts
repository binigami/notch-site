// Build-only release gate. Approval records attest that an operator independently
// verified the signing identity and approved these exact bytes. The website does
// not itself validate Authenticode or APK signing certificates.
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { lstat, readFile, readdir } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';

export const COMPANION_APK = '/downloads/companion/startup-companion-latest.apk';
export const isReleaseBinary = (path: string) => /\.(apk|exe|msi)$/i.test(path);

export interface ReleaseRecord {
  path: string;
  bytes: number;
  sha256: string;
  approved: boolean;
  signed: boolean;
  verified: boolean;
}

const approved = (r: ReleaseRecord) => r.approved && r.signed && r.verified;

function parseRecord(input: unknown, label: string, fixedPath?: string): ReleaseRecord {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Invalid release record: ' + label);
  const value = input as Record<string, unknown>;
  const path = fixedPath ?? value.path;
  if (typeof path !== 'string' || !/^\/(?:[A-Za-z0-9_-][A-Za-z0-9._-]*\/)*[A-Za-z0-9_-][A-Za-z0-9._-]*$/.test(path)
      || !isReleaseBinary(path)
      || path.split('/').some(segment => segment.endsWith('.'))
      || (fixedPath !== undefined && (value.filename !== 'startup-companion-latest.apk' ||
          (value.path !== undefined && value.path !== fixedPath)))
      || typeof value.bytes !== 'number' || !Number.isSafeInteger(value.bytes) || value.bytes <= 0
      || typeof value.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(value.sha256)
      || typeof value.approved !== 'boolean' || typeof value.signed !== 'boolean' || typeof value.verified !== 'boolean') {
    throw new Error('Invalid release record: ' + label);
  }
  return {path, bytes: value.bytes, sha256: value.sha256, approved: value.approved, signed: value.signed, verified: value.verified};
}

async function optionalJson(path: string): Promise<unknown> {
  try { return JSON.parse(await readFile(path, 'utf8')); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw error;
  }
}

export async function readReleaseRecords(configDir: string): Promise<ReleaseRecord[]> {
  const manifest = await optionalJson(join(configDir, 'release-manifest.json'));
  const records: ReleaseRecord[] = [];
  if (manifest !== undefined) {
    if (!manifest || typeof manifest !== 'object' || !('artifacts' in manifest) || !Array.isArray(manifest.artifacts)) {
      throw new Error('Invalid release-manifest.json: expected artifacts array');
    }
    for (const [index, record] of manifest.artifacts.entries()) records.push(parseRecord(record, 'release-manifest.json #' + index));
  }
  const companion = await optionalJson(join(configDir, 'companion-release.json'));
  if (companion !== undefined) records.push(parseRecord(companion, 'companion-release.json', COMPANION_APK));
  const seen = new Set<string>();
  for (const record of records) {
    const key = record.path.toLowerCase();
    if (seen.has(key)) throw new Error('Duplicate release record: ' + record.path);
    seen.add(key);
  }
  return records;
}

/** Read in a stream so native installers need not be buffered into memory. */
async function matchesBytes(file: string, record: ReleaseRecord): Promise<boolean> {
  try {
    const info = await lstat(file);
    if (!info.isFile() || info.size !== record.bytes) return false;
    const hash = createHash('sha256');
    let bytes = 0;
    for await (const chunk of createReadStream(file)) {
      hash.update(chunk);
      bytes += chunk.length;
    }
    return bytes === record.bytes && hash.digest('hex') === record.sha256;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false;
    throw error;
  }
}

/** Return only marked-approved artifacts whose staged public bytes match. */
export async function approvedPublicArtifacts(publicDir: string, configDir: string): Promise<ReleaseRecord[]> {
  const records = await readReleaseRecords(configDir);
  const result: ReleaseRecord[] = [];
  for (const r of records) {
    if (approved(r) && await matchesBytes(join(publicDir, r.path.slice(1)), r)) result.push(r);
  }
  return result;
}

/**
 * Run on the complete output tree, not just links or a specific filename.
 * Never permit symlinked output; direct URLs in a deployed tree bypass page CTAs.
 */
export async function enforceReleaseArtifactGate(distDir: string, records: readonly ReleaseRecord[]): Promise<number> {
  const byPath = new Map(records.map(record => [record.path, record]));
  const found = new Set<string>();
  const seenCaseFolded = new Set<string>();
  async function scan(dir: string): Promise<void> {
    for (const entry of await readdir(dir, {withFileTypes: true})) {
      const path = join(dir, entry.name);
      if (entry.isSymbolicLink()) throw new Error('Unexpected symlink in dist: ' + path);
      if (entry.isDirectory()) await scan(path);
      else {
        if (!entry.isFile()) throw new Error('Unexpected non-regular output: ' + path);
        const url = '/' + relative(distDir, path).split(sep).join('/');
        if (!isReleaseBinary(url)) continue;
        const folded = url.toLowerCase();
        if (seenCaseFolded.has(folded)) throw new Error('Ambiguous release binary path: ' + url);
        seenCaseFolded.add(folded);
        const record = byPath.get(url);
        if (!record || !approved(record)) throw new Error('Unapproved release binary in dist: ' + url);
        if (!(await matchesBytes(path, record))) throw new Error('Release binary size or SHA-256 mismatch: ' + url);
        found.add(url);
      }
    }
  }
  await scan(distDir);
  // Marking a binary approved but failing to stage it is also a broken release.
  for (const record of records) {
    if (approved(record) && !found.has(record.path)) throw new Error('Approved release binary missing from dist: ' + record.path);
  }
  return found.size;
}
