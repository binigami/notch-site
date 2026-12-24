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
