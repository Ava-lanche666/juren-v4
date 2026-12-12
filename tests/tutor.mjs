import assert from 'node:assert/strict';
import { tutor, searchQuestions } from '../js/tutor.js';
import { chat } from '../js/ai.js';
import { releaseMath } from '../js/local-math.js?v=80';
const now=new Date(2026,11,31,16,32);
const state={events:[{date:'2027-01-01',start:'18:00',end:'19:10',title:'实验课'}],questions:[
  {id:'a',no:1,subject:'高等数学',tags:['极限'],text:'计算极限',correctAnswer:'1',nextReview:'2026-12-01',analysis:{steps:['先化简']}},
  {id:'b',no:2,subject:'线性代数',tags:['矩阵'],text:'求矩阵的秩',nextReview:'2027-01-01'}
],chats:[],profile:{}};
function send(text) {
  const response=tutor(text,state,now);
  assert.ok(response,text);
  state.chats.push({role:'assistant',context:response.context});
  return response;
}
assert.equal(send('明天安排50分钟学习高数').context.slot.end,'08:50');
const shifted=send('改成晚上30分钟');
assert.deepEqual(shifted.context.slot,{date:'2027-01-01',start:'19:15',end:'19:45',title:'重做错题 #1 · 计算极限'});
assert.equal(send('换到明天上午').context.slot.start,'07:00');
assert.match(send('找出到期错题').text,/找到 1 道/);
assert.match(send('#1 提示').text,/先化简/);
assert.match(send('看答案').text,/答案：1/);
assert.equal(searchQuestions(state.questions,'线代','2026-12-31')[0].id,'b');
assert.equal(send('求秩 [[1,2,3],[2,4,6],[0,1,1]]').context.rank,2);
assert.match(send('那自由变量呢').text,/自由变量，所以有 1 个/);
assert.match(send('矩阵消元 2 1;0 0').text,/1\/2/);
assert.equal(send('求秩 0 0;0 0').context.rank,0);
assert.match(send('求秩 1 2;3').text,/每项最多/);
assert.match(send('十六进制FF转二进制').text,/11111111/);
assert.match(send('二进制102转十进制').text,/检查数字/);
for(const subject of ['矩阵','指针','导数','积分']){
  const problem=send('考我'+subject);
  assert.equal(problem.context.kind,'quiz');
  assert.equal(send('提示').context.answer,problem.context.answer);
  assert.match(send(String(problem.context.answer)).text,/答对了/);
  assert.equal(send('再来一题').context.topic,problem.context.topic);
  assert.match(send('-1').text,/正确答案/);
}
state.chats=[];
let loads=0;
globalThis.Worker=class {
  constructor(){loads++}
  postMessage({source}){queueMicrotask(()=>this.onmessage({data:{result:source==='x^(3)'?'3*x^2':source==='3*x^2'?'6*x':'?'}}))}
  terminate(){}
};
for(const [msg,answer] of [['对x³求导','3*x^2'],['再求导','6*x']]){
  const response=await chat(msg,state);
  assert.equal(response.context.result,answer);
  state.chats.push({role:'assistant',context:response.context});
}
assert.equal(loads,1);
releaseMath();
let downloads=0;
globalThis.LanguageModel={availability:async()=>'downloadable',create:async()=>{downloads++}};
assert.equal((await chat('什么是自然语言处理',state)).engine,'local');
assert.equal(downloads,0);
globalThis.LanguageModel={availability:async()=>'available',create:async()=>({prompt:async()=>'本机回答',destroy(){}})};
assert.equal((await chat('什么是自然语言处理',state)).engine,'device');
console.log('Passed local tutor, math routing, device adapter and worker reuse checks.');
