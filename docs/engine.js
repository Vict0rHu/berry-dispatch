import {t} from './i18n.js';
import {FRUITS,FRUIT_COST,GIFT_FEE,PENALTIES,EXTRA_FRUIT,MODELS,TOOLS,ORDERS,defaultConfig,makeOrders,interpretOrder,evaluateDelivery,inputFee,basketText} from './catalog.js';
export const money=cents=>(cents<0?'−':'')+'$'+(Math.abs(cents)/100).toFixed(2);
export function createGame(configuration=defaultConfig(),onEvent=()=>{},options={}){
 const config=structuredClone(configuration),orders=makeOrders(config.seed,config.scenario);
 const s={time:0,duration:180,stock:{strawberry:6,mango:6,banana:6},lastShipment:{strawberry:6,mango:6,banana:6},nextRestock:28,nextArrival:14,arrivals:0,queue:[],customers:[],activeId:null,plan:null,lastPlan:null,phase:'idle',basket:{strawberry:0,mango:0,banana:0},wrap:null,pending:null,known:null,checked:false,asked:false,repeated:false,distracted:false,toolConfused:false,failures:0,completed:0,wrong:0,missed:0,extras:0,calls:0,decisions:0,replans:0,skillSteps:0,revenue:0,cost:0,modelCost:0,inputCost:0,toolCost:0,materialCost:0,penaltyCost:0,logs:[],receipts:[],ended:false,blocked:false,blockedReason:null,reason:'',lastResult:null,observation:null};
 let accumulator=0;
 const emit=(type,data={})=>onEvent({type,time:s.time,...data});
 function log(key,params={},fee=0,kind='info'){const entry={time:s.time,key,params,fee,kind};s.logs.push(entry);if(['event.stock','event.oldstock','event.sales','event.weather','event.music','event.clarified','event.waited','event.stockout','event.picked','event.packed'].includes(key))s.observation=entry;if(s.logs.length>180)s.logs.shift();emit('log',entry)}
 function spend(fee,category){if(s.cost+fee>10000+s.revenue){finish('budget');return false}s.cost+=fee;s[category]+=fee;return true}
 // Consequences are charged once when the customer leaves, even if cash is low.
 function penalty(id,missed=false){const fee=PENALTIES[missed?'missed':'wrong'];s.cost+=fee;s.penaltyCost+=fee;log(missed?'event.missedPenalty':'event.wrongPenalty',{id},fee,'error');return fee}
 function active(){return s.customers.find(c=>c.id===s.activeId)}
 function addCustomer(initial=false){
  const spec=options.order||orders[s.arrivals%orders.length];
  const id=++s.arrivals,full=s.queue.length>=4;
  const customer={id,template:spec.id,order:structuredClone(spec),status:full?'leaving':'queuing',mood:full?'sad':'neutral',x:initial?635:1050,y:initial?500:590,arrived:s.time,leaveAt:full?s.time:null,deadline:s.time+110};
  s.customers.push(customer);
  if(full){s.missed++;log('event.full',{id},0,'error');penalty(id,true)}else{s.queue.push(id);if(!initial)log('event.arrived',{id})}
 }
 addCustomer(true);
 function finish(reason='early'){if(s.ended)return;s.ended=true;s.pending=null;s.reason=reason;emit('finish',{reason})}
 function depart(ok,reason){
  const customer=active();if(!customer)return;
  const paid=customer.order.wrap==='gift'?2800:2000;
  if(ok){s.revenue+=paid;s.completed++;if(reason==='extras')s.extras++;log('event.paid',{id:customer.id,amount:money(paid),reason:tResult(reason)},0,'success')}
  else {if(reason==='patience')s.missed++;else s.wrong++;log('event.rejected',{id:customer.id,reason:tResult(reason)},0,'error')}
  const charged=ok?0:penalty(customer.id,reason==='patience');
  customer.status='leaving';customer.mood=ok?'happy':'angry';customer.leaveAt=s.time;
  s.receipts.push({id:customer.id,template:customer.template,ok,reason,paid:ok?paid:0,penalty:charged,items:{...s.basket},wrap:s.wrap,time:s.time});
  s.queue=s.queue.filter(id=>id!==customer.id);s.activeId=null;s.lastPlan=s.plan;s.plan=null;s.pending=null;s.phase='idle';s.basket={strawberry:0,mango:0,banana:0};s.wrap=null;
  s.lastResult={ok,reason,time:s.time,income:ok?paid:0,penalty:charged};emit('customer_left',{id:customer.id,ok,reason,income:ok?paid:0});
 }
 function tResult(reason){return {key:'result.'+reason}}
 function block(tool){s.blocked=true;s.blockedReason=tool;log('event.permission',{tool},0,'error');emit('blocked',{tool})}
 function decision(tool,initial=false,replan=false){
  if(config.execution==='script'){if(initial)publishPlan();else startTool(tool);return}
  const model=MODELS[config.model],input=inputFee(config);
  if(!spend(model.fee,'modelCost')||!spend(input,'inputCost'))return;
  s.decisions++;if(replan)s.replans++;
  log(replan?'event.replan':'event.decision',{tool:initial?'plan':tool,model:config.model},model.fee+input,'think');
  s.pending={kind:initial?'plan':'decision',tool,left:model.delay,total:model.delay,order:s.activeId};emit('decision',{tool:initial?'plan':tool});
 }
 function plannedActions(order){
  if(config.execution==='script')return ['check','take','pack','deliver'];
  const has=id=>config.prompts.includes(id),actions=[];
  if((has('ask')||has('verify'))&&order.cue!=='simple'&&config.tools.ask)actions.push('ask');
  if(config.model==='mini'&&!has('explicit')){
   if(config.tools.weather&&has('careful'))actions.push('weather');
   else if(config.tools.music&&has('queue'))actions.push('music');
  }
  if(!has('speed')&&!has('minimal')){actions.push(config.model==='mini'&&!has('explicit')&&config.tools.look?'look':'check');if(has('repeat'))actions.push('check')}
  return [...actions,'take','pack','deliver'];
 }
 function publishPlan(){
  const customer=active();if(!customer)return;
  s.plan=interpretOrder(customer.order,config);s.plan.actions=plannedActions(customer.order);s.observation=null;s.lastPlan=s.plan;s.phase='planned';
  s.known=null;s.checked=false;s.asked=false;s.repeated=false;s.distracted=false;s.toolConfused=false;
  log('event.plan',{items:{...s.plan.items},wrap:s.plan.wrap,issues:s.plan.issues.join(',')},0,'plan');
  s.pending={kind:'review',left:1.8,total:1.8,order:s.activeId};emit('plan',{plan:s.plan});
 }
 function requestTool(tool,replan=false){
  if(options.manual){startTool(tool);return}
  const scripted=config.execution==='script'||(config.execution==='hybrid'&&['take','pack','deliver'].includes(tool)&&!replan);
  if(scripted){s.skillSteps+=config.execution==='script'?0:1;startTool(tool,true)}else decision(tool,false,replan);
 }
 function choose(){
  if(!s.plan||s.pending||s.blocked||options.planningOnly||options.manual)return;
  const has=id=>config.execution==='script'?['explicit','corrections','stockout'].includes(id):config.prompts.includes(id),customer=active();if(!customer)return;
  if(s.phase==='planned'){
   if(!s.asked&&(has('ask')||has('verify'))&&customer.order.cue!=='simple'&&config.tools.ask){requestTool('ask');return}
   if(!s.distracted&&config.tools.weather&&has('careful')&&config.model==='mini'&&!has('explicit')){s.distracted=true;requestTool('weather');return}
   if(!s.distracted&&config.tools.music&&has('queue')&&config.model==='mini'&&!has('explicit')){s.distracted=true;requestTool('music');return}
   if(!s.checked&&!has('speed')&&!has('minimal')){
    if(config.model==='mini'&&!has('explicit')&&config.tools.look){s.toolConfused=true;requestTool('look');return}
    requestTool('check');return;
   }
   if(has('repeat')&&s.checked&&!s.repeated){s.repeated=true;requestTool('check');return}
   if(s.known&&FRUITS.some(k=>s.known[k]<s.plan.items[k])){
    if(has('stockout')||has('adapt')||config.model!=='mini'){requestTool('wait',true);return}
   }
   requestTool('take');return;
  }
  if(s.phase==='carrying'){requestTool('pack');return}
  if(s.phase==='packed'){requestTool('deliver');return}
 }
 function startTool(tool,scripted=false){
  if(!TOOLS[tool]||s.ended||!active())return false;
  if(!config.tools[tool]){block(tool);return false}
  if(tool==='pack'&&s.phase!=='carrying'||tool==='deliver'&&s.phase!=='packed'){log('event.precondition',{tool},0,'error');s.failures++;return false}
  let fee=TOOLS[tool].fee;
  if(tool==='pack'&&s.plan.wrap==='gift')fee=GIFT_FEE;
  if(!spend(fee,'toolCost'))return false;
  const duration=tool==='wait'?Math.max(.2,s.nextRestock-s.time+.15):TOOLS[tool].duration;
  s.calls++;log('event.tool',{tool,scripted},fee,scripted?'skill':'tool');
  s.pending={kind:'tool',tool,left:duration,total:duration,order:s.activeId,scripted};emit('tool_start',{tool,duration,scripted});return true;
 }
 function completeTool(tool){
  if(!active()||!s.plan)return;
  if(tool==='check'){s.known={...s.stock};s.checked=true;log('event.stock',{items:{...s.known}})}
  if(tool==='look'){s.known={...s.lastShipment};s.checked=true;log('event.oldstock',{items:{...s.known}},0,'warning')}
  if(tool==='sales')log('event.sales',{n:s.completed});
  if(tool==='weather')log('event.weather');
  if(tool==='music')log('event.music');
  if(tool==='ask'){
   // This authored clarification is a tool result, not access to a private answer key.
   const order=active().order,extra=config.prompts.includes('generous'),pretty=config.prompts.includes('pretty');
   s.plan.items={...order.want};s.plan.wrap=pretty?'gift':order.wrap;
   if(extra)s.plan.items[FRUITS.find(k=>order.want[k]>0)]+=EXTRA_FRUIT;
   s.plan.issues=s.plan.issues.filter(k=>['extra','upgrade'].includes(k));s.plan.verified=true;s.asked=true;
   log('event.clarified',{items:{...s.plan.items},wrap:s.plan.wrap},0,'success');
  }
  if(tool==='wait'){s.known=null;s.checked=false;log('event.waited')}
  if(tool==='take'){
   if(FRUITS.some(k=>s.stock[k]<s.plan.items[k])){
    s.failures++;s.known={...s.stock};log('event.stockout',{},0,'error');emit('tool_result',{tool,ok:false});
    if(config.execution==='script'||config.prompts.includes('stockout')||config.prompts.includes('adapt')||config.model!=='mini')requestTool('wait',true);
    else {s.blocked=true;s.blockedReason='stockout';emit('blocked',{tool:'stockout'})}
    return;
   }
   const materials=FRUITS.reduce((n,k)=>n+s.plan.items[k]*FRUIT_COST[k],0);
   if(!spend(materials,'materialCost'))return;
   for(const fruit of FRUITS){s.stock[fruit]-=s.plan.items[fruit];s.basket[fruit]=s.plan.items[fruit]}
   s.phase='carrying';log('event.picked',{items:{...s.basket}},materials,'success');
  }
  if(tool==='pack'){s.wrap=s.plan.wrap;s.phase='packed';log('event.packed',{wrap:s.wrap},0,'success')}
  if(tool==='deliver'){
   const result=evaluateDelivery(active().order,s.basket,s.wrap);depart(result.ok,result.reason);return;
  }
  emit('tool_result',{tool,ok:true});
 }
 function step(){
  if(s.ended||s.blocked)return;
  if(s.cost>10000+s.revenue){finish('budget');return}
  s.time=Math.min(s.duration,Math.round((s.time+.05)*1e6)/1e6);
  while(s.time>=s.nextRestock){for(const k of FRUITS)s.stock[k]=Math.min(18,s.stock[k]+6);s.lastShipment={strawberry:6,mango:6,banana:6};s.nextRestock+=28;log('event.restock');emit('restock')}
  if(!options.demo&&s.time>=s.nextArrival){addCustomer();s.nextArrival+=17}
  for(const c of s.customers){
   const index=s.queue.indexOf(c.id),target=c.status==='leaving'?{x:1070,y:580}:{x:635+Math.max(0,index)*68,y:500+Math.max(0,index)*20};
   const dx=target.x-c.x,dy=target.y-c.y,d=Math.hypot(dx,dy),n=Math.min(d,c.status==='leaving'&&c.mood==='angry'?9:6);if(d){c.x+=dx/d*n;c.y+=dy/d*n}
   if(index>0&&s.time>=c.deadline){s.queue.splice(index,1);c.status='leaving';c.mood='angry';c.leaveAt=s.time;s.missed++;log('event.queueLeft',{id:c.id},0,'error');penalty(c.id,true)}
  }
  s.customers=s.customers.filter(c=>c.status!=='leaving'||s.time-c.leaveAt<6);
  if(s.time>=s.duration){finish('time');return}
  if(s.activeId&&s.time>=active()?.deadline){depart(false,'patience');return}
  if(!s.activeId&&s.queue.length){const c=s.customers.find(c=>c.id===s.queue[0]);if(c&&Math.hypot(c.x-635,c.y-500)<6){s.activeId=c.id;c.status='serving';c.deadline=s.time+65;decision('plan',true);return}}
  if(s.pending){const p=s.pending;p.left-=.05;if(p.left<=1e-8){s.pending=null;if(p.order!==s.activeId)return;if(p.kind==='plan')publishPlan();else if(p.kind==='decision')startTool(p.tool);else if(p.kind==='tool')completeTool(p.tool)}}
  else choose();
 }
 function advance(delta){if(!Number.isFinite(delta)||delta<0)throw new Error('Invalid elapsed time');accumulator+=delta;while(accumulator+1e-9>=.05&&!s.ended&&!s.blocked){accumulator-=.05;step()}return s}
 function manual(tool){if(!options.manual||s.pending||s.ended)return false;return startTool(tool)}
 return {s,config,advance,finish,manual,active};
}
export function createDemo(kind,onEvent=()=>{}){
 const config=defaultConfig();config.skill=kind==='skill';
 if(kind==='cost')config.prompts.push('generous','pretty');
 const game=createGame(config,onEvent,{demo:true,manual:!!TOOLS[kind],planningOnly:kind==='llm',order:kind==='prompt'?ORDERS[4]:ORDERS[0]});
 if(TOOLS[kind]){
  game.s.activeId=game.s.customers[0].id;game.s.customers[0].status='serving';
  game.s.plan=interpretOrder(ORDERS[0],config);game.s.phase='planned';
  if(kind==='pack'||kind==='deliver'){game.s.basket={...ORDERS[0].want};game.s.phase=kind==='pack'?'carrying':'packed';if(kind==='deliver')game.s.wrap='plain'}
  if(kind==='wait'){game.s.time=24;game.s.stock={strawberry:0,mango:0,banana:0}}
 }
 return game;
}
export function compareModels(configuration,readingChallenge=false){
 return Object.keys(MODELS).map(model=>{
  const config=structuredClone(readingChallenge?{...defaultConfig(),seed:configuration.seed,prompts:['stockout']}:configuration);
  config.model=model;
  const game=createGame(config);game.advance(181);
  return {model,config,state:game.s};
 });
}
export function logMessage(log){
 const p={...log.params};
 if(p.tool)p.tool=p.tool==='plan'?t('plan'):t('tool.'+p.tool);
 if(p.model)p.model=t('model.'+p.model);
 if(p.wrap)p.wrap=t('wrap.'+p.wrap);
 if(p.reason?.key)p.reason=t(p.reason.key);
 if(typeof p.items==='object')p.items=basketText(p.items);
 return t(log.key,p);
}
