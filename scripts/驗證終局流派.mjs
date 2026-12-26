import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
const result=await build({stdin:{contents:`
export { skillPointBudget } from './src/engine/skills';
export { CHARACTER_CLASSES_DATA } from './src/data/classes';
export { CLASS_CODE_ZH } from './src/engine/classes';
export { equippedErrors } from './src/components/simulator/v2/equipRules';
export { ENGINE_CLASS_BY_CODE } from './src/engine/catalog';
export { skillByName } from './src/engine/skills';
export { endgamePreset } from './src/data/endgame';
export { stateFromPreset } from './src/data/presetState';
`,resolveDir:process.cwd()},bundle:true,platform:'node',format:'cjs',write:false});
const api={};
new Function('module','require',result.outputFiles[0].text)(api,createRequire(import.meta.url));
const {CHARACTER_CLASSES_DATA,CLASS_CODE_ZH,endgamePreset,stateFromPreset}=api.exports;
let count=0;
for(const hero of CHARACTER_CLASSES_DATA){
 const code=Object.keys(CLASS_CODE_ZH).find(k=>CLASS_CODE_ZH[k]===hero.name);
 for(const build of hero.popularBuilds){
  const preset=endgamePreset(build.name,code);
  assert(preset,build.name);
  const {snap,notes}=stateFromPreset(preset,true);
  assert(snap.skillPoints[snap.activeSkillId]>0 && snap.equipped.weaponI,build.name);
  assert.equal(Object.values(snap.skillPoints).reduce((a,b)=>a+b,0),api.exports.skillPointBudget(snap.level,snap.quests.skillPts),preset.name);
  assert.deepEqual(notes,[],build.name+JSON.stringify(notes));
  assert.deepEqual(api.exports.equippedErrors(snap.equipped,api.exports.ENGINE_CLASS_BY_CODE[code]),[],build.name);
  const required={
    'ama-multishot':{Valkyrie:20},'sor-blizzard':{'Cold Mastery':20},'sor-fire':{Warmth:20},
    'nec-summoner':{'Corpse Explosion':20},'pal-foh':{Conviction:20},'dru-fire':{'Oak Sage':20},
    'ass-mosaic':{'Dragon Talon':1,'Dragon Claw':1},'bar-whirlwind':{'Battle Orders':20},
  };
  for(const [skill,points] of Object.entries(required[preset.build]??{})){
    assert(snap.skillPoints[api.exports.skillByName(skill).id]>=points,build.name+skill);
  }
  if(preset.build==='ama-multishot') assert.equal(snap.equipped.weaponI.entry.nameEn,'Faith');
  if(preset.build==='ass-mosaic') for(const k of ['weaponI','shieldI']) assert.equal(snap.equipped[k].entry.nameEn,'Mosaic');
  count++;
 }
}
assert.equal(count,24);
console.log('24 套終局流派解析通過');
