import assert from 'node:assert/strict';
import {createGame,createDemo,compareModels} from '../docs/engine.js';
import {defaultConfig,ORDERS,evaluateDelivery,interpretOrder,FRUITS} from '../docs/catalog.js';
const run=cfg=>{const g=createGame(cfg);g.advance(181);return g.s};
const cfg=defaultConfig(),base=run(cfg),hybrid=run({...cfg,execution:'hybrid'});
assert.equal(base.completed,10);assert.equal(base.wrong,0);assert(base.revenue>base.cost);
assert.equal(hybrid.wrong,0);assert(hybrid.decisions<base.decisions);assert(hybrid.skillSteps>0);assert(hybrid.revenue-hybrid.cost>base.revenue-base.cost);
for(const state of [base,hybrid])assert.equal(state.cost,state.modelCost+state.inputCost+state.toolCost+state.materialCost+state.penaltyCost);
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
assert.equal(extra.s.materialCost-normal.s.materialCost,400);assert.equal(extra.s.toolCost-normal.s.toolCost,565);
assert(normal.s.revenue-normal.s.cost-(extra.s.revenue-extra.s.cost)>=965);
const bad=oneOrder({...cfg,prompts:[]},ORDERS[3]);assert.equal(bad.s.wrong,1);assert.equal(bad.s.revenue,0);assert(bad.s.cost>0);assert(bad.s.customers.some(c=>c.status==='leaving'&&c.mood==='angry'));
assert.equal(bad.s.penaltyCost,800);assert.equal(bad.s.receipts[0].penalty,800);
bad.advance(5);assert.equal(bad.s.penaltyCost,800);assert.equal(bad.s.logs.filter(l=>l.key==='event.wrongPenalty').length,1);
// Reading levels are deterministic. One generic card no longer fixes every Mini cue.
const focused={...cfg,prompts:['explicit']};
assert.deepEqual(interpretOrder(ORDERS[3],focused).items,ORDERS[3].want);
assert.notDeepEqual(interpretOrder(ORDERS[4],focused).items,ORDERS[4].want);
assert.deepEqual(interpretOrder(ORDERS[4],{...focused,model:'mid'}).items,ORDERS[4].want);
assert.notDeepEqual(interpretOrder(ORDERS[8],{...focused,model:'mid'}).items,ORDERS[8].want);
assert.deepEqual(interpretOrder(ORDERS[8],{...focused,model:'large'}).items,ORDERS[8].want);
assert.deepEqual(interpretOrder(ORDERS[8],cfg).items,ORDERS[8].want);
const cheapMid=oneOrder({...cfg,model:'mid',prompts:['budget']},ORDERS[1]);assert.equal(cheapMid.s.wrong,1);assert.equal(cheapMid.s.penaltyCost,800);
const protectedLarge=oneOrder({...cfg,model:'large',prompts:['budget','habit']},ORDERS[1]);assert.equal(protectedLarge.s.completed,1);assert.equal(protectedLarge.s.wrap,null);assert.equal(protectedLarge.s.receipts[0].wrap,'gift');
const clarified=oneOrder({...cfg,prompts:['verify']},ORDERS[8]);assert.equal(clarified.s.completed,1);assert.equal(clarified.s.wrong,0);assert(clarified.s.logs.some(l=>l.key==='event.clarified'));
const costlyLarge=oneOrder({...cfg,model:'large',prompts:['generous','pretty']});assert.equal(costlyLarge.s.revenue,normal.s.revenue);assert.equal(costlyLarge.s.wrong,0);assert(costlyLarge.s.cost>costlyLarge.s.revenue);
const original=structuredClone(cfg),challenge=compareModels(cfg,true),guided=compareModels(cfg);
assert.deepEqual(cfg,original);assert(challenge[0].state.wrong>challenge[1].state.wrong);assert(challenge[1].state.wrong>challenge[2].state.wrong);
assert(challenge[0].state.revenue<challenge[0].state.cost);assert.equal(challenge[2].state.wrong,0);
assert(guided[0].state.revenue-guided[0].state.cost>guided[2].state.revenue-guided[2].state.cost);
const largeSkill=run({...cfg,model:'large',execution:'hybrid'});assert(largeSkill.revenue>largeSkill.cost);assert.equal(largeSkill.wrong,0);
const waste=run({...cfg,prompts:[...cfg.prompts,'pretty','generous']});assert.equal(waste.wrong,0);assert(base.revenue-base.cost-(waste.revenue-waste.cost)>7500);
// Lost customers are charged once whether the active order times out or the queue fills.
const timeout=createGame(cfg,()=>{},{demo:true,planningOnly:true});timeout.advance(66);
assert.equal(timeout.s.wrong,0);assert.equal(timeout.s.missed,1);assert.equal(timeout.s.penaltyCost,400);assert.equal(timeout.s.receipts[0].reason,'patience');
const crowded=createGame(cfg,()=>{},{planningOnly:true});crowded.advance(180);
const lost=crowded.s.logs.filter(l=>l.key==='event.missedPenalty');assert(crowded.s.logs.some(l=>l.key==='event.full'));assert(crowded.s.logs.some(l=>l.key==='event.queueLeft'));
assert.equal(lost.length,crowded.s.missed);assert.equal(new Set(lost.map(l=>l.params.id)).size,lost.length);assert.equal(crowded.s.penaltyCost,crowded.s.missed*400);
for(const state of [bad.s,waste,crowded.s,...challenge.map(r=>r.state)])assert.equal(state.cost,state.modelCost+state.inputCost+state.toolCost+state.materialCost+state.penaltyCost);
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
