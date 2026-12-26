import {createHash} from 'node:crypto';
import {mkdir, readFile, readdir, writeFile, stat} from 'node:fs/promises';
import {join, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync} from 'node:zlib';
import {parse} from 'parse5';
import {readReleaseRecords, enforceReleaseArtifactGate} from '../src/lib/releases/artifacts.ts';
import {engineHub} from '../src/config/site.ts';

// Astro's compiled hydration runtime and small bundled scripts may be inlined.
// Relocate only executable, build-authored script text, keeping order and attributes.
const root = fileURLToPath(new URL('../dist/', import.meta.url));
const configDir = fileURLToPath(new URL('../src/config/', import.meta.url));
const releaseCount = await enforceReleaseArtifactGate(root, await readReleaseRecords(configDir));
console.log(`Release gate: ${releaseCount} approved binary artifact(s) verified.`);
const assets = join(root, '_runtime');
await mkdir(assets, {recursive: true});
const hashes = new Set();
const pages = [];
const references = [];
const requiredEngineLinks = new Map([engineHub.ffmpeg, engineHub.libreoffice].map(engine=>[engine.deepLink,engine.id]));
const engineLinks = new Set();
const engineAnchors = new Set();
const origin = 'https://startupnotch.app';
const scripts = new Set(['', 'module', 'text/javascript', 'application/javascript']);
function walk(node, visit) {
  visit(node);
  for (const child of node.childNodes ?? []) walk(child, visit);
  if (node.content) walk(node.content, visit);
}
async function processFile(file) {
  const route = '/' + file.slice(root.length).split(sep).join('/').replace(/index\.html$/u,'');
  const html = await readFile(file, 'utf8');
  const edits = [];
  const jobs = [];
  walk(parse(html,{sourceCodeLocationInfo:true}), node => {
    if (!node.tagName) return;
    const loc = node.sourceCodeLocation;
    const attrs = Object.fromEntries((node.attrs ?? []).map(a=>[a.name, a.value]));
    for (const key of Object.keys(attrs)) {
      if (/^on[a-z]/u.test(key)) throw new Error(`Inline event handler ${key} in ${route}`);
    }
    if ('href' in attrs && /^javascript:/iu.test(attrs.href.trim())) throw new Error(`Script link in ${route}`);
    // Custom schemes are navigation-only, exact, and limited to the engine hub.
    // Do not grant script/connect privileges to open the desktop settings.
    if (route === '/tools/' && node.tagName === 'article' && [...requiredEngineLinks.values()].includes(attrs.id)) {
      if (engineAnchors.has(attrs.id)) throw new Error('Duplicate engine anchor: '+attrs.id);
      engineAnchors.add(attrs.id);
    }
    if (node.tagName === 'a' && attrs.href && new URL(attrs.href,origin + route).protocol === 'jugaados:') {
      if (route !== '/tools/' || !requiredEngineLinks.has(attrs.href)) throw new Error('Unexpected desktop protocol link in '+route);
      engineLinks.add(attrs.href);
    }
    for (const key of ['href','src','poster','component-url','renderer-url','before-hydration-url']) {
      if (attrs[key] && !attrs[key].startsWith('#')) references.push([route,attrs[key],node.tagName]);
    }
    if (node.tagName !== 'script' || 'src' in attrs || !loc?.startTag || !loc.endTag) return;
    if (!scripts.has((attrs.type ?? '').toLowerCase())) {
      if ((attrs.type ?? '').toLowerCase() !== 'application/ld+json') throw new Error(`Unrecognized inline script type in ${route}: ${attrs.type}`);
      return;
    }
    const data = html.slice(loc.startTag.endOffset, loc.endTag.startOffset);
    if (!data.trim()) return;
    const hash = createHash('sha256').update(data).digest('hex').slice(0,24);
    if (!hashes.has(hash)) {
      hashes.add(hash);
      jobs.push(writeFile(join(assets,hash+'.js'), data));
    }
    edits.push([loc.startTag.endOffset-1,loc.endTag.startOffset,` src="/_runtime/${hash}.js">`]);
  });
  await Promise.all(jobs);
  let output = html;
  for (const [from,to,value] of edits.sort((a,b)=>b[0]-a[0])) output=output.slice(0,from)+value+output.slice(to);
  if (edits.length) await writeFile(file,output);
  pages.push(route);
}
async function scan(dir) {
  for (const ent of await readdir(dir,{withFileTypes:true})) {
    if (ent.isDirectory()) await scan(join(dir,ent.name));
    else if (ent.name.endsWith('.html')) await processFile(join(dir,ent.name));
  }
}
await scan(root);
for (const [link,id] of requiredEngineLinks) {
  if (!engineLinks.has(link) || !engineAnchors.has(id)) throw new Error('Missing engine deep link or anchor: '+id);
}
const broken = [];
for (const [route,ref,tag] of references) {
  const target = new URL(ref,origin + route);
  if (target.origin !== origin) {
    if (tag !== 'a' && target.protocol !== 'data:') broken.push(`${route} → third-party ${ref}`);
    continue;
  }
  const path = resolve(root,'.'+decodeURIComponent(target.pathname));
  try {
    const info = await stat(path);
    if (info.isDirectory() && !(await stat(join(path, 'index.html'))).isFile()) broken.push(`${route} → ${ref}`);
  } catch { broken.push(`${route} → ${ref}`); }
}
if (broken.length) throw new Error('Broken build references:\n'+[...new Set(broken)].join('\n'));
for (const required of ['/', '/download/', '/tools/', '/companion/', '/skins/', '/skins/upload/', '/widgets/', '/about/', '/login/', '/account/']) {
  if (!pages.includes(required)) throw new Error(`Missing route: ${required}`);
}
if (pages.some(path=>/\/admin(?:\/|$)/u.test(path))) throw new Error('Unexpected admin route');
for (const name of ['theme-init.js','_headers','schemas/skin-manifest.schema.json']) await stat(join(root,name));
const packs = await readdir(join(root,'sample-packs'));
if (!packs.some(name=>/\.(zip|json)$/u.test(name))) throw new Error('No downloadable sample packs');
const { COMMUNITY_SKIN_PACKS: catalog } = await import('../src/lib/skins/communityPacks.ts');
const skinDir = join(root, 'downloads', 'skins');
const skinPacks = (await readdir(skinDir)).filter(name => name.endsWith('.startskin'));
const manifestPath = process.env.DESKTOP_SKIN_MANIFEST?.trim();
let desktop;
if (manifestPath) {
  // An explicitly configured release parity check is mandatory; never silently skip a typo.
  desktop = JSON.parse(await readFile(resolve(manifestPath), 'utf8')).packs;
  if (!Array.isArray(desktop)) throw new Error('Invalid desktop pack manifest');
} else {
  console.log('Local preview: DESKTOP_SKIN_MANIFEST is not set; verifying web catalog and bytes only.');
}
function indexPacks(entries, source) {
  const index = new Map();
  for (const entry of entries) {
    if (!entry || typeof entry.filename !== 'string' || !/^[a-z0-9_-]+\.startskin$/u.test(entry.filename)
        || !Number.isSafeInteger(entry.bytes) || entry.bytes <= 0 || !/^[0-9a-f]{64}$/u.test(entry.sha256)
        || index.has(entry.filename)) throw new Error('Invalid or duplicate pack in ' + source);
    index.set(entry.filename, entry);
  }
  if (index.size !== skinPacks.length || skinPacks.some(name => !index.has(name)))
    throw new Error('Community pack filenames differ from ' + source);
  return index;
}
if (!skinPacks.length) throw new Error('No community .startskin packs');
const indexed = [['communityPacks.ts', indexPacks(catalog, 'web catalog')]];
if (desktop) indexed.push(['desktop manifest', indexPacks(desktop, 'desktop manifest')]);
for (const filename of skinPacks) {
  const bytes = await readFile(join(skinDir, filename));
  const digest = createHash('sha256').update(bytes).digest('hex');
  for (const [source, entries] of indexed) {
    const entry = entries.get(filename);
    if (entry.bytes !== bytes.length || entry.sha256 !== digest)
      throw new Error(filename + ': size or SHA-256 mismatch against ' + source);
  }
}
console.log(`Verified ${skinPacks.length} pack sizes and SHA-256 digests against catalog` + (desktop ? ' and desktop manifest' : ''));
console.log(`Secure build: ${pages.length} HTML pages, ${references.length} link and asset references checked, ${hashes.size} external Astro runtime asset(s), ${packs.length} sample(s), ${skinPacks.length} .startskin pack(s).`);

const scriptDir = join(root,'_astro');
for (const name of await readdir(scriptDir)) {
  if (!name.endsWith('.js')) continue;
  const bytes = await readFile(join(scriptDir,name));
  const homeGpu = name.startsWith('three.module.');
  if (bytes.length > (homeGpu ? 780_000 : 320_000)) throw new Error('Script exceeded its explicit byte budget: '+name);
  if (homeGpu) {
    const compressed = gzipSync(bytes).byteLength;
    if (compressed > 220_000) throw new Error('Home GPU renderer exceeded its gzip budget');
    console.log(`Home-only optional WebGL renderer: ${bytes.length} bytes (${compressed} gzip).`);
  }
}
