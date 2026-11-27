import {t} from './i18n.js';
import {FRUITS,EMOJI} from './catalog.js';
export class World {
 constructor(canvas,customerBubble=null){
  this.canvas=canvas;this.ctx=canvas.getContext('2d');this.customerBubble=customerBubble;this.bubbleLabel=customerBubble?.querySelector('span');this.bubbleText=customerBubble?.querySelector('p');this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;this.reset();
  this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(canvas.parentElement);this.resize();
 }
 reset(){this.worker={x:430,y:355,from:{x:430,y:355},to:{x:430,y:355},elapsed:0,duration:0,tool:null};this.state=null;this.t=0;this.activeSkill=false;this.particles=[]}
 snapshot(){return structuredClone({worker:this.worker,t:this.t,activeSkill:this.activeSkill,particles:this.particles})}
 restore(snapshot){Object.assign(this,structuredClone(snapshot))}
 resize(){const r=this.canvas.parentElement.getBoundingClientRect();this.w=r.width;this.h=r.height;const dpr=Math.min(devicePixelRatio||1,2);this.canvas.width=this.w*dpr;this.canvas.height=this.h*dpr;this.ctx.setTransform(dpr,0,0,dpr,0,0);this.scale=Math.min(this.w/1000,this.h/660);this.ox=(this.w-1000*this.scale)/2;this.oy=(this.h-660*this.scale)/2}
 round(x,y,w,h,r,fill,stroke){const c=this.ctx;c.beginPath();c.roundRect(x,y,w,h,r);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke()}}
 ellipse(x,y,rx,ry,fill){const c=this.ctx;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill()}
 line(x1,y1,x2,y2,stroke,width=2){const c=this.ctx;c.strokeStyle=stroke;c.lineWidth=width;c.lineCap='round';c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()}
 text(text,x,y,size=13,color='#617651',align='center',weight=600){const c=this.ctx;c.font=`${weight} ${size}px 'Avenir Next','PingFang TC',system-ui,sans-serif`;c.fillStyle=color;c.textAlign=align;c.fillText(text,x,y)}
 block(x,y,w,h,color,side='#cfa66f'){this.round(x+3,y+7,w,h,8,'#6e755b1a');this.round(x,y,w,h,6,side);this.round(x,y-9,w,h-4,6,color);this.line(x+5,y+h-10,x+w-5,y+h-10,'#f9e8bd',2)}
 fruit(id,x,y,scale=1){const c=this.ctx;c.save();c.translate(x,y);c.scale(scale,scale);
  if(id==='strawberry'){
   c.beginPath();c.moveTo(-10,-6);c.bezierCurveTo(-16,0,-5,18,0,19);c.bezierCurveTo(5,17,17,0,10,-6);c.bezierCurveTo(6,-12,-6,-12,-10,-6);c.fillStyle='#e56b70';c.fill();
   this.ellipse(-4,-7,7,3,'#6a9d4e');this.ellipse(5,-8,7,3,'#79b258');this.line(0,-5,1,-16,'#69964f',3);
   for(const [xx,yy]of[[-5,0],[4,2],[-2,8],[3,12]])this.ellipse(xx,yy,1,1.5,'#ffe0a5');
  } else if(id==='mango'){
   c.rotate(-.3);this.ellipse(0,3,13,18,'#efbe56');this.ellipse(-4,1,8,13,'#f8d67f');this.line(0,-15,3,-21,'#7b9353',3);this.ellipse(9,-17,8,3,'#83a95a');
  }else{
   c.rotate(.2);c.beginPath();c.moveTo(-13,-9);c.bezierCurveTo(-8,17,10,22,18,0);c.bezierCurveTo(5,9,-1,4,-6,-12);c.closePath();c.fillStyle='#f1d06e';c.fill();this.line(-11,-9,-8,-14,'#8a8850',4);this.line(17,1,20,-2,'#8a8850',3);c.strokeStyle='#d5ad51';c.lineWidth=1;c.stroke();
  }c.restore();
 }
 plant(x,y,size=1){const c=this.ctx;c.save();c.translate(x,y);c.scale(size,size);this.ellipse(0,7,21,7,'#6b825725');this.block(-14,-10,28,24,'#e3b18b','#c9956d');this.line(0,-10,0,-45,'#73975a',3);for(const [a,b]of[[-12,-29],[12,-36],[-10,-47],[9,-51]]){this.ellipse(a,b,13,6,'#8eb96c');this.line(0,-13,a,b,'#79a15b',2)}c.restore()}
 packing(){
  this.round(450,219,250,111,14,'#78955c18');
  this.block(466,225,220,70,'#f9dfac','#bf9568');
  this.round(479,221,192,49,7,'#fff2d0');
  this.block(483,225,55,28,'#dfbe8b','#b99a71');this.line(485,224,535,224,'#f7e3bf',3);
  this.block(556,222,56,31,'#db9e9b','#bd8080');this.line(583,216,583,250,'#f9e4ac',5);this.line(558,232,610,232,'#f9e4ac',4);this.ellipse(577,218,9,5,'#f9e4ac');this.ellipse(590,218,9,5,'#f9e4ac');
  this.round(631,222,20,21,4,'#97b69c');this.line(635,215,648,231,'#526e57',3);this.ellipse(636,215,4,4,'#c8d6bf');
  this.text(t('wrap.shortPlain'),508,302,11,'#987f5e');this.text(t('wrap.shortGift'),583,302,11,'#a37985');
 }
 counter(){
  this.block(502,435,200,48,'#e9edc9','#94b393');this.round(510,430,183,22,5,'#fff6db');
  this.block(666,415,27,27,'#6c8f78','#55735f');this.round(670,402,24,17,3,'#516d5b');this.text('$',682,414,12,'#dceab9');
  this.round(536,465,88,18,6,'#c8dcb9');this.text('BERRY & CO.',580,478,10,'#608161');
 }
 pantry(){
  for(let i=0;i<3;i++){
   const id=FRUITS[i],x=210,y=255+i*86,stock=this.state?.stock[id]??6;
   this.block(x-48,y-16,98,57,'#dfb987','#b99160');this.round(x-42,y-17,86,37,4,'#b69265');
   for(let n=0;n<Math.min(6,stock);n++)this.fruit(id,x-25+(n%3)*25,y-13+Math.floor(n/3)*17,.67);
   this.round(x-29,y+35,59,24,7,'#fff8e4');this.text(`${EMOJI[id]} ${stock}`,x,y+51,13,'#71825b');
  }
 }
 person(x,y,id,mood='neutral',walking=false,supplier=false){
  const c=this.ctx;c.save();c.translate(x,y);const skin=['#ebc39d','#d7a77d','#f3cfb2','#b98867'][id%4],shirt=supplier?'#8cac85':['#dca184','#a8b9d0','#d6b56f','#b5a5c7','#8db4a1'][id%5];
  this.ellipse(0,5,18,7,'#52783f20');const walk=walking&&!this.reduced?Math.sin(this.t*13+id)*5:0;
  this.line(-6,-12,-7+walk,2,'#687a66',7);this.line(6,-12,7-walk,2,'#687a66',7);
  this.round(-14,-42,28,33,10,shirt);this.line(-16,-34,-20,-17,skin,6);this.line(16,-34,20,-16,skin,6);
  this.ellipse(0,-58,15,17,skin);this.ellipse(-2,-71,16,9,'#77604b');
  this.ellipse(-5,-58,1.7,2.2,'#604e40');this.ellipse(5,-58,1.7,2.2,'#604e40');
  if(mood==='angry'){this.line(-9,-64,-2,-62,'#785443',2);this.line(2,-62,9,-64,'#785443',2);this.line(-4,-49,4,-51,'#9b6655',2)}
  else if(mood==='happy'){this.line(-4,-50,0,-47,'#a4735d',2);this.line(0,-47,5,-51,'#a4735d',2)}else this.line(-3,-49,3,-49,'#ac7e65',2);
  if(supplier){this.round(-18,-76,35,7,3,'#e6bd6e');this.round(-12,-86,25,12,4,'#eacb85')}
  else{this.round(-13,-94,26,17,7,mood==='angry'?'#f6c9b3':mood==='happy'?'#e5edc7':'#fffbeb');this.text(mood==='angry'?'!':mood==='happy'?'✓':'#'+id,0,-81,11,mood==='angry'?'#b46c55':'#859565')}
  c.restore();
 }
 supplier(){
  const time=this.state?.time??0,next=this.state?.nextRestock??28,since=(time+28-next),until=next-time;
  if(until>4&&since>4)return;
  const x=until<=4?-120+(4-until)/4*255:135-Math.max(0,since-1.5)*110;
  const c=this.ctx;c.save();c.translate(x,492);
  this.ellipse(-10,13,55,12,'#6e8a5220');this.line(-47,-9,37,-9,'#839b72',5);this.ellipse(-35,10,9,10,'#68795c');this.ellipse(28,10,9,10,'#68795c');
  this.block(-52,-42,88,32,'#b9c995','#8eaa77');
  if(until<=4)for(let i=0;i<3;i++){this.block(-47+i*26,-66,24,28,'#ead2a1','#b39465');this.fruit(FRUITS[i],-35+i*26,-57,.4)}
  this.person(52,-2,0,'neutral',true,true);c.restore();
  if(since>=0&&since<2){this.text('+6 🍓  +6 🥭  +6 🍌',190,188-since*8,15,'#67904b')}
 }
 event(e){
  if(e.type==='tool_start'){
   const target={check:{x:325,y:350},take:{x:300,y:350},pack:{x:565,y:338},deliver:{x:580,y:424},ask:{x:610,y:430},wait:{x:420,y:355},look:{x:360,y:240},sales:{x:360,y:240},weather:{x:385,y:255},music:{x:425,y:365}}[e.tool];
   Object.assign(this.worker,{from:{x:this.worker.x,y:this.worker.y},to:target,elapsed:0,duration:e.duration*.7,tool:e.tool});this.activeSkill=e.scripted;
  }
  if(e.type==='decision'){this.worker.tool=e.tool==='plan'?'plan':e.tool;this.activeSkill=false}
  if(e.type==='customer_left'&&e.ok){for(let i=0;i<12;i++)this.particles.push({x:620,y:430,vx:(i-5)*15,vy:-40-i*4,age:0})}
 }
 update(dt,state,running){
  this.state=state;if(running)this.t+=dt;
  if(running&&this.worker.duration>0){this.worker.elapsed+=dt;const k=Math.min(1,this.worker.elapsed/this.worker.duration),a=k*k*(3-2*k);this.worker.x=this.worker.from.x+(this.worker.to.x-this.worker.from.x)*a;this.worker.y=this.worker.from.y+(this.worker.to.y-this.worker.from.y)*a;if(k===1)this.worker.duration=0}
  for(const p of this.particles){p.age+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=40*dt}this.particles=this.particles.filter(p=>p.age<1.6);
 }
 robot(){
  const c=this.ctx,w=this.worker,bob=w.duration>0&&!this.reduced?Math.sin(this.t*13)*2:0;
  c.save();c.translate(w.x,w.y+bob);this.ellipse(0,7-bob,23,9,'#5b77452b');
  const walk=w.duration>0?Math.sin(this.t*13)*4:0;this.line(-9,-6,-10+walk,4,'#5a8174',8);this.line(9,-6,10-walk,4,'#5a8174',8);
  this.round(-18,-44,36,39,12,'#8bbbad');this.line(-19,-33,-25,-15,'#709e90',8);this.line(19,-33,25,-15,'#709e90',8);
  this.round(-21,-80,42,36,13,'#8bbbad');this.round(-16,-73,32,21,8,'#f7f6df');this.ellipse(-6,-63,2.5,3.5,'#456e5b');this.ellipse(6,-63,2.5,3.5,'#456e5b');this.line(-4,-54,4,-54,'#c1d4a8',2);this.line(0,-81,0,-91,'#648d7b',3);this.ellipse(0,-94,4,4,this.activeSkill?'#b79aca':'#e9cb71');
  if(this.state?.phase==='carrying'){
   this.block(-23,-31,47,23,'#e2c596','#bc9b6b');let n=0;for(const id of FRUITS)for(let i=0;i<Math.min(2,this.state.basket[id]);i++){this.fruit(id,-15+(n%4)*11,-31-Math.floor(n/4)*11,.48);n++}
  }
  if(this.state?.phase==='packed'){
   const gift=this.state.wrap==='gift';this.block(-23,-39,47,34,gift?'#dca4a0':'#e7c493',gift?'#bf858b':'#c3a070');
   if(gift){this.line(0,-45,0,-13,'#f8e3b3',5);this.line(-21,-30,21,-30,'#f8e3b3',4);this.ellipse(-7,-44,9,4,'#f8e3b3');this.ellipse(8,-44,9,4,'#f8e3b3')}
  }c.restore();
  const tool=this.state?.pending?.kind==='plan'?'plan':w.tool;
  const key=tool==='pack'?'packAction':tool;
  const label=key?t('world.'+key):t('world.ready');
  this.round(w.x-85,w.y-124,170,28,9,this.activeSkill?'#f0e6f7':'#fffbed');this.text(label,w.x,w.y-105,11,this.activeSkill?'#9178a7':'#718b63');
 }
 renderCustomerBubble(){
  const bubble=this.customerBubble;if(!bubble)return;
  const state=this.state;
  const customer=state?.customers.find(c=>c.id===(state.activeId??state.queue[0]));
  const atCounter=customer&&(customer.status==='serving'||Math.hypot(customer.x-635,customer.y-500)<6);
  if(!atCounter||customer.status==='leaving'||!this.w||!this.h){bubble.hidden=true;delete bubble.dataset.customerId;return}
  // Keep the customer's original words, not the model's possibly mistaken plan.
  const label=t('order')+' #'+String(customer.id).padStart(3,'0'),speech=t('order.'+customer.template);
  if(this.bubbleLabel.textContent!==label)this.bubbleLabel.textContent=label;
  if(this.bubbleText.textContent!==speech)this.bubbleText.textContent=speech;
  bubble.dataset.customerId=String(customer.id);bubble.hidden=false;
  const anchorX=this.ox+customer.x*this.scale,anchorY=this.oy+(customer.y-105)*this.scale;
  const width=bubble.offsetWidth,height=bubble.offsetHeight;
  const left=Math.max(12,Math.min(this.w-width-12,anchorX+22));
  bubble.style.left=left+'px';bubble.style.top=Math.max(12,anchorY-height-8)+'px';
  bubble.style.setProperty('--tail-x',Math.max(16,Math.min(width-20,anchorX-left))+'px');
 }
 draw(){
  const c=this.ctx;c.save();c.clearRect(0,0,this.w,this.h);c.fillStyle='#dcebc8';c.fillRect(0,0,this.w,this.h);c.translate(this.ox,this.oy);c.scale(this.scale,this.scale);
  this.round(124,158,758,412,35,'#afc995');this.round(124,144,758,412,35,'#eef0d7');this.round(140,159,726,383,25,'#fbf0d0');
  // Tiled floor and a broad aisle keep movement legible.
  for(let x=160;x<870;x+=55)this.line(x,175,x-50,530,'#efe2bf',1);
  for(let y=190;y<550;y+=48)this.line(150,y,855,y,'#efe2bf',1);
  this.round(310,301,340,107,35,'#e2d7b330');this.round(605,490,365,115,35,'#eee0bb');
  // Back wall, shelves, awning, sign. No moving conveyor.
  this.round(332,120,413,125,12,'#f3e8cb');this.round(350,133,378,91,7,'#fff7df');
  this.round(320,112,442,25,7,'#b48b68');
  for(let i=0;i<11;i++){this.round(320+i*40,89,41,43,7,i%2?'#f8edd0':'#e6a69a');this.ellipse(340+i*40,130,20,9,i%2?'#f8edd0':'#e6a69a')}
  this.round(421,154,209,41,10,'#e9efdb');this.text('BERRY & CO.',525,181,25,'#6d895f','center',800);
  this.text(t('world.stock'),210,220,13,'#788a5b');this.text(t('world.pack'),568,207,12,'#9c8863');
  this.packing();this.pantry();this.plant(795,235,1.2);this.plant(360,220,.7);this.plant(145,590,1);this.plant(901,400,1.1);
  // Shelf for the badly documented look / sales tools.
  this.block(323,245,64,24,'#dbc398','#b19773');this.round(334,226,34,24,4,'#cbd8b6');this.text('?',351,243,15,'#82956c');
  this.supplier();
  const objects=[{y:this.worker.y,draw:()=>this.robot()},{y:470,draw:()=>this.counter()},...(this.state?.customers||[]).map(customer=>({y:customer.y,draw:()=>this.person(customer.x,customer.y,customer.id,customer.mood,customer.status!=='serving')}))];
  objects.sort((a,b)=>a.y-b.y).forEach(object=>object.draw());
  this.text(t('world.counter'),588,519,12,'#728663');this.text(t('world.queue'),820,622,12,'#9a8968');
  // Queue markers correspond to actual FIFO slots, not decorative people.
  for(let i=0;i<4;i++)this.ellipse(635+i*68,510+i*20,4,2,'#b5ad8b');
  for(const p of this.particles){c.globalAlpha=Math.max(0,1-p.age/1.6);this.ellipse(p.x,p.y,4,6,'#e4c36a')}c.globalAlpha=1;
  c.restore();this.renderCustomerBubble();
 }
}
