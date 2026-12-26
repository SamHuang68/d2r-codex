import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
const result=await build({stdin:{contents:`
export { skillPointBudget } from './src/engine/skills';
export { CHARACTER_CLASSES_DATA } from './src/data/classes';
export { CLASS_CODE_ZH } from './src/engine/classes';
export {setProfile} from './src/data/套裝流派';
export {engineItemsOf} from './src/components/simulator/v2/engineItems';
export {gameData} from './src/engine/data';
export {computeCharacter} from './src/engine/character';
export {ENGINE_CLASS_BY_CODE} from './src/engine/catalog';
export { stateFromPreset } from './src/data/presetState';
`,resolveDir:process.cwd()},bundle:true,platform:'node',format:'cjs',write:false});
const api={};
new Function('module','require',result.outputFiles[0].text)(api,createRequire(import.meta.url));
const {setProfile,stateFromPreset,engineItemsOf,gameData,computeCharacter,ENGINE_CLASS_BY_CODE}=api.exports;
for(const code of ['ama','sor','pal','nec','bar','dru','war','ass']){
 const {preset,set}=setProfile(code);
 const {snap,notes}=stateFromPreset(preset,true);
 const items=engineItemsOf(snap.equipped,snap.charms,'I',true);
 const result=computeCharacter(gameData,{className:ENGINE_CLASS_BY_CODE[code],level:snap.level,allocated:snap.alloc,items,difficulty:'hell',anyaScrolls:3,quests:{lifePotions:3}});
 console.log(code,notes,result.sets.map(x=>[x.name,x.full]));
 assert(result.sets.some(x=>x.id===set.id&&x.full));
 assert.equal(snap.skillPoints[snap.activeSkillId],20);
 assert.equal(Object.values(snap.skillPoints).reduce((a,b)=>a+b,0),api.exports.skillPointBudget(snap.level,snap.quests.skillPts),preset.name);
  assert.deepEqual(notes,[]);
}
