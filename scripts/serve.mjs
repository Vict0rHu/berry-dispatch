import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
const {values}=parseArgs({options:{host:{type:'string',default:'127.0.0.1'},port:{type:'string',default:process.env.PORT||'8000'},base:{type:'string',default:'/'},standalone:{type:'boolean',default:false},help:{type:'boolean',default:false}}});
if(values.help){console.log('Usage: node scripts/serve.mjs [--host 127.0.0.1] [--port 8000] [--base /repo-name/] [--standalone]');process.exit(0)}
const port=Number(values.port);if(!Number.isInteger(port)||port<0||port>65535)throw new Error('Port must be an integer between 0 and 65535.');
if(!/^\/(?:[A-Za-z0-9_-]+\/)*$/.test(values.base))throw new Error('Base must start and end with /, for example /berry-dispatch/.');
const root=fileURLToPath(new URL('../docs/',import.meta.url));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon'};
const server=http.createServer(async(req,res)=>{
 if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405,{'Allow':'GET, HEAD'});res.end('Method not allowed');return}
 try{
  const pathname=decodeURIComponent(new URL(req.url,'http://preview.local').pathname);
  if(values.base!=='/'&&pathname==='/'){res.writeHead(302,{Location:values.base});res.end();return}
  if(!pathname.startsWith(values.base)){res.writeHead(404);res.end('Not found');return}
  if(values.standalone){
   const rel=pathname.slice(values.base.length)||'index.html';
   if(!['index.html','play.html'].includes(rel)){res.writeHead(404);res.end('Not found');return}
   const content=await readFile(fileURLToPath(new URL('../play.html',import.meta.url)));
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Length':content.length});
   res.end(req.method==='HEAD'?undefined:content);return;
  }
  const rel=pathname.slice(values.base.length)||'index.html';
  const path=resolve(root,rel);
  if(path!==resolve(root)&&!path.startsWith(resolve(root)+sep)){res.writeHead(403);res.end('Forbidden');return}
  if(!(await stat(path)).isFile()){res.writeHead(404);res.end('Not found');return}
  const content=await readFile(path);res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream','Cache-Control':'no-store','Content-Length':content.length});res.end(req.method==='HEAD'?undefined:content);
 }catch(error){const status=error.code==='ENOENT'||error.code==='ENOTDIR'?404:400;res.writeHead(status);res.end(status===404?'Not found':'Bad request')}
});
server.on('error',error=>{console.error(error.code==='EADDRINUSE'?`Port ${port} is busy. Try npm run dev -- --port ${port+1}.`:error.message);process.exitCode=1});
server.listen(port,values.host,()=>{const actual=server.address();console.log(`Berry Dispatch: http://${values.host==='0.0.0.0'?'127.0.0.1':values.host}:${actual.port}${values.base}`);console.log('This address is local to the machine running this process. Press Ctrl+C to stop.');});
