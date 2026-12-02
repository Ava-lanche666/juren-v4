const maxSize = 2 * 1024 * 1024;
const searchAliases = new Map([
  ['致爱丽丝', 'Fur Elise'], ['欢乐颂', 'Ode to Joy'], ['小星星', 'Twinkle Twinkle Little Star'],
  ['卡农', 'Pachelbel Canon'], ['茉莉花', 'Mo Li Hua'], ['生日快乐', 'Happy Birthday to You'],
]);

async function searchScores(query, signal) {
  const terms = (searchAliases.get(query) || query).replace(/[^\p{L}\p{N}\s'-]/gu, ' ').trim();
  if (!terms) return [];
  const api = new URL('https://commons.wikimedia.org/w/api.php');
  api.search = new URLSearchParams({
    action:'query', format:'json', formatversion:'2', origin:'*',
    generator:'search', gsrnamespace:'6', gsrlimit:'18',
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
    return [{ title:page.title.slice(5).replace(/\.midi?$/i, ''), url:url.href,
      source:'https://commons.wikimedia.org/wiki/' + encodeURIComponent(page.title.replaceAll(' ', '_')) }];
  });
}

function synthesize(bytes, signal, progress) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./music-render-worker.js?v=60', import.meta.url), { type:'module' });
    const cancel = () => finish(reject, new DOMException('Canceled', 'AbortError'));
    function finish(settle, data) {
      signal.removeEventListener('abort', cancel);
      worker.terminate();
      settle(data);
    }
    if (signal.aborted) { cancel(); return; }
    signal.addEventListener('abort', cancel, { once:true });
    worker.onmessage = ({ data }) => {
      if (data.error) finish(reject, Error(data.error));
      else if (data.buffer) finish(resolve, data);
      else progress(data.progress);
    };
    worker.onerror = () => finish(reject, Error('合成引擎加载失败，请刷新后再试。'));
    worker.postMessage(bytes, [bytes]);
  });
}

export function bindCustomMusic(root, addTrack) {
  const form = root.querySelector('[data-score-search]');
  const status = root.querySelector('[data-score-status]');
  const results = root.querySelector('[data-score-results]');
  const cancel = root.querySelector('[data-score-cancel]');
  const input = root.querySelector('[data-score-file]');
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
    start(async (signal, downloaded) => {
      status.textContent = '正在读取曲谱…';
      const bytes = await read(signal);
      downloaded();
      if (signal.aborted) throw new DOMException('Canceled','AbortError');
      if (bytes.byteLength > maxSize) throw Error('请选择 2 MB 以内的 MIDI 曲谱。');
      status.textContent = 'CHIMERA 正在合成 · 0%';
      const { buffer, hasLyrics } = await synthesize(bytes, signal, fraction => {
        if (!signal.aborted) status.textContent = 'CHIMERA 正在合成 · ' + Math.floor(fraction * 100) + '%';
      });
      if (signal.aborted) return;
      addTrack({
        title, source, vocal:hasLyrics,
        origin:hasLyrics ? '自定义 · MIDI 歌词合成' : '自定义 · 旋律哼唱',
        url: URL.createObjectURL(new Blob([buffer], { type:'audio/wav' })),
      });
      status.textContent = '已合成并加入播放器。';
    });
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const query = form.elements.song.value.trim();
    if (!query) return;
    results.replaceChildren();
    start(async signal => {
      status.textContent = '正在搜索维基共享资源的 MIDI 曲谱…';
      const scores = await searchScores(query, signal);
      if (signal.aborted) return;
      for (const score of scores) {
        const row = document.createElement('li');
        const button = document.createElement('button');
        const source = document.createElement('a');
        button.type = 'button';
        button.textContent = '合成播放 · ' + score.title;
        button.addEventListener('click', () => makeTrack(score.title, async currentSignal => {
          const response = await fetch(score.url, { signal:currentSignal, credentials:'omit' });
          if (!response.ok) throw Error('曲谱下载失败，可选择另一份曲谱。');
          return response.arrayBuffer();
        }, score.source));
        source.href = score.source;
        source.target = '_blank';
        source.rel = 'noopener noreferrer';
        source.textContent = '曲谱来源';
        row.append(button, source);
        results.append(row);
      }
      status.textContent = scores.length ? '找到 ' + scores.length + ' 份曲谱，选择一个版本合成播放。' : '未找到可用 MIDI。可试试英文曲名，或导入本地 MIDI。';
    });
  });

  root.querySelector('[data-score-pick]').addEventListener('click', () => input.click());
  input.addEventListener('change', () => {
    const file = input.files[0];
    if (!file) return;
    input.value = '';
    makeTrack(file.name.replace(/\.midi?$/i, ''), async () => {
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
