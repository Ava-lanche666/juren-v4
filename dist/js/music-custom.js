import { catalog, revision } from './music-index.js?v=61';

const maxSize = 2 * 1024 * 1024;
const searchAliases = new Map([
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

function billboardScores(terms) {
  const normalize = value => value.toLowerCase().normalize('NFKD').replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const term = normalize(terms);
  if (!term) return [];
  const parts = term.split(' ').filter(Boolean);
  return catalog.map(([title,artist,year,position]) => {
    const song = normalize(title);
    const artistName = normalize(artist);
    const rank = song === term ? 4 : song.includes(term) ? 3 : artistName.includes(term) ? 2 :
      parts.length > 1 && parts.every(part => (song+' '+artistName).split(' ').includes(part)) ? 1 : 0;
    const stem = year+'_'+String(position).padStart(2,'0');
    return {rank,title:title+' · '+artist,provider:'公告牌曲谱库',
      source:'https://github.com/madelinehamilton/BiMMuDa/tree/'+revision+'/bimmuda_dataset/'+year+'/'+position,
      url:'https://raw.githubusercontent.com/madelinehamilton/BiMMuDa/'+revision+'/bimmuda_dataset/'+year+'/'+position+'/'+stem+'_full.mid'};
  }).filter(score=>score.rank).sort((a,b)=>b.rank-a.rank).slice(0,12);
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
  return [...featured,...sources.flatMap(source=>source.status === 'fulfilled' ? source.value : [])];
}

function synthesize(bytes, settings, signal, progress) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./music-render-worker.js?v=71', import.meta.url), { type:'module' });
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
  let job;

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
    const settings = {nasal:root.querySelector('[data-nasal]').checked, mode:voice.value, words:words.value.trim(), preview:!!root.querySelector('[data-preview]')?.checked};
    if (settings.mode === 'custom' && !settings.words) {
      status.textContent = '请先填写歌词，再点「合成播放」。';
      words.focus();
      return;
    }
    start(async (signal, downloaded) => {
      status.textContent = '正在读取曲谱…';
      const bytes = await read(signal);
      downloaded();
      if (signal.aborted) throw new DOMException('Canceled','AbortError');
      if (bytes.byteLength > maxSize) throw Error('请选择 2 MB 以内的 MIDI 曲谱。');
      status.textContent = 'CHIMERA 正在合成 · 0%';
      const { buffer, hasLyrics, lyricCount, excerpt } = await synthesize(bytes, settings, signal, fraction => {
        if (!signal.aborted) status.textContent = 'CHIMERA 正在合成 · ' + Math.floor(fraction * 100) + '%';
      });
      if (signal.aborted) return;
      addTrack({
        id:crypto.randomUUID(), title, source,
        origin:(hasLyrics ? (excerpt ? '歌词演唱 · 片段' : '歌词演唱') : '快速哼唱') + (settings.preview ? ' · 15秒试听' : '') + (settings.nasal ? ' · 轻鼻音' : ''),
        blob: new Blob([buffer], { type:'audio/wav' }),
      });
      status.textContent = settings.preview ? '已生成试听片段；取消勾选试听即可合成完整曲目。' : lyricCount ? '已唱出 '+lyricCount+' 个歌词音节，加入播放器。'
        : hasLyrics ? '已用 MIDI 歌词合成并加入播放器。' : '曲谱没有可用歌词，已生成哼唱；可切换「自己填歌词」重新合成。';
    });
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const query = form.elements.song.value.trim();
    if (!query) return;
    results.replaceChildren();
    start(async signal => {
      status.textContent = '正在搜索维基共享资源、互联网档案馆和公告牌曲谱库…';
      const scores = await searchScores(query, signal, matches => {
        for (const score of matches) {
          const row = document.createElement('li');
          const button = document.createElement('button');
          const source = document.createElement('a');
          button.type = 'button';
          button.textContent = '合成播放 · ' + score.title;
          button.addEventListener('click', () => makeTrack(score.title, async currentSignal => {
            try {
              const response = await fetch(score.url, { signal:currentSignal, credentials:'omit' });
              if (!response.ok) throw Error();
              return response.arrayBuffer();
            } catch {
              if (currentSignal.aborted) throw new DOMException('Canceled','AbortError');
              throw Error(score.provider === '互联网档案馆' ? '这个来源未允许网页直接读取，请点「下载 MIDI」后导入。' : '曲谱下载失败，可选择另一份曲谱。');
            }
          }, score.source));
          source.href = score.source;
          source.target = '_blank';
          source.rel = 'noopener noreferrer';
          source.textContent = score.provider + ' · 曲谱来源';
          row.append(button, source);
          if (score.provider === '互联网档案馆') {
            const download = document.createElement('a');
            download.href = score.url;
            download.target = '_blank';
            download.rel = 'noopener noreferrer';
            download.textContent = '下载 MIDI';
            row.append(download);
          }
          results.append(row);
        }
        status.textContent = '已找到 ' + results.children.length + ' 份曲谱，继续搜索中…';
      });
      if (signal.aborted) return;
      status.textContent = scores.length ? '找到 ' + scores.length + ' 份曲谱，选择一个版本合成播放。' : '未找到可用 MIDI。可试试英文曲名、歌手名，或导入本地 MIDI。';

    });
  });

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
