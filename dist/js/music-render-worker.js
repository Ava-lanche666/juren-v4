import { singableWords } from './sung-lyrics.js?v=62';
import { Midi, parseMidi, HumanVoice, BODY_FEMALE, midiToHz, planSong, letterToSound, syllabifySegments } from './vendor/chimera-midi.js?v=60';

const rate = 24000;
const maxSeconds = 360;

async function melodyFrom(bytes) {
  const view = new DataView(bytes);
  if (view.byteLength < 14 || view.getUint32(0) !== 0x4d546864 || view.getUint16(8) > 1 || view.getUint16(12) >= 0x8000) {
    throw Error('请选择标准 MIDI 文件（格式 0 或 1）。');
  }
  const midi = new Midi(bytes);
  const { tracks } = parseMidi(new Uint8Array(bytes));
  const lyrics = new Map();
  for (const track of tracks) {
    let tick = 0;
    for (const event of track) {
      tick += event.deltaTime;
      if (event.type !== 'lyrics' && !(event.type === 'text' && /^[\\/]/.test(event.text || ''))) continue;
      const word = event.text.replace(/^[/\\]+|[-_]+$/g, '').trim();
      if (!word || word.startsWith('@') || !/[\p{Script=Han}a-z]/iu.test(word)) continue;
      try {
        const syllables = await singableWords(word);
        if (syllables.length) lyrics.set(tick, syllables);
      } catch { /* Unsupported lyric event; retain other usable events. */ }
    }
  }
  const candidates = midi.tracks.filter(track => !track.instrument.percussion && track.notes.length >= 3).map(track => {
    const lyricMatches = track.notes.filter(note => lyrics.get(note.ticks)).length;
    const lead = /melody|lead|vocal|voice|sing/i.test(track.name) || [52, 53, 54].includes(track.instrument.number);
    const averagePitch = track.notes.reduce((sum, note) => sum + note.midi, 0) / track.notes.length;
    return { track, rank: (lead ? 60 : 0) + (lyricMatches / track.notes.length) * 35 + averagePitch + Math.min(track.notes.length / 10, 10) };
  });
  candidates.sort((a, b) => b.rank - a.rank);
  if (!candidates.length) throw Error('曲谱里没有足够的旋律音符。');

  // For chords, sing the highest voice on each beat and finish it before the next attack.
  const attacks = new Map();
  for (const note of candidates[0].track.notes) {
    if (note.duration < .045) continue;
    if (note.midi > (attacks.get(note.ticks)?.midi ?? -1)) attacks.set(note.ticks, note);
  }
  const notes = [...attacks.values()].sort((a, b) => a.time - b.time);
  if (notes.length < 3) throw Error('曲谱里没有足够的可演唱音符。');
  const first = notes[0].time;
  const last = notes.at(-1);
  const duration = last.time + last.duration - first;
  if (!Number.isFinite(duration) || duration <= 0 || duration > maxSeconds || notes.length > 2600) throw Error('请选择 6 分钟、2600 个旋律音符以内的曲谱。');
  const mean = notes.reduce((sum, note) => sum + note.midi, 0) / notes.length;
  const shift = mean > 77 ? -12 : mean < 55 ? 12 : 0;
  let hasLyrics = false;
  let previous;
  let pending = [];
  const melody = notes.map((note, i) => {
    const next = notes[i + 1];
    const span = Math.min(note.duration, (next?.time ?? Infinity) - note.time);
    if (lyrics.has(note.ticks)) pending = [...lyrics.get(note.ticks)];
    const syl = pending.shift();
    if (syl) { hasLyrics = true; previous = syl; }
    const carried = previous ? {...previous,onset:[],melisma:true} : {text:'啦',onset:[],nucleus:{ipa:'a'},coda:[]};
    return {
      time: note.time - first,
      midi: Math.max(42, Math.min(88, note.midi + shift)),
      beats: span,
      gap: next ? next.time - note.time - span : Infinity,
      syl: { ...(syl || carried), wordEnd:true },
    };
  });
  return { melody, duration, hasLyrics };
}

function wave(samples) {
  let peak = 0;
  for (const value of samples) {
    if (!Number.isFinite(value)) throw Error('这份曲谱合成失败，请尝试另一个版本。');
    peak = Math.max(peak, Math.abs(value));
  }
  if (peak < .005) throw Error('没有合成出可听的旋律，请尝试另一个曲谱。');
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const data = new DataView(buffer);
  for (const [offset, name] of [[0,'RIFF'],[8,'WAVE'],[12,'fmt '],[36,'data']]) {
    for (let i = 0; i < 4; i++) data.setUint8(offset + i, name.charCodeAt(i));
  }
  for (const [offset, number] of [[4, buffer.byteLength - 8],[16, 16],[24, rate],[28, rate * 2],[40, samples.length * 2]]) data.setUint32(offset, number, true);
  for (const [offset, number] of [[20,1],[22,1],[32,2],[34,16]]) data.setUint16(offset, number, true);
  const scale = 26000 / peak;
  for (let i = 0; i < samples.length; i++) data.setInt16(44 + i * 2, samples[i] * scale, true);
  return buffer;
}

function createVoice(midi) {
  const voice = new HumanVoice({ fsOut:rate, body:BODY_FEMALE, oversample:4 });
  voice.setSource({ f0:midiToHz(midi), voiced:true, pressure:8, tension:.42, roughness:.035, drift:1.5 });
  return voice;
}

function resonance(gestures, nasal) {
  if (!nasal) return gestures;
  // A small velum opening adds a real nasal tract resonance to sung vowels.
  return gestures.concat(gestures.filter(gesture => gesture.label === 'pitch').map(gesture => ({
    ...gesture, strength:2.4, targets:{velum:.13}, label:'nasal color',
  })));
}

function sampledVowel(midi, nasal) {
  const voice = createVoice(midi);
  const note = { midi, beats:.35, syl:{ text:'呜', onset:[], nucleus:{ipa:'u'}, coda:[], wordEnd:true, phraseEnd:true } };
  const gestures = planSong([note], {body:'female', bpm:60, t0:.09, vibrato:0}).gestures;
  voice.schedule(resonance(gestures,nasal));
  const recording = new Float32Array(Math.ceil(rate * .28));
  voice.render(recording,0,recording.length);
  const period = rate / midiToHz(midi);
  const start = Math.round(rate * .19);
  const length = Math.round(period * Math.max(1, Math.round(920 / period)));
  return recording.slice(start,start+length+18);
}

function renderQuick(melody,duration,nasal,progress) {
  const output = new Float32Array(Math.ceil(rate * (duration + .32)));
  const vowels = new Map();
  let smooth = 0;
  for (let j = 0; j < melody.length; j++) {
    const note = melody[j];
    if (!vowels.has(note.midi)) vowels.set(note.midi,sampledVowel(note.midi,nasal));
    const wave = vowels.get(note.midi);
    const start = Math.round((note.time + .12) * rate);
    const samples = Math.min(output.length-start, Math.max(1,Math.round(note.beats * rate)));
    const fadeIn = Math.min(Math.round(rate * .024),samples*.30);
    const fadeOut = Math.min(Math.round(rate * .047),samples*.42);
    const blend = Math.min(18,Math.floor(wave.length/8));
    const loop = wave.length-blend;
    for (let i = 0; i < samples; i++) {
      const position = i % loop;
      const vocal = i >= loop && position < blend ?
        (wave[position] * position + wave[loop+position]*(blend-position))/blend : wave[position];
      smooth += (vocal-smooth)*.39;
      const envelope = Math.min(1, i/fadeIn, (samples-1-i)/fadeOut);
      output[start+i] += smooth*envelope;
    }
    if (j % 12 === 0) progress(j/melody.length);
  }
  return output;
}

async function render(bytes, {nasal = false, mode = 'auto', words = '', preview = false, tempo = 100, transpose = 0} = {}, progress) {
  let { melody, duration, hasLyrics } = await melodyFrom(bytes);
  const speed=Math.min(130,Math.max(70,Number(tempo)||100))/100;
  const shift=Math.round(Math.min(12,Math.max(-12,Number(transpose)||0)));
  duration/=speed;
  for (const note of melody) {
    note.time/=speed;
    note.beats/=speed;
    note.gap/=speed;
    note.midi=Math.min(88,Math.max(42,note.midi+shift));
  }
  let lyricCount = 0;
  let excerpt = false;
  if (mode === 'custom') {
    const notes = await singableWords(words);
    if (notes.length > melody.length) throw Error('歌词需要 '+notes.length+' 个音符，这份曲谱的主旋律只有 '+melody.length+' 个。请减少歌词或换一份曲谱。');
    excerpt = notes.length < melody.length;
    melody = melody.slice(0,notes.length).map((note,index)=>({...note,syl:notes[index]}));
    const last = melody.at(-1);
    last.gap = Infinity;
    duration = last.time + last.beats;
    hasLyrics = true;
    lyricCount = notes.filter(note=>!note.melisma).length;
  }
  if (!preview && duration > maxSeconds) throw Error('降速后超过 6 分钟，请提高速度或先试听。');
  if (preview && duration > 15) {
    melody = melody.filter(note => note.time < 15).map(note => ({...note, beats:Math.min(note.beats,15-note.time)}));
    melody.at(-1).gap = Infinity;
    duration = 15;
    excerpt = true;
    if (mode === 'custom') lyricCount = melody.filter(note=>!note.syl.melisma).length;
  }
  if (mode === 'midi' && !hasLyrics) throw Error('这份 MIDI 没有可直接演唱的歌词。请选择「自己填歌词」，或换一份带歌词的曲谱。');
  if (!hasLyrics || mode === 'hum') return { buffer:wave(renderQuick(melody,duration,nasal,progress)), hasLyrics:false };
  // Preserve the engine's 96 kHz simulation rate while exporting compact 24 kHz audio.
  const voice = createVoice(melody[0].midi);
  let phrase = [];
  const gestures = [];
  for (let i=0; i<melody.length; i++) {
    const note = melody[i];
    phrase.push(note);
    const next = melody[i+1];
    if (next && (next.syl.melisma || (note.gap < .12 && phrase.length < 12))) {
      note.beats += note.gap;
      continue;
    }
    note.syl.phraseEnd = true;
    gestures.push(...resonance(planSong(phrase, {body:'female', bpm:60, t0:.3 + phrase[0].time, vibrato:12}).gestures,nasal));
    phrase = [];
  }
  gestures.sort((a, b) => a.t0 - a.rampIn - (b.t0 - b.rampIn));
  let nextGesture = 0;
  const samples = new Float32Array(Math.ceil(rate * (duration + .7)));
  const block = 256;
  for (let i = 0; i < samples.length; i += block) {
    const start = nextGesture;
    const horizon = (i + block * 2) / rate;
    while (nextGesture < gestures.length && gestures[nextGesture].t0 - gestures[nextGesture].rampIn <= horizon) nextGesture++;
    if (start < nextGesture) voice.schedule(gestures.slice(start, nextGesture));
    voice.render(samples, i, Math.min(block, samples.length - i));
    if (i % (block * 64) === 0) progress(i / samples.length);
  }
  return { buffer:wave(samples), hasLyrics, lyricCount, excerpt };
}

self.onmessage = async ({data}) => {
  try {
    const result = await render(data.bytes, data, progress => self.postMessage({ progress }));
    self.postMessage(result, [result.buffer]);
  } catch (error) {
    self.postMessage({ error:error.message || '这份曲谱无法合成。' });
  }
};
