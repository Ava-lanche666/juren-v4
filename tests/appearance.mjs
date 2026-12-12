import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {bevels} from '../js/refraction.js';
import {sanitize,defaults,studyDefaults,visuals} from '../js/preferences.js';

for (const corrupt of [null,'',{}, {blur:NaN,alarm:42,duration:3,details:'false'}]) {
  assert.deepEqual(sanitize(corrupt),defaults);
}
const safe = sanitize({art:100,saturation:-1,details:false,grain:400,refraction:-1,duration:30,alarm:10});
assert.deepEqual([safe.art,safe.saturation,safe.details,safe.grain,safe.refraction,safe.duration,safe.alarm],[42,0,false,155,10,30,10]);
assert.match(studyDefaults([{value:0,label:'关闭'}],37),/data-tune="clock" value="37"/);
assert.match(visuals(),/data-tune="saturation"/);
const maps = new Set();
for (const mode of ['hairline','ice','crystal','star']) {
  for(const d of [65,100,155]){
    const data=bevels(196,175,mode,d,1.5);
    assert.equal(data.length,196*175*4);
    assert(data.every(Number.isFinite));
    const ridges=data.filter((v,i)=>i%4===3&&v>.12).length;
    assert(ridges>100&&ridges<196*175*.5);
    maps.add(ridges);
  }
}
assert.equal(maps.size,12);
const shell=read('sw.js','utf8'), css=read('assets/atelier.css','utf8');
for(const match of css.matchAll(/url\('\.\/(art\/[^']+)'\)/g)){
  const file='assets/'+match[1];
  assert(shell.includes("'./"+file+"'"));
  assert.deepEqual(read(file),read('dist/'+file));
}
for(const file of ['index.html','music.html','document.html','sw.js','assets/atelier.css','js/preferences.js','js/refraction.js','js/app.js','js/theme.js'])assert.deepEqual(read(file),read('dist/'+file));
console.log('Passed preferences, 12 displacement maps, art precache and release mirror checks.');
