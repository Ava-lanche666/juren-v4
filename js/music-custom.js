import { catalog, revision } from './music-index.js?v=61';

const maxSize = 2 * 1024 * 1024;
const searchAliases = new Map([
  ['泰勒斯威夫特','Taylor Swift'], ['霉霉','Taylor Swift'], ['披头士','Beatles'], ['迈克尔杰克逊','Michael Jackson'],
  ['阿黛尔','Adele'], ['比伯','Justin Bieber'], ['酷玩乐队','Coldplay'], ['黄老板','Ed Sheeran'],
  ['贝多芬','Beethoven'], ['肖邦','Chopin'], ['莫扎特','Mozart'], ['巴赫','Bach'], ['久石让','Joe Hisaishi'],
  ['致爱丽丝', 'Fur Elise'], ['欢乐颂', 'Ode to Joy'], ['小星星', 'Twinkle Twinkle Little Star'],
  ['卡农', 'Pachelbel Canon'], ['茉莉花', 'Mo Li Hua'], ['生日快乐', 'Happy Birthday to You'],
  ['月光奏鸣曲','Moonlight Sonata'], ['天空之城','Castle in the Sky'], ['千与千寻','Spirited Away'], ['今夜无人入睡','Nessun dorma'],
]);

async function commonsScores(terms, signal) {
  const api = new URL('https://commons.wikimedia.org/w/api.php');
  api.search = new URLSearchParams({
    action:'query', format:'json', formatversion:'2', origin:'*',
    generator:'search', gsrnamespace:'6', gsrlimit:'30',
    gsrsearch:terms + ' filetype:audio intitle:/\\.midi?$/i',
    prop:'imageinfo', iiprop:'url|mime|size',
  }).toString();
  const response = await fetch(api, { signal, credentials:'omit' });
  if (!response.ok) throw Error('曲谱搜索暂时不可用。');
  const data = await response.json();
  if (data.error) throw Error('曲谱搜索暂时不可用。');
  return (data.query?.pages || []).sort((a, b) => a.index - b.index).flatMap(page => {
    const file = page.imageinfo?.[0];
    if (!file?.url || file.size > maxSize || !/\.midi?$/i.test(page.title)) return [];
    const url = new URL(file.url);
    if (url.origin !== 'https://upload.wikimedia.org') return [];
    url.search = '';
    return [{ provider:'维基共享资源', title:page.title.slice(5).replace(/\.midi?$/i, ''), url:url.href,
      source:'https://commons.wikimedia.org/wiki/' + encodeURIComponent(page.title.replaceAll(' ', '_')) }];
  });
}

async function archiveScores(terms, signal) {
  const api = new URL('https://archive.org/advancedsearch.php');
  api.search = new URLSearchParams([
    ['q','format:MIDI AND "' + terms + '"'], ['output','json'], ['rows','16'],
    ['fl[]','identifier'], ['fl[]','title'],
  ]).toString();
  const options = {signal, credentials:'omit'};
  const response = await fetch(api,options);
  if (!response.ok) throw Error('互联网档案馆暂时不可用。');
  const data = await response.json();
  if (!Array.isArray(data.response?.docs)) throw Error('互联网档案馆暂时不可用。');
  const words = terms.toLowerCase().split(/\s+/).filter(word => word.length > 1 && !['the','and','by'].includes(word));
  const rank = title => words.filter(word => title.toLowerCase().includes(word)).length;
  const matches = await Promise.allSettled(data.response.docs
    .filter(item => /^[\w.-]+$/.test(item.identifier) && typeof item.title === 'string')
    .sort((a,b) => rank(b.title)-rank(a.title))
    .slice(0,8).map(async item => {
      const response = await fetch('https://archive.org/metadata/' + item.identifier, options);
      if (!response.ok) return [];
      const { files = [] } = await response.json();
      return files.filter(file => /\.(?:midi?|kar)$/i.test(file.name) && !file.private && Number(file.size) <= maxSize)
        .sort((a,b) => rank(b.name)-rank(a.name))
        .filter(file => rank(file.name) > 0 || rank(item.title) > 0)
        .slice(0,3).map(file => ({
          provider:'互联网档案馆',
          title:file.name.split('/').at(-1).replace(/\.(?:midi?|kar)$/i,''),
          source:'https://archive.org/details/' + item.identifier,
          url:'https://archive.org/download/' + item.identifier + '/' + file.name.split('/').map(encodeURIComponent).join('/'),
        }));
    }));
  return matches.flatMap(result => result.status === 'fulfilled' ? result.value : []);
}

const popRevision='d83e6edba6872a704f5d3b8b32f5cb540088dae6';
const popRepo='music-x-lab/POP909-Dataset';
const compact = value => value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
export async function popScores(query) {
  const parts=query.split(/\s+/).map(compact).filter(Boolean);
  if(!parts.length)return [];
  const {songs}=await import('./pop909.js?v=83');
  const term=parts.join('');
  const matches=[];
  songs.forEach(([name,artist,versions,pinyin,initials],index)=>{
    const song=compact(name), singer=compact(artist);
    const keys=[song+singer,singer+song,pinyin,initials];
    if(!parts.every(word=>keys.some(key=>key.includes(word))))return;
    const rank=song===term?5:singer===term?4:song.includes(term)?3:singer.includes(term)?2:1;
    const id=String(index+1).padStart(3,'0');
    const path='POP909/'+id+'/';
    matches.push({title:name+' · '+artist,provider:'POP909',rank,versions,
      source:'https://github.com/'+popRepo+'/tree/'+popRevision+'/'+path,
      url:'https://raw.githubusercontent.com/'+popRepo+'/'+popRevision+'/'+path+id+'.mid'});
  });
  return matches.sort((a,b)=>b.rank-a.rank);
}

export function versionURL(score,version){
  if(!version || !score.versions?.includes(Number(version)))return score.url;
  return score.url.replace(/(\d{3})\.mid$/, 'versions/$1-v'+Number(version)+'.mid');
}

async function downloadScore(url,signal){
  const urls=[url];
  if(url.startsWith('https://raw.githubusercontent.com/')){
    const [owner,repo,rev,...path]=new URL(url).pathname.slice(1).split('/');
    urls.push('https://cdn.jsdelivr.net/gh/'+owner+'/'+repo+'@'+rev+'/'+path.join('/'));
  }
  for(const address of urls){
    const controller=new AbortController();
    const abort=()=>controller.abort();
    if(signal.aborted)throw new DOMException('Canceled','AbortError');
    signal.addEventListener('abort',abort,{once:true});
    const timer=setTimeout(abort,8000);
    try {
      const response=await fetch(address,{signal:controller.signal,credentials:'omit'});
      if(!response.ok || Number(response.headers.get('content-length'))>maxSize)continue;
      const bytes=await response.arrayBuffer();
      if(bytes.byteLength<=maxSize && bytes.byteLength>=14 && new DataView(bytes).getUint32(0)===0x4d546864)return bytes;
    } catch {
      if(signal.aborted)throw new DOMException('Canceled','AbortError');
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort',abort);
    }
  }
  throw Error('无法读取这份曲谱，请换个版本，或通过来源链接下载 MIDI 后导入。');
}

async function recordings(query,signal){
  const base='https://itunes.apple.com/search?';
  const params=new URLSearchParams({term:query,country:'us',entity:'song',media:'music',limit:'35'});
  const response=await fetch(base+params,{signal,credentials:'omit'});
  if(!response.ok)throw Error('暂时无法查询 Apple Music。');
  const data=await response.json();
  return data.results.filter(track=>track.trackViewUrl?.startsWith('https://music.apple.com/')).map(track=>({
    title:track.trackName+' · '+track.artistName,provider:'Apple Music',
    url:track.trackViewUrl,source:track.trackViewUrl,external:true
  }));
}

function billboardScores(terms) {
  const normalize = value => value.toLowerCase().normalize('NFKD').replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const term = normalize(searchAliases.get(terms)||terms);
  if (!term) return [];
  const parts = term.split(' ').filter(Boolean);
  return catalog.map(([title,artist,year,position]) => {
    const song = normalize(title);
    const artistName = normalize(artist);
    const rank = song === term ? 4 : song.includes(term) ? 3 : artistName.includes(term) || String(year)===term ? 2 :
      parts.length > 1 && parts.every(part => (song+' '+artistName).split(' ').includes(part)) ? 1 : 0;
    const stem = year+'_'+String(position).padStart(2,'0');
    return {rank,title:title+' · '+artist,provider:'公告牌曲谱库',
      source:'https://github.com/madelinehamilton/BiMMuDa/tree/'+revision+'/bimmuda_dataset/'+year+'/'+position,
      url:'https://raw.githubusercontent.com/madelinehamilton/BiMMuDa/'+revision+'/bimmuda_dataset/'+year+'/'+position+'/'+stem+'_full.mid'};
  }).filter(score=>score.rank).sort((a,b)=>b.rank-a.rank);
}

export async function searchScores(query, signal, update = () => {}) {
  const terms = (searchAliases.get(query.normalize('NFKC').trim()) || query.normalize('NFKC')).replace(/[^\p{L}\p{N}\s'-]/gu, ' ').trim();
  if (!terms) return [];
  const featured = billboardScores(terms);
  const collected = new Set();
  function emit(scores) {
    const added = scores.filter(score=>{ if (collected.has(score.url)) return false; collected.add(score.url); return true; });
    if (!signal.aborted && added.length) update(added);
    return added;
  }
  emit(featured);
  const pop=await popScores(query).catch(()=>[]);
  emit(pop);
  if(signal.aborted)return [];
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal.addEventListener('abort', abort, {once:true});
  if (signal.aborted) abort();
  const timer = setTimeout(abort, 8000);
  const shortSignal = controller.signal;
  const original = query.normalize('NFKC').trim().replace(/[^\p{L}\p{N}\s'-]/gu,' ').trim();
  const variants = [...new Set([terms, original])].filter(Boolean);
  // Local results appear immediately; phonetic expansion must not delay other providers.
  const phonetic = /\p{Script=Han}/u.test(original) ? import('./vendor/pinyin.mjs').then(({pinyin}) => {
    const value = pinyin(original,{toneType:'none',type:'array',v:true}).join(' ').trim();
    return value && !variants.includes(value) && !shortSignal.aborted ? commonsScores(value,shortSignal).then(emit) : [];
  }).catch(() => []) : Promise.resolve([]);
  const sources = await Promise.allSettled([...variants.flatMap(term => [commonsScores(term,shortSignal).then(emit),archiveScores(term,shortSignal).then(emit)]), phonetic]).finally(() => { clearTimeout(timer); signal.removeEventListener('abort',abort); });
  if (!featured.length && !collected.size && sources.slice(0,variants.length*2).every(source=>source.status === 'rejected')) throw Error('曲谱来源暂时无法连接，可以导入本地 MIDI。');
  return [...featured,...pop,...sources.flatMap(source=>source.status === 'fulfilled' ? source.value : [])];
}

function synthesize(bytes, settings, signal, progress) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./music-render-worker.js?v=83', import.meta.url), { type:'module' });
    const cancel = () => finish(reject, new DOMException('Canceled', 'AbortError'));
    let settled = false;
    const timeout = setTimeout(() => finish(reject, Error('合成超时，请尝试较短曲谱或快速哼唱。')), 120000);
    function finish(settle, data) {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      signal.removeEventListener('abort', cancel);
      worker.terminate();
      settle(data);
    }
    if (signal.aborted) { cancel(); return; }
    signal.addEventListener('abort', cancel, { once:true });
    worker.onmessage = ({ data }) => {
      if (data.error) finish(reject, Error(data.error));
      else if (data.buffer) finish(resolve, data);
      else if (Number.isFinite(data.progress)) progress(data.progress);
    };
    worker.onerror = () => finish(reject, Error('合成引擎加载失败，请刷新后再试。'));
    worker.postMessage({bytes, ...settings}, [bytes]);
  });
}

export function bindCustomMusic(root, addTrack) {
  const form = root.querySelector('[data-score-search]');
  const status = root.querySelector('[data-score-status]');
  const results = root.querySelector('[data-score-results]');
  const cancel = root.querySelector('[data-score-cancel]');
  const input = root.querySelector('[data-score-file]');
  const voice = root.querySelector('[data-voice-mode]');
  const words = root.querySelector('[data-lyrics]');
  const lyricField = root.querySelector('[data-lyric-field]');
  voice.addEventListener('change', () => { lyricField.hidden = voice.value !== 'custom'; });
  let job,lastScore;

  function start(task) {
    job?.abort();
    const controller = new AbortController();
    job = controller;
    cancel.hidden = false;
    // Downloads and searches time out. The audio worker reports progress separately.
    const networkTimeout = setTimeout(() => controller.abort('timeout'), 18000);
    const downloaded = () => clearTimeout(networkTimeout);
    task(controller.signal, downloaded).catch(error => {
      if (job === controller) status.textContent = controller.signal.reason === 'timeout'
        ? '连接超时，请重试，或导入本地 MIDI。'
        : controller.signal.aborted ? '已取消。' : error.message;
    }).finally(() => {
      downloaded();
      if (job === controller) {
        job = null;
        cancel.hidden = true;
      }
    });
  }

  function makeTrack(title, read, source) {
    const settings = {tempo:Number(tempo.value),transpose:Number(transpose.value),nasal:root.querySelector('[data-nasal]').checked, mode:voice.value, words:words.value.trim(), preview:!!root.querySelector('[data-preview]')?.checked};
    if (settings.mode === 'custom' && !settings.words) {
      status.textContent = '请先填写歌词，再点「合成播放」。';
      words.closest('details').open=true;
      words.focus();
      return;
    }
    start(async (signal, downloaded) => {
      status.textContent = '正在读取曲谱…';
      const bytes = await read(signal);
      downloaded();
      if (signal.aborted) throw new DOMException('Canceled','AbortError');
      if (bytes.byteLength > maxSize) throw Error('请选择 2 MB 以内的 MIDI 曲谱。');
      lastScore={title,source,bytes:bytes.slice(0)};
      repeat.hidden=false;
      repeat.textContent='重新合成 · '+title;
      status.textContent = 'CHIMERA 正在合成 · 0%';
      const { buffer, hasLyrics, lyricCount, excerpt } = await synthesize(bytes, settings, signal, fraction => {
        if (!signal.aborted) status.textContent = 'CHIMERA 正在合成 · ' + Math.floor(fraction * 100) + '%';
      });
      if (signal.aborted) return;
      addTrack({
        id:crypto.randomUUID(), title, source,
        origin:(hasLyrics ? (excerpt ? '歌词演唱 · 片段' : '歌词演唱') : '快速哼唱') + (settings.preview ? ' · 15秒试听' : '') + (settings.nasal ? ' · 轻鼻音' : '') + ' · '+settings.tempo+'% · '+settings.transpose+' 半音',
        blob: new Blob([buffer], { type:'audio/wav' }),
      });
      status.textContent = settings.preview ? '已生成试听片段；取消勾选试听即可合成完整曲目。' : lyricCount ? '已唱出 '+lyricCount+' 个歌词音节，加入播放器。'
        : hasLyrics ? '已用 MIDI 歌词合成并加入播放器。' : '已生成哼唱。选择「自己填歌词」后可重新合成。';
    });
  }

  const get=selector=>root.querySelector(selector);
  const tempo=get('[data-tempo]'), transpose=get('[data-transpose]');
  function meters(){
    get('[data-tempo-label]').textContent=tempo.value+'%';
    get('[data-transpose-label]').textContent=(+transpose.value>0?'+':'')+transpose.value+' 半音';
  }
  for(const control of [tempo,transpose])control.addEventListener('input',meters);
  get('[data-reset-tone]').onclick=()=>{tempo.value=100;transpose.value=0;meters();};
  const repeat=get('[data-regenerate]');
  repeat.onclick=()=>{if(lastScore)makeTrack(lastScore.title,async()=>lastScore.bytes.slice(0),lastScore.source);};
  const more=get('[data-more]');
  let pending=[];
  function renderNext(){
    for(const score of pending.splice(0,12)){
      const row=document.createElement('li');
      const link=document.createElement('a');
      link.href=score.source;
      link.target='_blank';
      link.rel='noopener noreferrer';
      if(score.external){
        link.textContent=score.title+' ↗';
        row.append(link);
      }else{
        const button=document.createElement('button');
        button.type='button';
        button.textContent=score.title;
        const versions=document.createElement('select');
        versions.setAttribute('aria-label',score.title+' 编曲版本');
        versions.add(new Option('主版本',''));
        for(const v of score.versions||[])versions.add(new Option('编曲 '+v,String(v)));
        button.onclick=()=>{
          const url=versionURL(score,versions.value);
          const suffix=versions.value?' · 编曲 '+versions.value:'';
          makeTrack(score.title+suffix,signal=>downloadScore(url,signal),score.source);
        };
        link.textContent=score.provider+' ↗';
        row.append(button);
        if(score.versions?.length)row.append(versions);
        row.append(link);
      }
      results.append(row);
    }
    more.hidden=!pending.length;
    more.textContent='显示更多（余 '+pending.length+'）';
  }
  more.onclick=renderNext;
  const scope=get('[data-scope]');
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const query=form.elements.song.value.trim();
    if(!query)return;
    results.replaceChildren();
    pending=[];
    more.hidden=true;
    const mode=scope.value;
    start(async signal=>{
      status.textContent='正在搜索…';
      const append=matches=>{
        if(signal.aborted)return;
        pending.push(...matches);
        if(results.children.length<12)renderNext();
        else {
          more.hidden=false;
          more.textContent='显示更多（余 '+pending.length+'）';
        }
        status.textContent='已找到 '+(results.children.length+pending.length)+' 份曲谱，可点歌名合成。';
      };
      if(mode==='apple')append(await recordings(query,signal));
      else if(mode==='pop')append(await popScores(query));
      else if(mode==='billboard')append(billboardScores(query));
      else await searchScores(query,signal,append);
      if(signal.aborted)return;
      const count=results.children.length+pending.length;
      if(mode==='apple')status.textContent=count?'找到 '+count+' 条录音，点击前往 Apple Music。':'未找到录音，试试歌手或英文名。';
      else status.textContent=count?'找到 '+count+' 份曲谱，点歌名合成播放。':'未找到曲谱。可以切换到 Apple Music 查找原曲，或导入本地 MIDI。';
    });
  });
  scope.onchange=()=>{
    if(form.elements.song.value.trim())form.requestSubmit();
  };
  for(const button of root.querySelectorAll('[data-suggestion]')){
    button.onclick=()=>{
      form.elements.song.value=button.textContent;
      scope.value=button.dataset.suggestion;
      form.requestSubmit();
    };
  }
  root.querySelector('[data-score-pick]').addEventListener('click', () => input.click());
  input.addEventListener('change', () => {
    const file = input.files[0];
    if (!file) return;
    input.value = '';
    makeTrack(file.name.replace(/\.(?:midi?|kar)$/i, ''), async () => {
      if (file.size > maxSize) throw Error('请选择 2 MB 以内的 MIDI 曲谱。');
      return file.arrayBuffer();
    });
  });
  cancel.addEventListener('click', () => {
    job?.abort();
    job = null;
    cancel.hidden = true;
    status.textContent = '已取消。';
  });
}
