import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=new URL('../',import.meta.url),read=file=>readFileSync(new URL(file,root),'utf8');
const modules=['i18n','catalog','engine','course','world','app'];
let bundled='';
for(const name of modules){
 const original=read(`docs/${name}.js`);
 const exported=[...original.matchAll(/^export (?:const|function|class) (\w+)/gm)].map(m=>m[1]);
 const source=original.replace(/^import \{([^}]+)\} from ['"]\.\/(\w+)\.js['"];?\n/gm,(_,imports,dependency)=>`const {${imports}}=Module_${dependency};\n`).replace(/^export /gm,'');
 bundled+=`const Module_${name}=(()=>{\n${source}\nreturn {${exported.join(',')}};\n})();\n`;
}
const html=read('docs/index.html').replace('<link rel="stylesheet" href="./style.css">',()=>`<style>\n${read('docs/style.css')}\n</style>`).replace('<script type="module" src="./app.js"></script>',()=>`<script>\n${bundled.replace(/<\/script/gi,'<\\/script')}\n</script>`);
const output=new URL('play.html',root);writeFileSync(output,html);console.log(`Standalone game: ${fileURLToPath(output)} (${Buffer.byteLength(html)} bytes)`);
