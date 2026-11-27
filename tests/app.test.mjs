import assert from 'node:assert/strict';
import {harness} from './dom.mjs';
import {LESSONS} from '../docs/catalog.js';
const h=harness();h.click('#enterLearn');h.click('#pathContinue');
assert.equal(h.snapshot().mode,'learn');assert(h.document.querySelector('.answer-option').disabled);
const original=structuredClone(h.snapshot().state);
h.click('[data-lesson-demo]');h.tick(5);
assert.equal(h.snapshot().demo,null);assert(h.snapshot().tutorial.demoed.includes('llm'));
assert.deepEqual(h.snapshot().state,original);assert(!h.document.querySelector('.answer-option').disabled);
// Return navigation cancels real demos and never unlocks unfinished content.
const l=h.document.querySelectorAll('.answer-option')[1];l.click();h.click('#lessonNext');
h.click('[data-lesson-demo]');h.tick(.1);h.click('#routeMap');assert.equal(h.snapshot().demo,null);
assert(!h.snapshot().tutorial.demoed.includes('check'));h.tick(10);assert(h.document.querySelector('#pathContinue'));
// Complete the full curriculum through real app handlers.
const course=harness();course.click('#enterLearn');course.click('#pathContinue');
for(let i=0;i<LESSONS.length;i++){
 for(const kind of LESSONS[i].demos){const b=course.document.querySelectorAll('[data-lesson-demo]').find(el=>el.dataset.lessonDemo===kind);b.click();course.tick(kind==='llm'?4:20);assert.equal(course.snapshot().demo,null,kind)}
 assert(!course.document.querySelector('.answer-option').disabled);
 const before=course.snapshot();course.click('.modal-language');const after=course.snapshot();
 for(const key of ['state','config','tutorial'])assert.deepEqual(after[key],before[key]);course.click('.modal-language');
 course.document.querySelectorAll('.answer-option')[LESSONS[i].correct].click();course.click('#lessonNext');
}
assert.equal(course.snapshot().tutorial.passed.length,6);course.click('#pathContinue');assert.equal(course.snapshot().mode,'assessment');assert(Object.values(course.snapshot().config.tools).every(on=>!on));
course.click('#playBtn');course.tick(4);assert(course.snapshot().state.blocked);
for(const input of course.document.querySelectorAll('[data-tool]'))if(['check','take','pack','deliver','wait','ask'].includes(input.dataset.tool)){input.checked=true;input.onchange()}
course.document.querySelectorAll('[data-preset]').find(el=>el.dataset.preset==='clear').click();
course.click('#playBtn');course.tick(10);const running=course.snapshot();course.click('#languageBtn');const translated=course.snapshot();
for(const key of ['state','config','tutorial','running'])assert.deepEqual(translated[key],running[key]);course.click('#languageBtn');course.tick(170);
assert(course.document.querySelector('#finishLearning'));course.click('#finishLearning');assert(course.document.querySelector('#completeHome'));assert(course.storage.has('berry-v2-learning-complete'));course.click('#completeHome');assert.equal(course.snapshot().mode,'home');
console.log('Passed: actual app handlers for all lessons, model-only demo, interruption locks, live bilingual state, real practical setup and completion navigation (DOM adapter).');
