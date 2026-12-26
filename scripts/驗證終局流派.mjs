import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
const result=await build({stdin:{contents:`
export { CHARACTER_CLASSES_DATA } from './src/data/classes';
export { CLASS_CODE_ZH } from './src/engine/classes';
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
  assert.deepEqual(notes.filter(n=>!n.includes('Insufficient skill points')),[],build.name+JSON.stringify(notes));
  count++;
 }
}
assert.equal(count,24);
console.log('24 套終局流派解析通過');
