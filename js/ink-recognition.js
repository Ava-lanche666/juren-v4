import { features } from './vendor/ink2latex/features.js';
import { split_lines } from './vendor/ink2latex/photo.js';
import { refineTwoAndZ } from './ink-two-z.js?v=67';

const functions = /(^|[^a-z\\])(arcsin|arccos|arctan|sinh|cosh|tanh|lim|sin|cos|tan|log|exp|ln)(?![a-z])/gi;

function latexOf(tokens, labels) {
  return tokens.slice(1,-1).map(i=>labels[i]).reduce((latex, token) =>
    latex + (/\\[A-Za-z]+$/.test(latex) && /^[A-Za-z]/.test(token) ? ' ' : '') + token, ''
  ).replace(functions, '$1\\$2');
}
const rank = beam => beam.score / Math.pow((5 + beam.tokens.length)/6,.62);

async function decode(ort, decoder, memory, memoryMask, beam, count) {
  const previous = new ort.Tensor('int64', BigInt64Array.from(beam.tokens,BigInt), [1,beam.tokens.length]);
  let prediction;
  try {
    prediction = await decoder.run({previous_tokens:previous,memory,memory_mask:memoryMask});
    const logits=prediction.logits.data;
    const best=Array.from({length:logits.length-2},(_,i)=>i+2)
      .sort((a,b)=>logits[b]-logits[a]).slice(0,count);
    const max=logits[best[0]];
    const divisor=Math.log(logits.reduce((acc,logit)=>acc+Math.exp(logit-max),0));
    return best.map(id=>({tokens:[...beam.tokens,id],score:beam.score+logits[id]-max-divisor,done:id===2}));
  } finally { previous.dispose(); prediction?.logits.dispose(); }
}

async function readLine(ort, encoder, decoder, labels, strokes, width) {
  const points=features(strokes);
  const tensor=new ort.Tensor('float32',Float32Array.from(points.flat()),[1,points.length,8]);
  const mask=new ort.Tensor('bool',new Uint8Array(points.length).fill(1),[1,points.length]);
  let encoded;
  try { encoded=await encoder.run({points:tensor,point_mask:mask}); }
  finally { tensor.dispose(); mask.dispose(); }
  const {memory,memory_mask:memoryMask}=encoded;
  try {
    let beams=[{tokens:[1],score:0,done:false}];
    for(let step=0;step<120;step++) {
      const candidates=[];
      for(const beam of beams) {
        if(beam.done) candidates.push(beam);
        else candidates.push(...await decode(ort,decoder,memory,memoryMask,beam,width));
      }
      beams=candidates.sort((a,b)=>rank(b)-rank(a)).slice(0,width);
      if(beams.every(beam=>beam.done)) break;
    }
    return beams.filter(beam=>beam.done).map(beam=>latexOf(beam.tokens,labels)).filter(Boolean);
  } finally { memory.dispose(); memoryMask.dispose(); }
}

export async function readInkOptions(ort,encoder,decoder,labels,strokes,{width=3}={}) {
  const lines=split_lines(strokes.filter(stroke=>stroke.length));
  if(!lines.length || !lines[0].length) throw Error('请先手写算式。');
  if(lines.length>6) throw Error('请每次识别不超过六行公式。');
  const output=[];
  for(const line of lines) {
    const options=await readLine(ort,encoder,decoder,labels,line,width);
    if(!options.length) throw Error('算式没有可靠识别结果，请重试或分段写。');
    output.push(refineTwoAndZ([...new Set(options)], line));
  }
  const primary = output.map(options=>options[0]);
  const alternatives = output.flatMap((options,row) => options.slice(1).map(option =>
    primary.map((line,index) => index === row ? option : line).join('\n')));
  return [...new Set([primary.join('\n'),...alternatives])].slice(0,6);
}

export async function readInk(...params) { return (await readInkOptions(...params))[0]; }
