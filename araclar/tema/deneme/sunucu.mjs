import http from 'http';import fs from 'fs';import path from 'path';import zlib from 'zlib';
const [,,kok,port]=process.argv;const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.mp3':'audio/mpeg','.woff2':'font/woff2','.webmanifest':'application/json'};const gz=new Map();
http.createServer((q,s)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(kok,path.normalize(p));
fs.readFile(f,(e,b)=>{if(e){s.writeHead(404);return s.end()}const x=path.extname(f),h={'content-type':T[x]||'application/octet-stream','cache-control':'max-age=600'};
if(['.html','.js','.css','.svg'].includes(x)){if(!gz.has(f))gz.set(f,zlib.gzipSync(b));b=gz.get(f);h['content-encoding']='gzip'}h['content-length']=b.length;s.writeHead(200,h);s.end(b)})}).listen(+port,'127.0.0.1');
