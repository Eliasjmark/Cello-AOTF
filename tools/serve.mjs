// Lokal start utan paketinstallation. Servern lyssnar bara på den egna datorn.
import {createServer} from 'node:http';
import {createReadStream, statSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
const root=resolve('.');
const types={'.wasm':'application/wasm','.glb':'model/gltf-binary','.ktx2':'image/ktx2','.css':'text/css','.html':'text/html; charset=utf-8','.js':'text/javascript','.ogg':'audio/ogg','.mp3':'audio/mpeg','.woff2':'font/woff2','.jpg':'image/jpeg','.json':'application/json'};
createServer((req,res)=>{
  try{
    let file=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
    if(file!==root&&!file.startsWith(root+sep))throw Error();
    if(statSync(file).isDirectory())file=resolve(file,'index.html');
    const size=statSync(file).size;
    const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
    const start=range?Number(range[1]):0, end=range?.[2]?Math.min(size-1,Number(range[2])):size-1;
    if(start>end){res.writeHead(416);res.end();return;}
    if(range)res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size);
    res.writeHead(range?206:200,{'Content-Type':types[extname(file)]||'application/octet-stream','Content-Length':end-start+1,'Accept-Ranges':'bytes','Cache-Control':'no-cache'});
    if(req.method==='HEAD'||!size)res.end();
    else createReadStream(file,{start,end}).on('error',()=>res.destroy()).pipe(res);
  }catch{res.writeHead(404);res.end();}
}).listen(8080,'127.0.0.1',()=>console.log('http://127.0.0.1:8080/'));
