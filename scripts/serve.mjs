import {createReadStream} from 'node:fs';
import {stat, readFile, realpath} from 'node:fs/promises';
import {createServer} from 'node:http';
import {dirname, extname, join, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const dist = await realpath(resolve(dirname(fileURLToPath(import.meta.url)), '../dist'));
const headers = Object.fromEntries((await readFile(join(dist,'_headers'),'utf8')).split(/\r?\n/u).map(line=>line.trim()).filter(line=>line.includes(':')).map(line=>{const split=line.indexOf(':');return [line.slice(0,split),line.slice(split+1).trim()]}));
const contentTypes = {'.xml':'application/xml','.apk':'application/vnd.android.package-archive','.startskin':'application/zip','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json','.woff2':'font/woff2','.woff':'font/woff','.ico':'image/x-icon','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.avif':'image/avif','.jpg':'image/jpeg','.zip':'application/zip','.txt':'text/plain; charset=utf-8','.mp4':'video/mp4','.webm':'video/webm'};
const port = Number(process.env.PORT ?? '4173');
function deny(res,status,message){
  res.writeHead(status,{'Content-Type':'text/plain; charset=utf-8'});
  res.end(message);
}
createServer(async (req,res)=>{
  for (const [key,value] of Object.entries(headers)) res.setHeader(key,value);
  if (req.method !== 'GET' && req.method !== 'HEAD') return deny(res,405,'Method not allowed');
  try {
    const pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://127.0.0.1').pathname);
    if (!pathname.startsWith('/') || pathname.includes('//') || pathname.includes('\\') || pathname.includes('\0') || pathname.split('/').some(segment=>segment.startsWith('.') || segment === '_headers')) return deny(res,404,'Not found');
    let file = resolve(dist,'.'+pathname);
    if (file !== dist && !file.startsWith(dist+sep)) return deny(res,404,'Not found');
    if ((await stat(file)).isDirectory()) {
      if (!pathname.endsWith('/')) {
        res.writeHead(308,{Location: pathname.split('/').map(encodeURIComponent).join('/')+'/'});
        return res.end();
      }
      file = join(file,'index.html');
    }
    file=await realpath(file);
    const record=await stat(file);
    if (!record.isFile() || !file.startsWith(dist+sep)) return deny(res,404,'Not found');
    res.writeHead(200,{'Content-Type':contentTypes[extname(file)] ?? 'application/octet-stream','Content-Length':record.size});
    if (req.method==='HEAD') return res.end();
    createReadStream(file).on('error',()=>res.destroy()).pipe(res);
  } catch {
    if (res.headersSent) return res.destroy();
    res.writeHead(404,{'Content-Type':'text/html; charset=utf-8'});
    createReadStream(join(dist,'404.html')).on('error',()=>res.destroy()).pipe(res);
  }
}).listen(port,'127.0.0.1',()=>console.log(`Strict CSP preview: http://127.0.0.1:${port}/`));
