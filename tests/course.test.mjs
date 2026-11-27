import assert from 'node:assert/strict';
import {allKnowledgePassed,assessmentConfig,passedAssessment} from '../docs/course.js';
import {defaultConfig,LESSONS} from '../docs/catalog.js';
import {createGame,createDemo} from '../docs/engine.js';
const learned={passed:[0,1,2,3,4,5]};assert(allKnowledgePassed(learned));assert(!allKnowledgePassed({passed:[0,1,2,3,4,4]}));
const draft=assessmentConfig(),untouched=createGame(draft);untouched.advance(181);assert(untouched.s.blocked);assert(!passedAssessment(learned,untouched.s));
const g=createGame(defaultConfig());g.advance(181);assert(passedAssessment(learned,g.s));assert(!passedAssessment({passed:[0,1,2,3,4]},g.s));
const early=createGame(defaultConfig());early.advance(90);early.finish();assert(!passedAssessment(learned,early.s));
for(const lesson of LESSONS)for(const kind of lesson.demos){const demo=createDemo(kind);if(['check','take','pack','deliver','wait'].includes(kind))demo.manual(kind);demo.advance(35);assert(!demo.s.blocked,kind);assert(demo.s.calls>0||kind==='llm',kind)}
console.log('Passed: progressive model/tools/agent curriculum, actual demos, unfinished assessment, full profitable shift and early-ending rejection.');
