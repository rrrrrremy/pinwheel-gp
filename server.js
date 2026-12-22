// Pinwheel GP over your own Wi-Fi: run `npm install` once, then `npm start`,
// and open the printed address on each phone. Nothing leaves your network.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {fileURLToPath} from 'node:url';import {WebSocketServer} from 'ws';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'web'),port=+process.env.PORT||8080;
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.woff2':'font/woff2','.txt':'text/plain'};
const srv=http.createServer((q,r)=>{let p;try{p=decodeURIComponent(q.url.split('?')[0])}catch{r.writeHead(400).end();return}const f=path.join(root,p==='/'?'index.html':p);if(!f.startsWith(root+path.sep)){r.writeHead(403).end();return}
  fs.readFile(f,(e,d)=>{if(e){r.writeHead(404).end('Not found');return}r.writeHead(200,{'content-type':mime[path.extname(f)]||'application/octet-stream','cache-control':'no-cache'}).end(d)})});
const wss=new WebSocketServer({server:srv,path:'/play',maxPayload:8192});
wss.on('connection',w=>{w.on('error',()=>{});w.on('message',(d,bin)=>{for(const c of wss.clients)if(c!==w&&c.readyState===1&&c.bufferedAmount<65536)c.send(d,{binary:bin})})});
srv.listen(port,()=>{console.log('\nPinwheel GP is running. On each phone (same Wi-Fi), open:\n');for(const l of Object.values(os.networkInterfaces()))for(const a of l||[])if(a.family==='IPv4'&&!a.internal)console.log(`   http://${a.address}:${port}`);console.log('')});
