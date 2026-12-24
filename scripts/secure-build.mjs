import {createHash} from 'node:crypto';
import {mkdir, readFile, readdir, writeFile, stat} from 'node:fs/promises';
import {join, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync} from 'node:zlib';
import {parse} from 'parse5';

// Astro's compiled hydration runtime and small bundled scripts may be inlined.
// Relocate only executable, build-authored script text, keeping order and attributes.
const root = fileURLToPath(new URL('../dist/', import.meta.url));
const assets = join(root, '_runtime');
await mkdir(assets, {recursive: true});
const hashes = new Set();
const pages = [];
const references = [];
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
const manifestPath = 'D:/Projects/First Startup/docs/COMMUNITY_SKINS_MANIFEST.json';
let desktop;
try {
  desktop = JSON.parse(await readFile(manifestPath, 'utf8')).packs;
  if (!Array.isArray(desktop)) throw new Error('Invalid desktop pack manifest');
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
if (skinPacks.length !== 5 || catalog.length !== 5 || (desktop && desktop.length !== 5))
  throw new Error('Expected exactly five community packs in each source');
for (const filename of skinPacks) {
  const bytes = await readFile(join(skinDir, filename));
  const digest = createHash('sha256').update(bytes).digest('hex');
  for (const [source, entries] of [['communityPacks.ts', catalog], ['desktop manifest', desktop]]) {
    if (!entries) continue;
    const entry = entries.find(pack => pack.filename === filename);
    if (entry?.bytes !== bytes.length || entry.sha256 !== digest)
      throw new Error(filename + ': size or SHA-256 mismatch against ' + source);
  }
}
console.log('Verified five pack sizes and SHA-256 digests against catalog' + (desktop ? ' and desktop manifest' : ''));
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
