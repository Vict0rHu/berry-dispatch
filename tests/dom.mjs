import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as Engine from '../docs/engine.js';
import * as Catalog from '../docs/catalog.js';
import * as Course from '../docs/course.js';
import * as I18N from '../docs/i18n.js';

// A small DOM adapter tests the real app's handlers without browser packages.
// It does not assert layout, canvas rendering, or native browser behavior.
class Element {
 constructor(tag='div',attrs={}) {
  this.tagName=tag.toUpperCase();this.attrs=attrs;this.children=[];
  this.dataset={};this.style={};this.listeners={};this._text='';
  this.hidden='hidden' in attrs;this.disabled='disabled' in attrs;
  this.checked='checked' in attrs;this.open=false;this.scrollTop=0;
  for(const [key,value] of Object.entries(attrs))if(key.startsWith('data-'))
   this.dataset[key.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase())]=value;
  const classes=new Set((attrs.class||'').split(/\s+/).filter(Boolean));
  this.classList={add:value=>classes.add(value),remove:value=>classes.delete(value),contains:value=>classes.has(value),
   toggle(value,on){if(on===undefined)on=!classes.has(value);if(on)classes.add(value);else classes.delete(value)}};
 }
 setAttribute(key,value){this.attrs[key]=String(value)}
 getAttribute(key){return this.attrs[key]??null}
 addEventListener(type,handler){(this.listeners[type]??=[]).push(handler)}
 dispatchEvent(event){for(const handler of this.listeners[event.type]||[])handler(event)}
 click(){if(this.disabled)return;this.onclick?.({target:this,preventDefault(){}});this.dispatchEvent({type:'click',target:this})}
 showModal(){this.open=true}
 close(){this.open=false;this.dispatchEvent({type:'close'})}
 set innerHTML(html){this.children=[];this._text='';parse(html,this)}
 get textContent(){return this._text+this.children.map(child=>child.textContent).join('')}
 set textContent(value){this.children=[];this._text=String(value)}
 insertAdjacentHTML(position,html){
  if(position==='beforeend')parse(html,this);
  else {assert.equal(position,'afterend');parse(html,this.parent)}
 }
 querySelector(selector){return this.querySelectorAll(selector)[0]||null}
 querySelectorAll(selector){
  const parts=selector.trim().split(/\s+/),all=[];
  const visit=parent=>{for(const child of parent.children){all.push(child);visit(child)}};visit(this);
  return all.filter(el=>{
   if(!matches(el,parts.at(-1)))return false;
   let parent=el.parent;
   for(let i=parts.length-2;i>=0;i--){while(parent&&!matches(parent,parts[i]))parent=parent.parent;if(!parent)return false;parent=parent.parent}
   return true;
  });
 }
}
function matches(el,selector){
 if(selector.startsWith('#'))return el.attrs.id===selector.slice(1);
 if(selector.startsWith('.'))return el.classList.contains(selector.slice(1));
 if(selector.startsWith('['))return selector.slice(1,-1) in el.attrs;
 return el.tagName.toLowerCase()===selector;
}
function parse(html,parent){
 const stack=[parent],voids=new Set(['meta','link','input','br','hr','img']);
 for(const token of html.matchAll(/<!--[\s\S]*?-->|<![^>]*>|<\/([\w-]+)\s*>|<([\w-]+)\b([^>]*)>|([^<]+)/g)){
  if(token[1]){if(stack.length>1)stack.pop()}
  else if(token[2]){
   const attrs={};for(const attr of token[3].matchAll(/([^\s=/>]+)(?:="([^"]*)")?/g))attrs[attr[1]]=attr[2]??'';
   const el=new Element(token[2],attrs),owner=stack.at(-1);el.parent=owner;owner.children.push(el);
   if(!voids.has(token[2])&&!token[3].endsWith('/'))stack.push(el);
  }else if(token[4])stack.at(-1)._text+=token[4];
 }
}
class World {
 constructor(){this.reset();this.t=0;this.particles=[]}
 reset(){this.worker={x:300,y:320};this.activeSkill=false}
 snapshot(){return {worker:structuredClone(this.worker),t:this.t,particles:[]}}
 restore(snapshot){Object.assign(this,snapshot)}
 resize(){} draw(){} event(){}
 update(dt){this.t+=dt}
}
const html=readFileSync(new URL('../docs/index.html',import.meta.url),'utf8');
const app=readFileSync(new URL('../docs/app.js',import.meta.url),'utf8').replace(/^import[^\n]*\n/gm,'');
export function harness(){
 I18N.setLocale('en');
 const document=new Element('document');parse(html,document);
 document.body=document.querySelector('body');document.documentElement=document.querySelector('html');
 document.activeElement=document.body;
 const storage=new Map(),window={addEventListener(){}},timers=[];
 let nextFrame,now=0;
 const context=vm.createContext({...Engine,...Catalog,...Course,...I18N,World,document,window,
  performance:{now:()=>0},structuredClone,
  requestAnimationFrame:callback=>{nextFrame=callback},
  setTimeout:callback=>{timers.push(callback);return timers.length},clearTimeout(){},
  localStorage:{getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value)},
  setLocale(locale){I18N.setLocale(locale);document.dispatchEvent({type:'berry:language'})},
  applyLanguage(){
   document.querySelectorAll('[data-i18n]').forEach(el=>el.textContent=I18N.t(el.dataset.i18n));
   for(const attr of ['aria-label','title'])document.querySelectorAll(`[data-i18n-${attr}]`).forEach(el=>el.setAttribute(attr,I18N.t(el.getAttribute(`data-i18n-${attr}`))));
   document.documentElement.lang=I18N.getLocale();
  },
 });
 vm.runInContext(app,context);
 const click=selector=>{const el=document.querySelector(selector);assert(el,`Missing ${selector}`);el.click()};
 const tick=seconds=>{const until=now+seconds*1000;while(now<until){now=Math.min(until,now+50);nextFrame(now)}};
 const flush=()=>{for(const callback of timers.splice(0))callback()};
 const snapshot=()=>JSON.parse(JSON.stringify(window.berrySnapshot()));
 return {document,click,tick,flush,snapshot,storage,context};
}

