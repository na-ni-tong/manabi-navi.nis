/* Browser / Node共通の確認ルート。答えは端末内で処理し、外部へ送信しません。 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ManabiDiagnostic=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 function replay(topic,skills,answers){
  if(!topic?.checkpoints?.length)throw Error('確認項目がありません');
  let rootIndex=0,id=topic.checkpoints[0];const stack=[],trace=[],known=new Set();
  function node(){const s=skills[id];if(!s)throw Error('不明な単元: '+id);return s;}
  for(let index=0;index<answers.length;index++){
   if(index>250)throw Error('確認ルートが長すぎます');
   const a=answers[index];if(!['yes','no','unlearned'].includes(a))throw Error('不明な回答');
   const skill=node();trace.push({id,answer:a,index});
   if(a==='unlearned')return {type:'result',kind:'unlearned',skillId:id,trace,retryIndex:index};
   if(a==='no'){
    const remaining=skill.prerequisites.filter(p=>!known.has(p));
    if(remaining.length){stack.push({id,next:1,failedAt:index,remaining});id=remaining[0];}
    else return {type:'result',kind:'review',skillId:id,trace,retryIndex:index};
   }else{
    known.add(id);
    if(stack.length){
     const parent=stack[stack.length-1],pre=parent.remaining;
     while(parent.next<pre.length&&known.has(pre[parent.next]))parent.next++;
     if(parent.next<pre.length){id=pre[parent.next];parent.next++;}
     else return {type:'result',kind:'review',skillId:parent.id,trace,retryIndex:parent.failedAt};
    }else{
     rootIndex++;
     if(rootIndex>=topic.checkpoints.length)return {type:'result',kind:'application',trace,retryIndex:0};
     id=topic.checkpoints[rootIndex];
    }
   }
  }
  return {type:'question',skillId:id,trace,rootIndex,depth:stack.length};
 }
 function validate(topics,skills){
  const errors=[];const ids=new Set();
  for(const t of topics){if(ids.has(t.id))errors.push('重複項目 '+t.id);ids.add(t.id);if(!t.checkpoints?.length)errors.push('確認なし '+t.id);for(const id of t.checkpoints||[])if(!skills[id])errors.push('不明な確認 '+t.id+':'+id);}
  const seen=new Set(),active=new Set();
  function visit(id){if(active.has(id)){errors.push('循環 '+id);return;}if(seen.has(id))return;const n=skills[id];if(!n){errors.push('不明な前提 '+id);return;}active.add(id);for(const p of n.prerequisites)visit(p);active.delete(id);seen.add(id);}
  for(const [id,n] of Object.entries(skills)){for(const field of ['title','grade','unit','detail','question','answer','practice','returnCheck'])if(typeof n[field]!=='string'||!n[field].trim())errors.push('内容不足 '+id+':'+field);if(!Array.isArray(n.prerequisites))errors.push('前提不正 '+id);else visit(id);}
  return errors;
 }
 return {replay,validate};
});
