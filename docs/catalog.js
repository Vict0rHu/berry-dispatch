import {t} from './i18n.js';
export const FRUITS=['strawberry','mango','banana'];
export const FRUIT_COST={strawberry:200,mango:320,banana:120};
export const GIFT_FEE=600;
export const PENALTIES={wrong:800,missed:400};
export const EXTRA_FRUIT=2;
export const EMOJI={strawberry:'🍓',mango:'🥭',banana:'🍌'};
export const MODELS={mini:{fee:40,delay:.8},mid:{fee:120,delay:1.2},large:{fee:280,delay:1.7}};
export const PROMPTS=[
 ['speed',12],['careful',15],['budget',14],['queue',16],['look',15],['adapt',17],
 ['pretty',13],['minimal',16],['generous',18],['habit',14],['ask',20],['repeat',22],
 ['explicit',40],['corrections',36],['stockout',42],['verify',38]
].map(([id,units])=>({id,units}));
export const TOOLS={
 check:{fee:20,duration:1.1,at:'stock'},take:{fee:60,duration:3.6,at:'stock'},
 pack:{fee:35,duration:3.4,at:'pack'},deliver:{fee:30,duration:3.1,at:'counter'},
 wait:{fee:0,duration:0,at:'idle'},ask:{fee:25,duration:1.4,at:'counter'},
 sales:{fee:10,duration:1,at:'desk'},look:{fee:10,duration:1,at:'desk'},
 weather:{fee:10,duration:1,at:'desk'},music:{fee:15,duration:1.5,at:'idle'}
};
export const CORE_TOOLS=['check','take','pack','deliver','wait','ask'];
export const LESSONS=[
 {id:'llm',demos:['llm'],correct:1},
 {id:'tools',demos:['check','take','pack','deliver'],correct:0},
 {id:'agent',demos:['agent','wait'],correct:1},
 {id:'prompt',demos:['prompt'],correct:0},
 {id:'skill',demos:['skill'],correct:1},
 {id:'cost',demos:['cost'],correct:0}
];
const basket=(strawberry=0,mango=0,banana=0)=>({strawberry,mango,banana});
// Dialogue is authored together with meaning. No rendered text is parsed by an LLM.
// The simulated reader handles cues according to explicit, inspectable game rules.
export const ORDERS=[
 {id:0,want:basket(2),wrap:'plain',cue:'simple'},
 {id:1,want:basket(0,2),wrap:'gift',cue:'simple'},
 {id:2,want:basket(0,0,3),wrap:'plain',cue:'simple'},
 {id:3,want:basket(0,2,1),wrap:'plain',cue:'fluff',draft:basket(2)},
 {id:4,want:basket(0,0,2),wrap:'plain',cue:'correction',draft:basket(0,2)},
 {id:5,want:basket(1,1,0),wrap:'gift',cue:'fluff',draft:basket(0,0,2)},
 {id:6,want:basket(2,0,1),wrap:'plain',cue:'simple'},
 {id:7,want:basket(0,1,2),wrap:'gift',cue:'correction',draft:basket(2)},
 {id:8,want:basket(0,0,2),wrap:'plain',cue:'negation',draft:basket(0,2)},
 {id:9,want:basket(1,1,1),wrap:'gift',cue:'simple'},
 {id:10,want:basket(3),wrap:'plain',cue:'correction',draft:basket(1)},
 {id:11,want:basket(0,2),wrap:'plain',cue:'fluff',draft:basket(0,0,3)}
];
export function basketText(items){return FRUITS.filter(k=>items[k]>0).map(k=>`${EMOJI[k]} ${t('fruit.'+k)} ×${items[k]}`).join(' · ')||t('empty')}
export function promptUnits(config){return PROMPTS.filter(p=>config.prompts.includes(p.id)).reduce((n,p)=>n+p.units,0)}
export function inputFee(config){return Math.ceil((32+promptUnits(config)+Object.values(config.tools).filter(Boolean).length*8)/40)}
export function makeOrders(seed=7,scenario='mixed'){
 let x=Math.abs(Number(seed)||7)>>>0;
 const shuffled=ORDERS.slice(3).map(o=>({...o}));
 for(let i=shuffled.length-1;i>0;i--){x=(1664525*x+1013904223)>>>0;const j=x%(i+1);[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]]}
 return scenario==='routine'?Array.from({length:18},()=>({...ORDERS[0]})):[...ORDERS.slice(0,3),...shuffled,...ORDERS.slice(0,6)];
}
export function defaultConfig(){return {model:'mini',execution:'agent',skill:false,seed:7,scenario:'mixed',prompts:['explicit','corrections','stockout'],tools:Object.fromEntries(Object.keys(TOOLS).map(k=>[k,CORE_TOOLS.includes(k)])),recipe:{fruit:'strawberry',quantity:2,wrap:'plain'}}}
export function interpretOrder(order,config){
 const has=id=>config.prompts.includes(id),issues=[];
 let items={...order.want},wrap=order.wrap;
 if(config.execution==='script')return {items:{strawberry:0,mango:0,banana:0,[config.recipe.fruit]:Number(config.recipe.quantity)},wrap:config.recipe.wrap,issues:['recipe'],verified:false};
 const strong=config.model==='large',mid=config.model==='mid';
 if(order.cue==='fluff'&&!strong&&!mid&&!has('explicit')&&!has('look')){items={...order.draft};issues.push('fluff')}
 if((order.cue==='correction'||order.cue==='negation')&&!strong&&!has('corrections')&&!(mid&&order.cue==='correction')){items={...order.draft};issues.push(order.cue)}
 if(has('habit')&&!has('explicit')&&!strong){items={...ORDERS[0].want};wrap='plain';issues.push('habit')}
 // These two choices add cost, not automatic customer rejection.
 if(has('generous')){const fruit=FRUITS.find(k=>items[k]>0)||'strawberry';items[fruit]+=EXTRA_FRUIT;issues.push('extra')}
 if(has('pretty')&&wrap==='plain'){wrap='gift';issues.push('upgrade')}
 if(has('budget')&&wrap==='gift'&&!has('explicit')&&!strong){wrap='plain';issues.push('downgrade')}
 return {items,wrap,issues,verified:false};
}
export function evaluateDelivery(order,items,wrap){
 const missing=FRUITS.filter(k=>(items[k]||0)<order.want[k]);
 if(missing.length)return {ok:false,reason:'missing'};
 if(order.wrap==='gift'&&wrap!=='gift')return {ok:false,reason:'wrapping'};
 const extra=FRUITS.some(k=>(items[k]||0)>order.want[k]);
 return {ok:true,reason:extra||wrap!==order.wrap?'extras':'correct'};
}
