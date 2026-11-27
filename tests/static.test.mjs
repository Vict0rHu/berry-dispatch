import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),site=resolve(root,'docs');
const html=readFileSync(resolve(site,'index.html'),'utf8');
for(const m of html.matchAll(/(?:src|href)="([^"]+)"/g)){const path=m[1];if(path.startsWith('data:')||path.startsWith('#'))continue;assert(!path.startsWith('/'),`Root-relative asset breaks project Pages: ${path}`);assert(!/^https?:/.test(path),`External runtime dependency: ${path}`);assert(existsSync(resolve(site,path)),`Missing asset: ${path}`)}
for(const f of readdirSync(site).filter(f=>f.endsWith('.js'))){const source=readFileSync(resolve(site,f),'utf8');for(const m of source.matchAll(/from\s+['"](\.[^'"]+)['"]/g))assert(existsSync(resolve(dirname(resolve(site,f)),m[1])),`Missing module: ${f} ${m[1]}`);assert(!/fetch\s*\(|XMLHttpRequest|WebSocket|chatgpt\.site|git\.chatgpt/.test(source),`Unexpected service dependency in ${f}`)}
const workflow=readFileSync(resolve(root,'.github/workflows/pages.yml'),'utf8');assert(workflow.includes('path: docs'));assert(workflow.includes('pages: write'));assert(workflow.includes('id-token: write'));assert(workflow.includes('needs: test'));assert(workflow.includes('npm test'));assert(existsSync(resolve(site,'.nojekyll')));
console.log('GitHub Pages relative paths, local modules, no runtime services and deployment workflow passed.');
