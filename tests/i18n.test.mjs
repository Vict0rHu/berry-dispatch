import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {messages,t,setLocale,getLocale} from '../docs/i18n.js';
import {defaultConfig,PROMPTS,TOOLS,LESSONS,ORDERS,interpretOrder,inputFee,makeOrders} from '../docs/catalog.js';
import {createGame,logMessage} from '../docs/engine.js';
assert.equal(getLocale(),'en');
for(const [key,row] of Object.entries(messages)){
 assert(row.en?.trim(),key);assert(row['zh-Hant']?.trim(),key);
 const placeholders=value=>[...value.matchAll(/\{(\w+)\}/g)].map(m=>m[1]).sort();
 assert.deepEqual(placeholders(row.en),placeholders(row['zh-Hant']),key);
}
const html=readFileSync(new URL('../docs/index.html',import.meta.url),'utf8');for(const m of html.matchAll(/data-i18n="([^"]+)"/g))assert(messages[m[1]],m[1]);
assert(PROMPTS.length>=10);assert.equal(new Set(PROMPTS.map(p=>p.id)).size,PROMPTS.length);
for(const p of PROMPTS)assert(messages['prompt.'+p.id]);for(const k in TOOLS)for(const prefix of ['tool.','desc.'])assert(messages[prefix+k]);
for(let i=0;i<LESSONS.length;i++)for(const suffix of ['title','text','q','a0','a1','why'])assert(messages[`lesson.${i}.${suffix}`]);
for(const order of ORDERS)assert(messages['order.'+order.id]);
const config=defaultConfig(),g=createGame(config);g.advance(45);const before=structuredClone(g.s),english=g.s.logs.map(logMessage),fee=inputFee(config);
setLocale('zh-Hant');assert.deepEqual(g.s,before);assert.equal(inputFee(config),fee);assert(g.s.logs.map(logMessage).some(s=>s.includes('草莓')));
setLocale('en');assert.deepEqual(g.s.logs.map(logMessage),english);
const vague={...config,prompts:[]};assert.notDeepEqual(interpretOrder(ORDERS[4],vague).items,ORDERS[4].want);
assert.deepEqual(interpretOrder(ORDERS[4],config).items,ORDERS[4].want);
assert(inputFee({...config,prompts:PROMPTS.map(p=>p.id)})>inputFee(vague));
assert.deepEqual(makeOrders(7),makeOrders(7));assert.notDeepEqual(makeOrders(7),makeOrders(8));
console.log(`Passed: ${Object.keys(messages).length} bilingual messages, authored orders, prompt rules, input fees and live log/state preservation.`);
