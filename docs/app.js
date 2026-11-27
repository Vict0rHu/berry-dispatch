import {t,getLocale,setLocale,applyLanguage} from './i18n.js';
import {FRUITS,EMOJI,MODELS,PROMPTS,TOOLS,CORE_TOOLS,LESSONS,GIFT_FEE,defaultConfig,basketText,promptUnits,inputFee} from './catalog.js';
import {createGame,createDemo,compareModels,money,logMessage} from './engine.js';
import {allKnowledgePassed,assessmentConfig,passedAssessment} from './course.js';
import {World} from './world.js';
const $=selector=>document.querySelector(selector),$$=selector=>[...document.querySelectorAll(selector)];
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
const save=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value))}catch{}};
// Keep earlier course records intact; this curriculum teaches new concepts.
let learned=read('berry-v2-lessons',{passed:[],demoed:[]});
if(!Array.isArray(learned.passed)||!Array.isArray(learned.demoed))learned={passed:[],demoed:[]};
let config=defaultConfig(),game,running=false,started=false,mode='home',demo=null,speed=1,lesson=0,modalView=null,last=performance.now(),uiElapsed=0;
const modal=$('#modal'),world=new World($('#world'),$('#customerBubble'));
function notify(key){notify.key=key;$('#toast').textContent=t(key);$('#toast').classList.add('show');clearTimeout(notify.timer);notify.timer=setTimeout(()=>$('#toast').classList.remove('show'),3500)}
function activeGame(){return demo?.game||game}
function event(e){
 world.event(e);
 if(e.type==='blocked'&&!demo){running=false;renderConfig();notify('notice.blocked')}
 if(e.type==='finish'&&!demo){running=false;renderConfig();showResults()}
 if(['log','plan','tool_result','customer_left'].includes(e.type))renderHUD();
}
function resetGame(){running=false;started=false;game=createGame(config,event);world.reset();world.update(0,game.s,false);renderConfig();renderHUD()}
function setMode(next){mode=next;$('#homeScreen').hidden=next!=='home';$('#gameScreen').hidden=next==='home';$('#routeBar').hidden=next==='home';document.body.dataset.mode=next;renderRoute();world.resize()}
function pause(){running=false;renderConfig();renderHUD()}
function changed(){if(demo)return;resetGame();notify('notice.restart')}
function renderRoute(){
 $('#routeLabel').textContent=t(mode==='assessment'?'nav.assessment':mode==='learn'?'nav.learn':'nav.free');
 $('#routeMap').hidden=mode==='free';$('#demoBanner').hidden=!demo;
 $('#assessmentBrief').hidden=mode!=='assessment'||!!demo;
 if(demo)$('#demoLabel').textContent=t('demo.banner',{name:demoName(demo.kind)});
}
function renderConfig(){
 const view=demo?.game.config||config,locked=running||!!demo;
 $('#modelChoices').innerHTML=Object.entries(MODELS).map(([id,spec])=>`<button class="model-card ${view.model===id?'selected':''}" data-model="${id}" aria-pressed="${view.model===id}" ${locked||view.execution==='script'?'disabled':''}><span>${id==='mini'?'▰':id==='mid'?'✦':'✺'}</span><strong>${t('model.'+id)}</strong><small class="model-tag">${t('model.tag.'+id)}</small><small>${t('model.fee',{amount:money(spec.fee)})}</small></button>`).join('');
 $('#modelProfile').textContent=t(view.execution==='script'?'script.note':'model.profile.'+view.model);
 $('#modelCompare').disabled=!!demo||view.execution==='script';
 $$('[data-model]').forEach(button=>button.onclick=()=>{config.model=button.dataset.model;changed()});
 $('#executionSelect').value=view.execution;$('#scenarioSelect').value=view.scenario;$('#seedInput').value=view.seed;
 $('#recipeSettings').hidden=view.execution!=='script';$('#skillExplanation').hidden=view.execution!=='hybrid';
 $('#recipeFruit').value=view.recipe.fruit;$('#recipeQuantity').value=String(view.recipe.quantity);$('#recipeWrap').value=view.recipe.wrap;
 for(const id of ['executionSelect','scenarioSelect','seedInput','recipeFruit','recipeQuantity','recipeWrap'])$('#'+id).disabled=locked;
 const scroll=$('.config-scroll').scrollTop;
 $('#promptCards').innerHTML=PROMPTS.map((p,i)=>`<label class="prompt-card ${i>=12?'precise':''}"><input type="checkbox" data-prompt="${p.id}" ${view.prompts.includes(p.id)?'checked':''} ${locked||view.execution==='script'?'disabled':''}><span>${t('prompt.'+p.id)}</span></label>`).join('');
 $$('[data-prompt]').forEach(input=>input.onchange=()=>{config.prompts=config.prompts.filter(id=>id!==input.dataset.prompt);if(input.checked)config.prompts.push(input.dataset.prompt);changed()});
 $('#inputEstimate').textContent=t('prompt.cost',{n:view.prompts.length,units:promptUnits(view),fee:money(inputFee(view))});
 const has=id=>view.prompts.includes(id),risks=[];
 if(view.execution!=='script'){
  for(const id of ['generous','pretty','repeat'])if(has(id))risks.push('risk.'+id);
  if(view.model!=='large'&&!has('explicit'))for(const id of ['habit','budget'])if(has(id))risks.push('risk.'+id);
  const clarifies=(has('ask')||has('verify'))&&view.tools.ask;
  if(!clarifies&&view.model==='mini'&&!has('explicit')&&!has('look'))risks.push('risk.fluff');
  if(!clarifies&&view.model!=='large'&&!has('corrections'))risks.push('risk.'+(view.model==='mini'?'correction':'negation'));
  if(has('speed')||has('minimal'))risks.push('risk.skip');
 }
 $('#selectionImpact').innerHTML=risks.map(key=>`<p>${t(key)}</p>`).join('');$('#selectionImpact').hidden=!risks.length;
 $$('[data-preset]').forEach(button=>button.disabled=locked||view.execution==='script');
 $('#toolList').innerHTML=Object.entries(TOOLS).map(([id,spec])=>`<div class="tool-row"><label><input type="checkbox" data-tool="${id}" ${view.tools[id]?'checked':''} ${locked?'disabled':''}><span>${t('tool.'+id)}</span></label><small>${id==='pack'?money(spec.fee)+'–'+money(GIFT_FEE):money(spec.fee)}</small><button data-tool-info="${id}" aria-label="${t('tool.'+id)} ?" ${demo?'disabled':''}>?</button><button data-tool-demo="${id}" ${demo?'disabled':''}>${t('demo')}</button></div>`).join('');
 $$('[data-tool]').forEach(input=>input.onchange=()=>{config.tools[input.dataset.tool]=input.checked;changed()});
 $$('[data-tool-info]').forEach(button=>button.onclick=()=>showTool(button.dataset.toolInfo));
 $$('[data-tool-demo]').forEach(button=>button.onclick=()=>showTool(button.dataset.toolDemo));
 $('.config-scroll').scrollTop=scroll;
 $('#playBtn').disabled=!!demo||game.s.blocked;$('#stepBtn').disabled=!!demo||running||game.s.ended||game.s.blocked;
 $('#resetBtn').disabled=!!demo;$('#finishBtn').disabled=!!demo;
 for(const id of ['guideBtn','learnBtn','labBtn','ledgerBtn','rulesBtn','skillInfo'])$('#'+id).disabled=!!demo;
 renderRoute();
}
function renderHUD(){
 const current=activeGame();if(!current)return;const s=current.s,customer=current.active();
 for(const [id,amount]of [['profit',s.revenue-s.cost],['revenue',s.revenue],['cost',s.cost]])$('#'+id).textContent=money(amount);
 $('.profit-stat').classList.toggle('loss',s.revenue<s.cost);
 const left=Math.max(0,Math.ceil(s.duration-s.time));$('#clock').textContent=`${String(Math.floor(left/60)).padStart(2,'0')}:${String(left%60).padStart(2,'0')}`;
 const queued=customer||s.customers.find(c=>c.id===s.queue[0]);
 $('#orderId').textContent=queued?'#'+String(queued.id).padStart(3,'0'):'';
 $('#customerSpeech').textContent=queued?t('order.'+queued.template):t('noCustomer');
 $('#orderTimer').textContent=customer?Math.max(0,Math.ceil(customer.deadline-s.time))+'s':'';
 $('#stockReadout').innerHTML=FRUITS.map(k=>`<span>${EMOJI[k]} <b>${s.stock[k]}</b></span>`).join('');
 $('#restockReadout').textContent=t('world.next',{n:Math.max(0,Math.ceil(s.nextRestock-s.time))});$('#queueCount').textContent=s.queue.length;
 $('#modeBadge').textContent=t('execution.'+current.config.execution);
 const plan=s.plan||s.lastPlan;
 $('#planSummary').textContent=plan?(s.plan?'':t('plan.previous')+' · ')+basketText(plan.items)+' · '+t('wrap.'+plan.wrap):t('plan.empty');
 $('#planSteps').textContent=plan?(plan.actions||['check','take','pack','deliver']).map(id=>t('tool.'+id)).join(' → '):'';
 $('#toolResult').textContent=s.observation?t('plan.observation',{result:logMessage(s.observation)}):'';
 $('#planIssues').textContent=plan?(plan.issues.length?plan.issues.map(id=>t('issue.'+id)).join(' '):t('issue.none')):'';
 const pending=s.pending;const next=pending?.kind==='plan'?'plan':pending?.tool;
 $('#nextAction').textContent=next?t('plan.next',{tool:next==='plan'?t('plan'):t('tool.'+next)}):s.blocked?t('notice.blocked'):t('hero.sub');
 $('#lastResult').hidden=!s.lastResult||s.time-s.lastResult.time>3.5;
 if(s.lastResult){$('#lastResult').textContent=t('result.'+s.lastResult.reason)+(s.lastResult.ok?' · +'+money(s.lastResult.income):' · '+t('penalty.amount',{amount:money(s.lastResult.penalty)}));$('#lastResult').classList.toggle('error',!s.lastResult.ok)}
 $('#runStatus').textContent=t(demo?'status.demo':s.blocked?'status.blocked':s.ended?'status.ended':running?'status.running':started?'status.paused':'status.ready');
 $('#playBtn').textContent=t(s.ended?'again':running?'pause':started?'resume':'play');
 $('#activityLog').innerHTML=s.logs.slice(-28).reverse().map(l=>`<div class="log-item ${l.kind}"><span>${Math.floor(l.time)}s</span><span>${esc(logMessage(l))}</span><span>${l.fee?'−'+money(l.fee):''}</span></div>`).join('');
}
function openModal(html,view){
 modalView=view;modal.innerHTML=`<div class="modal-inner"><div class="modal-top"><span class="eyebrow">BERRY DISPATCH</span><div><button class="modal-language language">${getLocale()==='en'?'繁中':'English'}</button><button class="close-modal" aria-label="${t('close')}">×</button></div></div>${html}</div>`;
 if(!modal.open)modal.showModal();$('.close-modal').onclick=()=>modal.close();$('.modal-language').onclick=()=>setLocale(getLocale()==='en'?'zh-Hant':'en');
}
const button=(id,key,style='secondary',disabled=false)=>`<button id="${id}" class="${style}" ${disabled?'disabled':''}>${t(key)}</button>`;
function showHome(){cancelDemo();pause();modal.close();setMode('home')}
function enterFree(){cancelDemo();modal.close();setMode('free');renderConfig();renderHUD()}
function showConfirm(kind){pause();openModal(`<h2>${t(kind==='reset'?'reset':'end')}</h2><p>${t('confirm.'+kind)}</p><div class="modal-actions">${button('keepPlaying','confirm.no')}${button('confirmAction','confirm.yes','primary')}</div>`,()=>showConfirm(kind));$('#keepPlaying').onclick=()=>modal.close();$('#confirmAction').onclick=()=>{modal.close();if(kind==='reset')resetGame();else game.finish()}}
function ledger(s){return `<table class="info-table"><tbody>${['modelCost','inputCost','toolCost','materialCost','penaltyCost'].map(key=>`<tr><td>${t(key)}</td><td>${money(s[key])}</td></tr>`).join('')}<tr><th>${t('revenue')}</th><td>${money(s.revenue)}</td></tr><tr><th>${t('profit')}</th><td>${money(s.revenue-s.cost)}</td></tr></tbody></table><p>${t('economy')}</p>`}
function showLedger(){pause();openModal(`<h2>${t('ledger')}</h2>${ledger(game.s)}`,showLedger)}
function showResults(){
 if(demo)return;
 const s=game.s,pass=mode==='assessment'&&passedAssessment(learned,s);
 openModal(`<h2>${t('report.title')}</h2><p>${t('report.'+s.reason)} · ${Math.floor(s.time)}s</p><div class="result-hero"><span>${t('profit')}</span><strong>${money(s.revenue-s.cost)}</strong></div><div class="result-grid"><div><strong>${s.completed}</strong><small>${t('served')}</small></div><div><strong>${s.wrong}</strong><small>${t('wrong')}</small></div><div><strong>${s.missed}</strong><small>${t('missed')}</small></div><div><strong>${s.extras}</strong><small>${t('report.extras')}</small></div></div>${ledger(s)}${mode==='assessment'?`<div class="tip-box">${t(pass?'learn.passed':'learn.incomplete')}<br>${t('learn.setup')}</div>`:''}<div class="modal-actions">${button('resultHome','report.home')}${button(pass?'finishLearning':'retryShift',pass?'report.finish':'report.retry','primary')}</div>`,showResults);
 $('#resultHome').onclick=showHome;
 if(pass)$('#finishLearning').onclick=()=>{save('berry-v2-learning-complete',{profit:s.revenue-s.cost,completed:s.completed,seed:config.seed,model:config.model});showComplete()};
 else $('#retryShift').onclick=()=>{modal.close();resetGame()};
}
function termCard(name){return `<article class="term-card"><h3>${t('term.'+name+'.name')}</h3><p>${t('term.'+name+'.def')}</p><p><b>${t('guide.example')}:</b> ${t('term.'+name+'.example')}</p><p class="term-limit">${t('term.'+name+'.limit')}</p></article>`}
function showGuide(term=null,returnView=null){
 pause();const terms=['llm','tool','agent','workflow','prompt','skill','cost'];
 openModal(`<h2>${t('guide.title')}</h2><div class="guide-links">${terms.map(id=>`<button data-term="${id}">${t('term.'+id+'.name')}</button>`).join('')}</div>${(term?[term]:terms).map(termCard).join('')}<div class="modal-actions">${button('guideBack',returnView?'back':'close','primary')}</div>`,()=>showGuide(term,returnView));
 $$('[data-term]').forEach(b=>b.onclick=()=>showGuide(b.dataset.term,returnView));$('#guideBack').onclick=()=>returnView?returnView():modal.close();
}
function showRules(){pause();openModal(`<h2>${t('prompt.rules')}</h2><p>${t('model.note')}</p>${Object.keys(MODELS).map(id=>`<p><b>${t('model.'+id)}</b>: ${t('model.profile.'+id)}</p>`).join('')}<p>${t('prompt.units')}</p>${['fluff','correction','negation','habit','extra','upgrade','downgrade'].map(id=>`<p>• ${t('issue.'+id)}</p>`).join('')}<p>${t('economy')}</p><p>${t('desc.look')}</p><p>${t('desc.weather')} ${t('desc.music')}</p><p>${t('simulation')}</p>`,showRules)}
function demoName(kind){if(TOOLS[kind])return t('tool.'+kind);return t('lesson.'+({llm:0,agent:2,prompt:3,skill:4,cost:5}[kind]??0)+'.title')}
function showTool(tool){pause();openModal(`<h2>${t('tool.'+tool)}</h2><p>${t('desc.'+tool)}</p><p>${t('fee',{amount:money(TOOLS[tool].fee)})}</p><p>${t('tool.setup')}</p><div class="modal-actions">${button('toolDemo','demo.watch','primary')}</div>`,()=>showTool(tool));$('#toolDemo').onclick=()=>startDemo(tool,()=>showTool(tool))}
function startDemo(kind,returnTo=null,override=null){
 if(demo)return;pause();modal.close();if(mode==='home')setMode('free');
 const savedWorld=world.snapshot(),savedSpeed=speed;
 demo={kind,returnTo,savedWorld,savedSpeed,game:null,hold:0};
 demo.game=override?createGame(override,event):createDemo(kind,event);
 world.reset();world.update(0,demo.game.s,false);speed=2;$('#speedBtn').textContent='2×';
 if(TOOLS[kind])demo.game.manual(kind);
 renderConfig();renderHUD();
}
function cancelDemo(completed=false){
 const d=demo;if(!d)return null;demo=null;speed=d.savedSpeed;$('#speedBtn').textContent=speed+'×';world.restore(d.savedWorld);world.update(0,game.s,false);
 if(completed&&!learned.demoed.includes(d.kind)){learned.demoed.push(d.kind);save('berry-v2-lessons',learned)}
 renderConfig();renderHUD();return d;
}
function finishDemo(completed=false){const d=cancelDemo(completed);if(d?.returnTo)d.returnTo()}
function showPath(){
 cancelDemo();pause();if(mode==='home'||mode==='free')setMode('learn');
 const next=LESSONS.findIndex((_,i)=>!learned.passed.includes(i));
 openModal(`<h2>${t('learn.title')}</h2><p>${t('learn.intro')}</p><p>${t('learn.progress',{n:learned.passed.length})}</p><div class="path-list">${LESSONS.map((_,i)=>`<button class="path-item ${learned.passed.includes(i)?'passed':''}" data-lesson="${i}" ${i>0&&!learned.passed.includes(i-1)?'disabled':''}><span>${i+1}. ${t('lesson.'+i+'.title')}</span><span>${learned.passed.includes(i)?'✓':i===next?'→':'○'}</span></button>`).join('')}</div><p class="tip-box">${t('learn.setup')}</p><div class="modal-actions">${button('pathHome','nav.home')}${button('pathContinue',next<0?'learn.practice':'continue','primary')}</div>`,showPath);
 $$('[data-lesson]').forEach(b=>b.onclick=()=>openLesson(Number(b.dataset.lesson)));$('#pathHome').onclick=showHome;$('#pathContinue').onclick=()=>next<0?startAssessment():openLesson(next);
}
function openLesson(index){
 cancelDemo();pause();if(mode==='home'||mode==='free')setMode('learn');
 if(index>0&&!learned.passed.includes(index-1)){showPath();return}lesson=index;
 const l=LESSONS[index],seen=l.demos.every(id=>learned.demoed.includes(id));
 const term=['llm','tool','agent','prompt','skill','cost'][index];
 openModal(`<span class="eyebrow">${index+1} / 6</span><h2>${t('lesson.'+index+'.title')}</h2><p>${t('lesson.'+index+'.text')}</p><p class="small-note">${t('term.'+term+'.limit')}</p><button id="lessonGuide">${t('term.'+term+'.name')} ?</button><div class="lesson-demos">${l.demos.map(id=>`<button data-lesson-demo="${id}">${learned.demoed.includes(id)?'✓ ':''}${demoName(id)}</button>`).join('')}</div><h3>${t('lesson.'+index+'.q')}</h3>${[0,1].map(i=>`<button class="answer-option" data-answer="${i}" ${!seen?'disabled':''}>${t('lesson.'+index+'.a'+i)}</button>`).join('')}<div id="quizFeedback" class="quiz-feedback">${seen?'':t('learn.locked')}</div><div class="modal-actions">${button('lessonPath','nav.learn')}${button('lessonNext',index===5?'learn.practice':'learn.next','primary',!learned.passed.includes(index))}</div>`,()=>openLesson(index));
 $('#lessonGuide').onclick=()=>showGuide(term,()=>openLesson(index));
 $$('[data-lesson-demo]').forEach(b=>b.onclick=()=>startDemo(b.dataset.lessonDemo,()=>openLesson(index)));
 $$('.answer-option').forEach(b=>b.onclick=()=>{
  const correct=Number(b.dataset.answer)===l.correct;b.classList.add(correct?'correct':'wrong');$('#quizFeedback').textContent=t(correct?'learn.correct':'learn.wrong',{why:t('lesson.'+index+'.why')});
  if(correct){if(!learned.passed.includes(index))learned.passed.push(index);save('berry-v2-lessons',learned);$('#lessonNext').disabled=false;$$('.answer-option').forEach(el=>el.disabled=true)}
 });
 $('#lessonPath').onclick=showPath;$('#lessonNext').onclick=()=>index<5?openLesson(index+1):showPath();
}
function startAssessment(){if(!allKnowledgePassed(learned)){showPath();return}cancelDemo();modal.close();config=assessmentConfig();setMode('assessment');resetGame()}
function showComplete(){pause();const receipt=read('berry-v2-learning-complete',null);if(!receipt){showPath();return}
 openModal(`<h2>✦ ${t('learn.complete')}</h2><p>${t('learn.completeDesc')}</p><div class="result-hero"><span>${t('profit')}</span><strong>${money(receipt.profit)}</strong></div><div class="modal-actions">${button('completeHome','nav.home')}${button('completeReview','learn.review')}${button('completeFree','home.play','primary')}</div>`,showComplete);
 $('#completeHome').onclick=showHome;$('#completeReview').onclick=showPath;$('#completeFree').onclick=enterFree;
}
function showLab(){
 cancelDemo();pause();const modes=['script','agent','hybrid'];
 const runs=modes.map(execution=>{const cfg=structuredClone(config);cfg.execution=execution;cfg.skill=execution==='hybrid';const g=createGame(cfg);g.advance(181);return {execution,config:cfg,state:g.s}});
 openModal(`<h2>${t('lab.title')}</h2><p>${t('lab.text')}</p><p>${t('script.note')}</p><div class="table-scroll"><table class="info-table"><thead><tr><th></th><th>${t('served')}</th><th>${t('wrong')}</th><th>${t('profit')}</th></tr></thead><tbody>${runs.map(r=>`<tr><td>${t('execution.'+r.execution)}</td><td>${r.state.completed}</td><td>${r.state.wrong}</td><td>${money(r.state.revenue-r.state.cost)}</td></tr>`).join('')}</tbody></table></div><div class="modal-actions">${runs.map((r,i)=>`<button data-lab-replay="${i}" class="secondary">${t('lab.watch',{mode:t('execution.'+r.execution)})}</button>`).join('')}</div><p>${t('simulation')}</p>`,showLab);
 $$('[data-lab-replay]').forEach(b=>b.onclick=()=>{const r=runs[Number(b.dataset.labReplay)];startDemo('lab',showLab,r.config);demo.fullShift=true});
}
function showModelComparison(){
 cancelDemo();pause();
 const current=compareModels(config),challenge=compareModels(config,true),runs=[...current,...challenge];
 const table=(rows,offset)=>`<div class="table-scroll"><table class="info-table model-comparison"><thead><tr><th>${t('model.column')}</th><th>${t('served')}</th><th>${t('wrong')}</th><th>${t('missed')}</th><th>${t('model.calls')}</th><th>${t('profit')}</th><th>${t('model.run')}</th></tr></thead><tbody>${rows.map((r,i)=>`<tr><th scope="row">${t('model.'+r.model)}</th><td>${r.state.completed}</td><td>${r.state.wrong}</td><td>${r.state.missed}</td><td>${r.state.decisions}</td><td class="${r.state.revenue<r.state.cost?'loss':''}">${money(r.state.revenue-r.state.cost)}</td><td><button data-model-replay="${i+offset}">${t('demo.watch')}</button><small>${t(r.state.blocked?'status.blocked':'report.'+r.state.reason)}</small></td></tr>`).join('')}</tbody></table></div>`;
 openModal(`<h2>${t('model.compare')}</h2><p>${t('model.compareText')}</p><h3>${t('model.current')}</h3><p>${t('model.currentText')}</p>${table(current,0)}<h3>${t('model.challenge')}</h3><p>${t('model.challengeText',{seed:config.seed})}</p>${table(challenge,3)}<p class="tip-box">${t('model.compareLesson')}</p><p>${t('simulation')}</p>`,showModelComparison);
 $$('[data-model-replay]').forEach(b=>b.onclick=()=>{const r=runs[Number(b.dataset.modelReplay)];startDemo('lab',showModelComparison,r.config);demo.fullShift=true});
}
function languageChanged(){applyLanguage();if(notify.key)$('#toast').textContent=t(notify.key);$('#languageBtn').textContent=getLocale()==='en'?'繁中':'English';$('#languageBtn').setAttribute('aria-label',getLocale()==='en'?'Switch to Traditional Chinese':'切換為英文');renderConfig();renderHUD();if(modal.open&&modalView)modalView();world.draw()}
$('#languageBtn').onclick=()=>setLocale(getLocale()==='en'?'zh-Hant':'en');document.addEventListener('berry:language',languageChanged);
$('#homeBtn').onclick=showHome;$('#brand').onclick=e=>{e.preventDefault();showHome()};$('#enterPlay').onclick=enterFree;$('#enterLearn').onclick=showPath;$('#learnBtn').onclick=showPath;$('#routeMap').onclick=showPath;$('#returnDemo').onclick=()=>finishDemo(false);
$('#guideBtn').onclick=()=>showGuide();$('#homeGuide').onclick=()=>showGuide();$('#skillInfo').onclick=()=>showGuide('skill');$('#rulesBtn').onclick=showRules;$('#ledgerBtn').onclick=showLedger;$('#labBtn').onclick=showLab;$('#homeLab').onclick=showLab;
$('#modelCompare').onclick=showModelComparison;
$('#playBtn').onclick=()=>{if(demo||game.s.blocked)return;if(game.s.ended)resetGame();running=!running;started=true;renderConfig();renderHUD()};
$('#stepBtn').onclick=()=>{if(running||demo||game.s.ended||game.s.blocked)return;started=true;const before=game.s.calls;for(let i=0;i<1200&&!game.s.ended&&!game.s.blocked;i++){game.advance(.05);world.update(.05,game.s,true);if(game.s.calls>before)break}renderConfig();renderHUD();world.draw()};
$('#resetBtn').onclick=()=>started?showConfirm('reset'):resetGame();$('#finishBtn').onclick=()=>{if(started)showConfirm('end')};$('#speedBtn').onclick=()=>{speed=speed===1?2:speed===2?4:1;$('#speedBtn').textContent=speed+'×'};
$('#executionSelect').onchange=e=>{config.execution=e.target.value;config.skill=config.execution==='hybrid';changed()};
$('#scenarioSelect').onchange=e=>{config.scenario=e.target.value;changed()};$('#seedInput').onchange=e=>{config.seed=Math.min(9999,Math.max(1,Math.floor(Number(e.target.value)||7)));changed()};
for(const [id,key]of [['recipeFruit','fruit'],['recipeQuantity','quantity'],['recipeWrap','wrap']])$('#'+id).onchange=e=>{config.recipe[key]=key==='quantity'?Number(e.target.value):e.target.value;changed()};
$$('[data-preset]').forEach(b=>b.onclick=()=>{config.prompts=b.dataset.preset==='clear'?['explicit','corrections','stockout']:b.dataset.preset==='all'?PROMPTS.map(p=>p.id):[];changed()});
modal.addEventListener('close',()=>{if(!modal.open)modalView=null});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running){pause();notify('notice.paused')}});
window.addEventListener('keydown',e=>{if(e.code==='Space'&&mode!=='home'&&!modal.open&&!['INPUT','SELECT','TEXTAREA','BUTTON'].includes(document.activeElement.tagName)){e.preventDefault();$('#playBtn').click()}});
resetGame();languageChanged();showHome();
function frame(now){
 const dt=Math.min(.25,Math.max(0,(now-last)/1000));last=now;
 if(demo||running){const current=activeGame();current.advance(dt*speed);world.update(dt*speed,current.s,true)}else world.update(0,game.s,false);
 world.draw();uiElapsed+=dt;if(uiElapsed>.12){renderHUD();uiElapsed=0}
 if(demo){const s=demo.game.s;const done=demo.fullShift?s.ended:TOOLS[demo.kind]?s.calls>0&&!s.pending:demo.kind==='llm'?!!s.plan&&!s.pending:s.completed+s.wrong>0||s.ended||s.blocked;if(done){demo.hold+=dt;if(demo.hold>.8)finishDemo(!s.blocked)}}
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.berrySnapshot=()=>({version:2,mode,running,speed,locale:getLocale(),config:structuredClone(config),state:structuredClone(game.s),tutorial:structuredClone(learned),demo:demo?{kind:demo.kind,state:structuredClone(demo.game.s)}:null});
