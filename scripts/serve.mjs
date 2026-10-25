import {createServer} from 'node:http';
import {promises as fs} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createBrotliCompress,constants as zlibConstants} from 'node:zlib';
import {Readable} from 'node:stream';
import {createHash} from 'node:crypto';
const root=path.resolve(path.dirname(path.dirname(fileURLToPath(import.meta.url))),'dist');
const port=Number(process.env.PORT||8001);
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.glb':'model/gltf-binary','.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.bin':'application/octet-stream','.gz':'application/octet-stream'};
createServer(async(req,res)=>{
  try {
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{'Allow':'GET, HEAD'});res.end();return;}
    res.setHeader('Vary','Accept-Encoding');res.setHeader('Referrer-Policy','same-origin');
    const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
    if(!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
    const data=await fs.readFile(file);const ext=path.extname(file);
    const etag='"'+createHash('sha256').update(data).digest('hex').slice(0,24)+'"';
    res.setHeader('Content-Type',types[ext]||'application/octet-stream');res.setHeader('ETag',etag);res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Cache-Control',/\.[a-f0-9]{16}\.(js|css|glb|bin)$/.test(file)?'public, max-age=31536000, immutable':'no-cache');
    if(req.headers['if-none-match']===etag){res.writeHead(304);res.end();return;}
    if(req.method==='HEAD'){res.setHeader('Content-Length',data.length);res.writeHead(200);res.end();return;}
    if(/\.(js|css|json|html|svg)$/.test(file)&&String(req.headers['accept-encoding']).includes('br')){res.setHeader('Content-Encoding','br');res.setHeader('Vary','Accept-Encoding');res.writeHead(200);Readable.from(data).pipe(createBrotliCompress({params:{[zlibConstants.BROTLI_PARAM_QUALITY]:5}})).pipe(res);}
    else {res.setHeader('Content-Length',data.length);res.writeHead(200);res.end(data);}
  }catch {res.writeHead(404,{'Content-Type':'text/plain'});res.end('Not found');}
}).listen(port,'127.0.0.1',()=>console.log('Explore Kathmandu: http://127.0.0.1:'+port));
