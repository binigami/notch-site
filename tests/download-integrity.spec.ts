import {test,expect,generatedRoutes} from './fixtures';
import {parse} from 'parse5';

test('every built route and linked asset responds directly under strict CSP',async ({request,baseURL})=>{
  const linked=new Set<string>();
  const routes=generatedRoutes();
  const sitemap=await (await request.get('/sitemap.xml')).text();
  async function check(path:string,status=200){
    const response=await request.get(path,{maxRedirects:0});
    expect(response.status(),path).toBe(status);
    expect(response.headers()['content-security-policy'],path).toMatch(/(?:^|;)\s*script-src 'self'\s*(?:;|$)/);
    return response;
  }
  for(const route of [...routes,'/missing-page/']){
    const missing=route==='/missing-page/';
    const html=await (await check(route,missing?404:200)).text();
    if(missing) expect(html).toContain('Page not found');
    else expect(sitemap).toContain('<loc>https://startupnotch.app'+route+'</loc>');
    parse(html).childNodes.forEach(function walk(node){
      if('tagName' in node && node.tagName==='a'){
        const href=node.attrs.find(a=>a.name==='href')?.value;
        if(href!==undefined){
          const url=new URL(href,new URL(route,baseURL));
          if(url.origin===baseURL && !(missing && href.startsWith('#'))) linked.add(url.pathname+url.search);
        }
      }
      if('childNodes' in node) node.childNodes.forEach(walk);
    });
  }
  for(const path of ['/tools/','/companion/','/release/channel-notes.txt','/downloads/companion/release-notes.txt'])
    expect(linked.has(path),path).toBeTruthy();
  expect([...linked].filter(path=>path.endsWith('.startskin'))).toHaveLength(5);
  for(const path of linked) await check(path);
});

import {mkdtemp, mkdir, writeFile, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {enforceReleaseArtifactGate, readReleaseRecords, type ReleaseRecord} from '../src/lib/releases/artifacts';
import {zipSync} from 'fflate';
import {readPack} from '../src/lib/studio/readPack';

test('release gate rejects direct unlinked binaries and mismatched or unapproved records', async () => {
  const root=await mkdtemp(join(tmpdir(),'startup-release-gate-'));
  const folder=join(root,'dist','hidden');
  const config=join(root,'config');
  try {
    await mkdir(folder,{recursive:true});
    await mkdir(config);
    const bytes=Buffer.from('test fixture, not an installer');
    const record:ReleaseRecord={
      path:'/hidden/unlinked.EXE', bytes:bytes.length,
      sha256:createHash('sha256').update(bytes).digest('hex'), approved:true, signed:true, verified:true,
    };
    await writeFile(join(folder,'unlinked.EXE'),bytes);
    await expect(enforceReleaseArtifactGate(join(root,'dist'),[])).rejects.toThrow('Unapproved release binary');
    for(const flag of ['approved','signed','verified'] as const) {
      await expect(enforceReleaseArtifactGate(join(root,'dist'),[{...record,[flag]:false}])).rejects.toThrow('Unapproved release binary');
    }
    await expect(enforceReleaseArtifactGate(join(root,'dist'),[record])).resolves.toBe(1);
    await expect(enforceReleaseArtifactGate(join(root,'dist'),[{...record,bytes:bytes.length+1}])).rejects.toThrow('size or SHA-256 mismatch');
    const corrupted=Buffer.from(bytes);corrupted[0]!^=1;
    await writeFile(join(folder,'unlinked.EXE'),corrupted);
    await expect(enforceReleaseArtifactGate(join(root,'dist'),[record])).rejects.toThrow('size or SHA-256 mismatch');
    await rm(join(folder,'unlinked.EXE'));
    for(const extension of ['apk','msi']) {
      const name='stray.'+extension;
      await writeFile(join(folder,name),bytes);
      await expect(enforceReleaseArtifactGate(join(root,'dist'),[])).rejects.toThrow('Unapproved release binary');
      await rm(join(folder,name));
    }
    await expect(enforceReleaseArtifactGate(join(root,'dist'),[record])).rejects.toThrow('Approved release binary missing');
    await writeFile(join(config,'release-manifest.json'),JSON.stringify({artifacts:[record]}));
    await expect(readReleaseRecords(config)).resolves.toEqual([record]);
    await writeFile(join(config,'release-manifest.json'),JSON.stringify({artifacts:[record,{...record,path:'/hidden/UNLINKED.exe'}]}));
    await expect(readReleaseRecords(config)).rejects.toThrow('Duplicate release record');
  } finally { await rm(root,{recursive:true,force:true}); }
});

test('unknown skin slug has a clean 404 under the production policy', async ({request}) => {
  const response=await request.get('/skins/definitely-not-in-catalog/');
  expect(response.status()).toBe(404);
  expect(response.headers()['content-security-policy']).toMatch(/script-src 'self'/);
  expect(await response.text()).toContain('Page not found');
});

test('community gallery verifies matching, modified and wrong-size pack bytes locally',async ({page})=>{
  await page.goto('/skins/');
  const card=page.locator('.pack-card').filter({has:page.getByRole('heading',{name:'Apex GT',exact:true})});
  const matching=await readFile('public/downloads/skins/apex-gt.startskin');
  const input=card.locator('input[type=file]');
  const choose=(buffer:Buffer)=>input.setInputFiles({name:'apex-gt.startskin',mimeType:'application/octet-stream',buffer});
  const chooserPromise=page.waitForEvent('filechooser');
  await card.getByRole('button',{name:'Verify downloaded file for Apex GT'}).click();
  const chooser=await chooserPromise;
  await chooser.setFiles({name:'apex-gt.startskin',mimeType:'application/octet-stream',buffer:matching});
  await expect(card.getByRole('status')).toContainText('Verified: SHA-256 matches');
  const modified=Buffer.from(matching);modified[0]!^=1;
  await choose(modified);
  await expect(card.getByRole('status')).toContainText('Mismatch: SHA-256');
  await choose(Buffer.concat([matching,Buffer.from([0])]));
  await expect(card.getByRole('status')).toContainText('Mismatch: this file has a different size');
});

test('ZIP studio rejects traversal, absolute, Windows drive and normalized duplicate paths', async () => {
  const manifest=new Uint8Array(await readFile('public/sample-packs/carbon-fold.json'));
  for(const name of ['../manifest.json','/manifest.json','\\manifest.json','C:manifest.json','C:/manifest.json','nested/../manifest.json']){
    const buffer=zipSync({[name]:manifest});
    await expect(readPack(new File([new Uint8Array(buffer)],'fixture.zip',{type:'application/zip'}))).rejects.toThrow('absolute or unsafe path');
  }
  const buffer=zipSync({'manifest.json':manifest,'MANIFEST.JSON':manifest});
  await expect(readPack(new File([new Uint8Array(buffer)],'fixture.zip',{type:'application/zip'}))).rejects.toThrow('Invalid ZIP');
});

test('tools hub exposes only exact engine deep links and original publisher downloads under strict CSP', async ({request}) => {
  const response=await request.get('/tools/');
  expect(response.status()).toBe(200);
  expect(response.headers()['content-security-policy']).toMatch(/(?:^|;)\s*script-src 'self'\s*(?:;|$)/);
  const document=parse(await response.text());
  const anchors=new Set<string>();
  const customLinks:string[]=[];
  const downloadLinks=new Map<string,string>();
  document.childNodes.forEach(function walk(node){
    if('tagName' in node){
      const attrs=Object.fromEntries(node.attrs.map(a=>[a.name,a.value]));
      expect(Object.keys(attrs).filter(name=>/^on[a-z]/i.test(name))).toEqual([]);
      if(node.tagName==='script' && attrs.type!=='application/ld+json') expect(attrs.src).toBeTruthy();
      if(node.tagName==='article' && attrs.id) anchors.add(attrs.id);
      if(node.tagName==='a' && attrs.href?.startsWith('jugaados:')) {
        customLinks.push(attrs.href);
        expect(attrs.target).toBeUndefined();
      }
      if(node.tagName==='a' && attrs.href?.startsWith('https://') && attrs.target==='_blank'){
        expect(attrs.rel?.split(/\s+/)).toEqual(expect.arrayContaining(['noopener','noreferrer']));
        downloadLinks.set(attrs.href,attrs.rel);
      }
    }
    if('childNodes' in node) node.childNodes.forEach(walk);
  });
  expect([...anchors].sort()).toEqual(['ffmpeg','libreoffice']);
  expect(customLinks.sort()).toEqual(['jugaados://engines/ffmpeg','jugaados://engines/libreoffice']);
  expect(downloadLinks.has('https://www.gyan.dev/ffmpeg/builds/')).toBeTruthy();
  expect(downloadLinks.has('https://www.libreoffice.org/download/')).toBeTruthy();
});
