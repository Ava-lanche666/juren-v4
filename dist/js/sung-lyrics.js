import { letterToSound, syllabifySegments } from './vendor/chimera-midi.js?v=60';

const initials = {
  b:'p',p:'p,h',m:'m',f:'f',d:'t',t:'t,h',n:'n',l:'l',g:'k',k:'k,h',h:'x',
  j:'tʃ',q:'tʃ,h',x:'ç',zh:'tʃ',ch:'tʃ,h',sh:'ʂ',r:'ʒ',z:'ts',c:'ts,h',s:'s',
};
const finals = {
  a:'|a|',o:'|o|',e:'|ə|',ai:'|aɪ|',ei:'|eɪ|',ao:'|aʊ|',ou:'|oʊ|',
  an:'|a|n',en:'|ə|n',ang:'|ɑ|ŋ',eng:'|ə|ŋ',ong:'|ʊ|ŋ',er:'|ɝ|',
  i:'|i|',ia:'j|a|',ie:'j|ɛ|',iao:'j|aʊ|',iou:'j|oʊ|',ian:'j|ɛ|n',in:'|i|n',iang:'j|ɑ|ŋ',ing:'|i|ŋ',iong:'j|ʊ|ŋ',
  u:'|u|',ua:'w|a|',uo:'w|o|',uai:'w|aɪ|',uei:'w|eɪ|',uan:'w|a|n',uen:'w|ə|n',uang:'w|ɑ|ŋ',ueng:'w|ə|ŋ',
  v:'|y|',ve:'j|ɛ|',van:'j|ɛ|n',vn:'|y|n',ng:'|ə|ŋ',n:'|ə|n',m:'|ə|m',
};
const segment = list => list ? list.split(',').map(ipa=>({ipa})) : [];

function mandarin(spelling,text) {
  let first = /^(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])/.exec(spelling)?.[0] || '';
  let last = spelling.slice(first.length);
  if (first === 'w') { last = last.startsWith('u') ? last : 'u'+last; first = ''; }
  if (first === 'y') {
    last = last.startsWith('u') ? 'v'+last.slice(1) : last.startsWith('i') ? last : 'i'+last;
    first = '';
  }
  if (['j','q','x'].includes(first) && last.startsWith('u')) last = 'v'+last.slice(1);
  last = ({ iu:'iou',ui:'uei',un:'uen' })[last] || last;
  const specialI = last === 'i' && /^(zh|ch|sh|r|z|c|s)$/.test(first);
  const parts = (specialI ? '|ɨ|' : finals[last])?.split('|');
  if (!parts) throw Error('暂时无法为「'+text+'」生成普通话读音。');
  const [glide,vowel,coda] = parts;
  return {text,onset:[...segment(initials[first]),...segment(glide)],nucleus:{ipa:vowel},coda:segment(coda),wordEnd:true};
}

export async function singableWords(text) {
  const input = text.normalize('NFKC');
  if (/\p{N}/u.test(input)) throw Error('请用文字写出歌词里的数字。');
  const tokens = input.match(/\p{Script=Han}+|[a-z]+(?:'[a-z]+)*|(?<![a-z])[-—](?![a-z])/giu) || [];
  if (tokens.join('').length > 3000) throw Error('歌词过长，请分段输入。');
  const transcribe = /\p{Script=Han}/u.test(input) ? (await import('./vendor/pinyin.mjs')).pinyin : null;
  const output = [];
  for (const token of tokens) {
    if (token === '-' || token === '—') {
      if (!output.length) throw Error('延音符号前要有可演唱的字或音节。');
      output.push({...output.at(-1),onset:[],melisma:true});
    } else if (/\p{Script=Han}/u.test(token)) {
      const phonetics = transcribe(token,{toneType:'none',type:'array',v:true});
      [...token].forEach((char,index)=>output.push(mandarin(phonetics[index], char)));
    } else {
      const syllables = syllabifySegments(letterToSound(token.toLowerCase()));
      if (!syllables.length) throw Error('暂时无法为「'+token+'」生成读音。');
      syllables.forEach((syllable,index)=>output.push({...syllable,text:token,wordEnd:index===syllables.length-1}));
    }
  }
  if (!output.length) throw Error('请输入中文或英文歌词。');
  if (output.length > 2600) throw Error('音节太多，请分段输入。');
  return output;
}
