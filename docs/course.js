import {defaultConfig} from './catalog.js';
export function allKnowledgePassed(learned){return [0,1,2,3,4,5].every(i=>learned.passed.includes(i))}
export function assessmentConfig(){const config=defaultConfig();config.prompts=[];for(const key in config.tools)config.tools[key]=false;return config}
export function passedAssessment(learned,state){return allKnowledgePassed(learned)&&state.ended&&state.reason==='time'&&state.time===180&&state.completed>=3&&state.wrong<=1&&state.revenue>state.cost}
