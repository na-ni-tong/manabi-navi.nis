const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const env={window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../data.js'),'utf8'),env);
const topics=env.window.MANABI_DATA,skills=env.window.MANABI_SKILLS;
const {replay,validate}=require('../diagnostic.js');
const topic=id=>topics.find(t=>t.id===id);
function run(id,choose){const answers=[];for(let n=0;n<251;n++){const flow=replay(topic(id),skills,answers);if(flow.type==='result')return {flow,answers};answers.push(choose(flow,n));}throw Error('did not terminate');}
test('42 topics and every reference has complete content; no dependency cycles',()=>{assert.equal(topics.length,42);const routes=topics.flatMap(t=>[t,...(t.variants||[]).map(v=>({...t,...v,id:t.id+':'+v.key}))]);assert.deepEqual(validate(routes,skills),[]);});
test('quadratic difficulty goes down to expansion, distributive law, then signed multiplication',()=>{
 const t=topic('M10');assert.equal(replay(t,skills,[]).skillId,'n_square');
 assert.equal(replay(t,skills,['no']).skillId,'n_expand');
 assert.equal(replay(t,skills,['no','no']).skillId,'n_dist');
 assert.equal(replay(t,skills,['no','no','no']).skillId,'n_smul');
});
test('if expansion and collecting terms work, recommend completing the square',()=>{const r=replay(topic('M10'),skills,['no','yes','yes']);assert.equal(r.kind,'review');assert.equal(r.skillId,'n_square');assert.equal(r.retryIndex,0);});
test('a passed foundation is not asked again when a later skill fails',()=>{const r=replay(topic('M10'),skills,['yes','no']);assert.equal(r.type,'question');assert.equal(r.skillId,'n_coords');});
test('passing the full original checklist does not claim mastery or prescribe an unrelated lower unit',()=>{for(const t of topics){const r=run(t.id,()=> 'yes');assert.equal(r.flow.kind,'application',t.id);assert.ok(t.application.detail);}});
test('every all-difficult path terminates in a concrete grade, unit and detail',()=>{for(const t of topics){const {flow}=run(t.id,()=> 'no');assert.equal(flow.kind,'review',t.id);const s=skills[flow.skillId];assert.ok(s.grade&&s.unit&&s.detail);}});
test('unknown / not-yet-taught is separate from a wrong answer',()=>{const r=replay(topic('M10'),skills,['unlearned']);assert.equal(r.kind,'unlearned');assert.equal(r.skillId,'n_square');});
test('retrying begins at the failed skill, not at the first question',()=>{const {flow,answers}=run('M10',f=>f.skillId==='n_dist'?'yes':'no');assert.equal(flow.kind,'review');assert.ok(flow.retryIndex>=0);const retry=replay(topic('M10'),skills,answers.slice(0,flow.retryIndex));assert.equal(retry.skillId,flow.skillId);});
test('Japanese writing separates question reading, evidence, and sentence construction',()=>{const t=topic('J08');assert.equal(replay(t,skills,[]).skillId,'j_question');assert.equal(replay(t,skills,['yes']).skillId,'j_find');assert.equal(replay(t,skills,['yes','yes']).skillId,'j_write');assert.equal(replay(t,skills,['no']).skillId,'j_sentence');});
test('English long sentence can return to subject and verb then vocabulary and letters',()=>{const t=topic('E06');assert.equal(replay(t,skills,[]).skillId,'e_sv');assert.equal(replay(t,skills,['no']).skillId,'e_words');assert.equal(replay(t,skills,['no','no']).skillId,'e_alphabet');});
test('all yes/no branches of every topic terminate, and retry returns to the right skill',()=>{
 let paths=0;function walk(t,a){assert.ok(a.length<40,t.id);const f=replay(t,skills,a);if(f.type==='result'){paths++;if(f.kind==='review')assert.equal(replay(t,skills,a.slice(0,f.retryIndex)).skillId,f.skillId);return;}walk(t,[...a,'yes']);walk(t,[...a,'no']);}for(const t of topics){walk(t,[]);for(const v of t.variants||[])walk({...t,...v},[]);}console.log('Verified branching paths:',paths);assert.ok(paths>200);
});
