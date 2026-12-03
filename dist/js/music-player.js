import { bindCustomMusic } from './music-custom.js?v=71';
import { pinTrack, readPinnedTracks, unpinTrack } from './music-library.js?v=61';

const builtInTracks = [
  { file: 'farewell-complete', title: '送别', origin: '中文演唱 · 全段', vocal: true },
  { file: 'twinkle-vocal', title: '小星星', origin: '英文演唱', vocal: true },
  { file: 'mary-vocal', title: '玛丽有只小羊羔', origin: '英文演唱', vocal: true },
  { file: 'bridge-vocal', title: '伦敦桥', origin: '英文演唱', vocal: true },
  { file: 'farewell', title: '送别', origin: '哼唱版' },
  { file: 'twinkle', title: '小星星', origin: '哼唱版' },
  { file: 'sakura', title: '樱花', origin: '哼唱版' },
  { file: 'daisy', title: '雏菊铃', origin: '哼唱版' },
];
const trackURL = track => track.url || new URL('../assets/music/' + track.file + '.mp3', import.meta.url).href;
const timeLabel = seconds => {
  const n = Number.isFinite(seconds) ? Math.floor(seconds) : 0;
  return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
};

export function bindMusicPlayer(root) {
  const tracks = [...builtInTracks];
  root.innerHTML = `
    <div class="music-now">
      <div class="music-cover" aria-hidden="true"><span>♪</span></div>
      <div><h3 data-now-title></h3><p data-now-origin></p></div>
    </div>
    <audio preload="none"></audio>
    <div class="music-progress">
      <span data-current>0:00</span>
      <input aria-label="播放进度" data-seek type="range" min="0" max="1" step="0.1" value="0" disabled>
      <span data-duration>0:00</span>
    </div>
    <div class="music-transport" role="group" aria-label="播放控制">
      <button class="btn btn--soft" type="button" data-prev>上一首</button>
      <button class="btn btn--primary" type="button" data-play>播放</button>
      <button class="btn btn--soft" type="button" data-next>下一首</button>
      <button class="btn btn--ghost" type="button" data-stop>停止</button>
    </div>
    <div class="music-options">
      <label><input type="checkbox" data-loop> 单曲循环</label>
      <label data-volume-label>音量 <input aria-label="音量" data-volume type="range" min="0" max="100" value="75"></label>
    </div>
    <p class="music-status" data-music-status role="status">点击「播放」试听选中的曲目。</p>
    <details class="music-custom">
      <summary>自定义歌曲 · 搜索曲谱或导入</summary>
      <form data-score-search>
        <label for="${root.id}-score-query">歌名或作曲家</label>
        <div class="music-custom-actions">
          <input id="${root.id}-score-query" name="song" type="search" placeholder="例如：致爱丽丝" maxlength="80" required>
          <button class="btn btn--primary" type="submit">搜索曲谱</button>
        </div>
      </form>
      <div class="music-custom-actions">
        <button class="btn btn--soft" type="button" data-score-pick>导入 MIDI</button>
        <button class="btn btn--ghost" type="button" data-score-cancel hidden>取消</button>
        <input type="file" data-score-file accept=".mid,.midi,.kar,audio/midi" hidden>
      </div>
      <div class="music-options">
        <label><input type="checkbox" data-nasal> 轻鼻音</label>
        <label><input type="checkbox" data-preview> 15秒快速试听</label>
        <label>演唱方式 <select data-voice-mode>
          <option value="auto">有歌词就唱</option>
          <option value="custom">自己填歌词</option>
          <option value="midi" selected>演唱 MIDI 歌词</option>
          <option value="hum">快速哼唱</option>
        </select></label>
      </div>
      <label class="music-lyrics" data-lyric-field hidden>中文或英文歌词
        <textarea data-lyrics rows="3" maxlength="3000" placeholder="例如：一闪一闪亮晶晶 -"></textarea>
        <small>从主旋律开头按字或英文音节配音。用空格隔开的「-」可将上个字拖到下一音符。歌词短于曲谱时只唱对应片段。</small>
      </label>
      <p class="music-source">搜索维基共享资源、互联网档案馆及公告牌曲谱库。许多曲谱只含旋律；默认优先真正演唱，缺少歌词时请选择「自己填歌词」或主动切换哼唱。可先勾选试听，再生成完整曲目。</p>
      <p class="music-status" role="status" data-score-status></p>
      <ul class="music-list music-score-results" data-score-results aria-label="曲谱搜索结果"></ul>
    </details>
    <div data-pinned-library hidden>
      <h3 class="music-list-title">固定歌单</h3>
      <ul class="music-list" data-pinned-tracks aria-label="固定歌单"></ul>
    </div>
    <div data-custom-library hidden>
      <h3 class="music-list-title">本次自定义曲目</h3>
      <ul class="music-list" data-custom-tracks aria-label="自定义曲目"></ul>
    </div>
    <h3 class="music-list-title">内置曲库</h3>
    <ul class="music-list" aria-label="选择曲目">
      ${tracks.map((track, index) => `<li><button type="button" data-track="${index}" aria-pressed="false"><span><b>${track.title}</b><small>${track.origin}</small></span><span aria-hidden="true">♪</span></button></li>`).join('')}
    </ul>
    <p class="music-source">曲库包含 CHIMERA 合成演唱和哼唱。<a href="https://github.com/jamesondh/chimera-vocal-synth" target="_blank" rel="noopener noreferrer">合成引擎来源</a></p>`;
  const get = selector => root.querySelector(selector);
  const audio = get('audio'), play = get('[data-play]'), seek = get('[data-seek]');
  const status = get('[data-music-status]'), volume = get('[data-volume]');
  const choices = [...root.querySelectorAll('[data-track]')];
  let index = 0, playRequest = 0;
  // Some iOS browsers only permit system volume changes.
  audio.volume = .75;
  if (audio.volume === .75) {
    volume.addEventListener('input', () => { audio.volume = Number(volume.value) / 100; });
  } else {
    get('[data-volume-label]').textContent = '请用设备音量键调节';
  }

  function updateTime() {
    seek.disabled = !Number.isFinite(audio.duration);
    seek.max = seek.disabled ? 1 : audio.duration;
    seek.value = audio.currentTime || 0;
    get('[data-current]').textContent = timeLabel(audio.currentTime);
    get('[data-duration]').textContent = timeLabel(audio.duration);
  }
  function select(next) {
    index = (next + tracks.length) % tracks.length;
    const track = tracks[index];
    audio.src = trackURL(track);
    get('[data-now-title]').textContent = track.title;
    get('[data-now-origin]').textContent = track.origin;
    choices.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    updateTime();
    if ('mediaSession' in navigator && typeof MediaMetadata === 'function') {
      navigator.mediaSession.metadata = new MediaMetadata({title:track.title, artist:'聚仁音乐室', album:track.origin});
    }
  }
  async function start() {
    const request = ++playRequest;
    status.textContent = '正在加载《' + tracks[index].title + '》…';
    try { await audio.play(); }
    catch {
      if (request === playRequest) status.textContent = tracks[index].url
        ? '已合成，请点「播放」开始试听。'
        : '播放失败，请检查连接后再点「播放」。';
    }
  }
  function change(next, autoplay) {
    playRequest++;
    select(next);
    if (autoplay) start();
    else status.textContent = '已选《' + tracks[index].title + '》，点击「播放」试听。';
  }
  function stop() {
    playRequest++;
    audio.pause();
    audio.currentTime = 0;
    status.textContent = '已停止。';
  }
  play.addEventListener('click', () => {
    if (audio.paused) start();
    else { playRequest++; audio.pause(); status.textContent = '已暂停。'; }
  });
  get('[data-stop]').addEventListener('click', stop);
  get('[data-prev]').addEventListener('click', () => change(index-1, !audio.paused));
  get('[data-next]').addEventListener('click', () => change(index+1, !audio.paused));
  function bindChoice(button, i) {
    button.addEventListener('click', () => {
      if (i === index && !audio.paused) return;
      if (i === index) start();
      else change(i, true);
    });
  }
  choices.forEach(bindChoice);
  function addCustomTrack(track, pinned = false, autoplay = false) {
    track.url = URL.createObjectURL(track.blob);
    const li = document.createElement('li');
    const button = document.createElement('button');
    const label = document.createElement('span');
    const name = document.createElement('b');
    const kind = document.createElement('small');
    name.textContent = track.title;
    kind.textContent = track.origin;
    label.append(name, kind);
    button.append(label);
    button.type = 'button';
    li.append(button);
    if (track.source) {
      const link = document.createElement('a');
      link.href = track.source;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = '曲谱来源';
      li.append(link);
    }
    const pin = document.createElement('button');
    pin.type = 'button';
    pin.className = 'music-pin';
    li.append(pin);
    const pinnedList = get('[data-pinned-tracks]');
    const customList = get('[data-custom-tracks]');
    function place() {
      pin.textContent = pinned ? '取消固定' : '固定到默认歌单';
      (pinned ? pinnedList : customList).prepend(li);
      get('[data-pinned-library]').hidden = !pinnedList.children.length;
      get('[data-custom-library]').hidden = !customList.children.length;
    }
    pin.addEventListener('click', async () => {
      pin.disabled = true;
      try {
        if (pinned) await unpinTrack(track.id);
        else {
          const {url,...entry} = track;
          await pinTrack(entry);
        }
        pinned = !pinned;
        place();
        status.textContent = pinned ? '已固定，之后打开音乐室可直接播放。' : '已取消固定。';
      } catch {
        status.textContent = '歌单无法保存，请检查浏览器存储空间。';
      } finally { pin.disabled = false; }
    });
    place();
    const next = tracks.length;
    tracks.push(track);
    choices.push(button);
    bindChoice(button, next);
    if (autoplay) change(next, true);
  }
  bindCustomMusic(root, track => addCustomTrack(track, false, true));
  readPinnedTracks().then(saved => {
    saved.forEach(track => addCustomTrack(track, true));
  }).catch(() => {});
  seek.addEventListener('input', () => { if (!seek.disabled) audio.currentTime = Number(seek.value); });
  get('[data-loop]').addEventListener('change', event => { audio.loop = event.target.checked; });
  for (const event of ['timeupdate','durationchange','loadedmetadata','emptied']) audio.addEventListener(event, updateTime);
  audio.addEventListener('playing', () => {
    play.textContent = '暂停';
    status.textContent = '正在播放《' + tracks[index].title + '》。';
  });
  audio.addEventListener('pause', () => { play.textContent = '播放'; });
  audio.addEventListener('ended', () => {
    play.textContent = '播放';
    status.textContent = '《' + tracks[index].title + '》播放完毕。';
  });
  audio.addEventListener('error', () => {
    play.textContent = '播放';
    status.textContent = '暂时无法读取曲目，请稍后重试。';
  });
  if ('mediaSession' in navigator) {
    for (const [event, handler] of Object.entries({
      play:start, pause:()=>audio.pause(), stop, previoustrack:()=>change(index-1,true), nexttrack:()=>change(index+1,true),
    })) {
      try { navigator.mediaSession.setActionHandler(event,handler); }
      catch { /* Optional controls vary across browsers. */ }
    }
  }
  select(index);
}
