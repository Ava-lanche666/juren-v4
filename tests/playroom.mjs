import assert from 'node:assert/strict';
import { slots, upcoming, solve24, calc } from '../js/playroom.js';
import { activity } from '../js/moments.js';
const now = new Date(2026,11,31,9,1);
const date='2026-12-31';
const busy = [['08:15','09:15'],['09:00','10:20'],['10:50','21:15']].map(([start,end])=>({date,start,end}));
assert.deepEqual(slots(busy,30,now).slice(0,2),[{date,start:'10:20',end:'10:50'},{date,start:'21:15',end:'21:45'}]);
assert.equal(slots(busy,50,now)[0].date,'2027-01-01');
assert.equal(slots([],90,now)[0].start,'09:05');
assert.deepEqual(upcoming([{category:'exam',date:'2027-01-01',start:'12:00'},{category:'deadline',date,start:'08:00'},{category:'exam',date,start:'13:00',done:true}],now).map(x=>x.days),[1]);
assert.equal(activity({events:[],questions:[],playRounds:[{date}]},now).streak,1);
assert.equal(solve24([1,1,1,1]),null);
assert.equal(solve24([3,3,8,8]).length,3);
assert.ok(Number.isNaN(calc(1,'÷',0)));
let wins=0;
for(let a=1;a<=10;a++) for(let b=a;b<=10;b++) for(let c=b;c<=10;c++) for(let d=c;d<=10;d++) {
 const cards=[a,b,c,d];
 const solution=solve24(cards);
 if(!solution) continue;
 for(const step of solution){
  for(const n of [step.a,step.b]) {
   assert.ok(cards.includes(n));
   cards.splice(cards.indexOf(n),1);
  }
  cards.push(calc(step.a,step.op,step.b));
 }
 assert.equal(cards.length,1);
 assert.ok(Math.abs(cards[0]-24)<1e-8);
 wins++;
}
assert.equal(wins,566);
console.log('Passed planning, streak and 715 card combinations.',wins,'solvable.');
import { openMoments } from '../js/moments.js';
const rendered = new Error('rendered');
assert.throws(()=>openMoments({events:[],questions:[],playRounds:[{mode:'bits',seconds:12,perfect:true,date}]},({body})=>{
 assert.match(body,/成就印章 · 1 \/ 6/);
 assert.equal(body.match(/data-play=/g).length,6);
 assert.match(body,/最快 12 秒/);
 throw rendered;
}),e=>e===rendered);
