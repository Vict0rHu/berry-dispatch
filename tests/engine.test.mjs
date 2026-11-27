import assert from 'node:assert/strict';
import {createGame,createDemo} from '../docs/engine.js';
import {defaultConfig,ORDERS,evaluateDelivery,FRUITS} from '../docs/catalog.js';
const run=cfg=>{const g=createGame(cfg);g.advance(181);return g.s};
const cfg=defaultConfig(),base=run(cfg),hybrid=run({...cfg,execution:'hybrid'});
assert.equal(base.completed,10);assert.equal(base.wrong,0);assert(base.revenue>base.cost);
assert.equal(hybrid.wrong,0);assert(hybrid.decisions<base.decisions);assert(hybrid.skillSteps>0);assert(hybrid.revenue-hybrid.cost>base.revenue-base.cost);
for(const state of [base,hybrid])assert.equal(state.cost,state.modelCost+state.inputCost+state.toolCost+state.materialCost);
const fixed=run({...cfg,execution:'script',scenario:'routine'}),routineAgent=run({...cfg,scenario:'routine'});
assert.equal(fixed.decisions,0);assert.equal(fixed.wrong,0);assert(fixed.revenue-fixed.cost>routineAgent.revenue-routineAgent.cost);
const pieces=createGame(cfg);for(let i=0;i<18000;i++)pieces.advance(.01);assert.deepEqual(pieces.s,base);
// Correct minimum quantities are required; extras and upgrades are accepted.
assert.deepEqual(evaluateDelivery(ORDERS[0],{strawberry:3,mango:1,banana:2},'gift'),{ok:true,reason:'extras'});
assert(!evaluateDelivery(ORDERS[1],{mango:2},'plain').ok);
assert(!evaluateDelivery(ORDERS[0],{mango:3},'gift').ok);
function oneOrder(config,order=ORDERS[0]){const g=createGame(config,()=>{},{demo:true,order});while(!g.s.receipts.length&&!g.s.ended&&!g.s.blocked)g.advance(.05);return g}
const normal=oneOrder(cfg),extra=oneOrder({...cfg,prompts:[...cfg.prompts,'pretty','generous']});
assert.equal(extra.s.revenue,normal.s.revenue);assert.equal(extra.s.completed,1);assert.equal(extra.s.wrong,0);assert(extra.s.revenue>extra.s.cost);
assert.equal(extra.s.materialCost-normal.s.materialCost,50);assert.equal(extra.s.toolCost-normal.s.toolCost,145);
const bad=oneOrder({...cfg,prompts:[]},ORDERS[3]);assert.equal(bad.s.wrong,1);assert.equal(bad.s.revenue,0);assert(bad.s.cost>0);assert(bad.s.customers.some(c=>c.status==='leaving'&&c.mood==='angry'));
for(const model of ['mini','mid','large']){const blocked=oneOrder({...cfg,model,tools:{...cfg.tools,take:false}});assert(blocked.s.blocked);assert.equal(blocked.s.blockedReason,'take');assert.equal(blocked.s.materialCost,0);assert.equal(blocked.s.revenue,0)}
// People are simulation entities: they enter FIFO, move, and leave after service.
const queue=createGame(cfg);queue.advance(14.1);assert(queue.s.customers.some(c=>c.id===2&&c.status==='queuing'));const x=queue.s.customers.find(c=>c.id===2).x;queue.advance(1);assert(queue.s.customers.find(c=>c.id===2).x<x);queue.advance(165);
assert.deepEqual(queue.s.receipts.map(r=>r.id),[...queue.s.receipts.map(r=>r.id)].sort((a,b)=>a-b));
assert.equal(new Set(queue.s.queue).size,queue.s.queue.length);assert(queue.s.queue.every(id=>queue.s.customers.some(c=>c.id===id&&c.status!=='leaving')));
const wait=createDemo('wait');wait.manual('wait');wait.advance(3.95);assert.equal(wait.s.stock.strawberry,0);wait.advance(.3);assert.equal(wait.s.stock.strawberry,6);assert.equal(wait.s.calls,1);
const llm=createDemo('llm');llm.advance(8);assert(llm.s.plan);assert.equal(llm.s.calls,0);assert.equal(llm.s.decisions,1);assert.equal(llm.s.completed,0);assert.equal(llm.s.stock.strawberry,6);
for(const fruit of FRUITS)assert(base.stock[fruit]>=0&&base.stock[fruit]<=18);
console.log('Passed: real FIFO entities, deterministic timing, fulfillment, extras/upgrades, all cost categories, permissions, restocking, model-only planning and scripted Skills.');
console.log(JSON.stringify({agent:{paid:base.completed,decisions:base.decisions,profit:base.revenue-base.cost},hybrid:{paid:hybrid.completed,decisions:hybrid.decisions,profit:hybrid.revenue-hybrid.cost},fixedRoutine:{paid:fixed.completed,decisions:fixed.decisions,profit:fixed.revenue-fixed.cost}}));
