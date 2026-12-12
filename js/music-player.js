import { bindCustomMusic } from './music-custom.js?v=83';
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
      <select aria-label="播放方式" data-play-mode>
        <option value="stop">播完停止</option><option value="one">单曲循环</option>
        <option value="all">列表循环</option><option value="random">随机播放</option>
      </select>
      <select aria-label="定时关闭" data-sleep>
        <option value="0">定时关闭</option><option value="15">15 分钟</option>
        <option value="25">25 分钟</option><option value="45">45 分钟</option><option value="60">60 分钟</option>
      </select>
      <label data-volume-label>音量 <input aria-label="音量" data-volume type="range" min="0" max="100" value="75"></label>
    </div>
    <p class="music-status" data-music-status role="status">点击「播放」试听选中的曲目。</p>
    <details class="music-custom" open>
      <summary>找歌与创作</summary>
      <form data-score-search>
        <label for="${root.id}-score-query">歌名、歌手或拼音</label>
        <select aria-label="搜索范围" data-scope>
          <option value="all">全部曲谱</option><option value="pop">华语 · POP909</option>
          <option value="billboard">公告牌 · 歌名 / 年份</option><option value="apple">原曲 · Apple Music</option>
        </select>
        <div class="music-custom-actions">
          <input id="${root.id}-score-query" name="song" type="search" placeholder="晴天、周杰伦、qingtian" maxlength="80" required>
          <button class="btn btn--primary" type="submit">搜索</button>
        </div>
      </form>
      <div class="song-picks"><button type="button" data-suggestion="pop">晴天</button>
        <button type="button" data-suggestion="pop">林俊杰</button><button type="button" data-suggestion="billboard">2024</button>
        <button type="button" data-suggestion="all">卡农</button></div>
      <details class="tone-settings"><summary>合成设置 · 调速、移调与填词</summary>
      <div class="tone-sliders">
        <label>速度 <output data-tempo-label>100%</output><input data-tempo type="range" min="70" max="130" step="5" value="100"></label>
        <label>移调 <output data-transpose-label>0 半音</output><input data-transpose type="range" min="-12" max="12" value="0"></label>
      </div>
      <button type="button" class="btn btn--soft" data-reset-tone>恢复原速和音调</button>
      <div class="music-options">
        <label><input type="checkbox" data-nasal> 轻鼻音</label>
        <label><input type="checkbox" data-preview> 15秒快速试听</label>
        <label>演唱方式 <select data-voice-mode>
          <option value="auto" selected>自动 · 无歌词哼唱</option>
          <option value="custom">自己填歌词</option>
          <option value="midi">演唱 MIDI 歌词</option>
          <option value="hum">快速哼唱</option>
        </select></label>
      </div>
      <label class="music-lyrics" data-lyric-field hidden>中文或英文歌词
        <textarea data-lyrics rows="3" maxlength="3000" placeholder="例如：一闪一闪亮晶晶 -"></textarea>
        <small>从主旋律开头按字或英文音节配音。用空格隔开的「-」可将上个字拖到下一音符。歌词短于曲谱时只唱对应片段。</small>
      </label>
      </details>
      <div class="music-custom-actions">
        <button class="btn btn--soft" type="button" data-score-pick>导入 MIDI</button>
        <button class="btn btn--ghost" type="button" data-score-cancel hidden>取消</button>
        <input type="file" data-score-file accept=".mid,.midi,.kar,audio/midi" hidden>
      </div>
      <button class="btn btn--soft" type="button" data-regenerate hidden></button>
      <p class="music-status" role="status" data-score-status>点曲名开始合成。仅查华语或公告牌时，关键词留在本机。</p>
      <ul class="music-list music-score-results" data-score-results aria-label="曲谱搜索结果"></ul>
      <button class="btn btn--soft" type="button" data-more hidden></button>
    </details>
    <div class="library-search">
      <input type="search" aria-label="筛选歌单" placeholder="筛选歌单" data-filter>
      <button type="button" class="btn btn--soft" data-import-audio>导入音频</button>
      <input type="file" accept="audio/*,.mp3,.wav,.m4a,.ogg,.flac" multiple hidden data-audio-file>
    </div>
    <p data-no-tracks hidden>歌单中没有匹配的曲目。</p>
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
    <p class="music-source"><a href="https://github.com/music-x-lab/POP909-Dataset" target="_blank" rel="noopener noreferrer">Wang 等 · POP909，ISMIR 2020</a> · <a href="https://github.com/jamesondh/chimera-vocal-synth" target="_blank" rel="noopener noreferrer">合成引擎来源</a></p>`;
  const get = selector => root.querySelector(selector);
  const audio = get('audio'), play = get('[data-play]'), seek = get('[data-seek]');
  const status = get('[data-music-status]'), volume = get('[data-volume]');
  const choices = [...root.querySelectorAll('[data-track]')];
  let index = 0, playRequest = 0;
  const mode=get('[data-play-mode]');
  const filter=get('[data-filter]');
  function filterTracks(){
    const query=filter.value.trim().toLowerCase();
    choices.forEach((button,i)=>{
      button.closest('li').hidden=!(tracks[i].title+' '+tracks[i].origin).toLowerCase().includes(query);
    });
    get('[data-no-tracks]').hidden=choices.some(button=>!button.closest('li').hidden);
  }
  filter.addEventListener('input',filterTracks);
  function nextTrack(){
    if(mode.value!=='random')return index+1;
    return (index+1+Math.floor(Math.random()*(tracks.length-1)))%tracks.length;
  }
  let timer;
  const sleep=get('[data-sleep]');
  sleep.onchange=()=>{
    clearTimeout(timer);
    const minutes=Number(sleep.value);
    if(!minutes){status.textContent='已取消定时关闭。';return;}
    const finish=new Date(Date.now()+minutes*60000).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'});
    status.textContent='将在 '+finish+' 暂停播放。';
    timer=setTimeout(()=>{
      audio.pause();
      sleep.value='0';
      status.textContent='定时结束，已暂停播放。';
    },minutes*60000);
  };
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
  get('[data-next]').addEventListener('click', () => change(nextTrack(), !audio.paused));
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
    if(track.blob.type==='audio/wav' && track.origin!=='本地音频'){
      const save=document.createElement('a');
      save.href=track.url;
      save.download=track.title+'.wav';
      save.textContent='导出 WAV';
      li.append(save);
    }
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
    filterTracks();
    if (autoplay) { filter.value=''; filterTracks(); change(next, true); }
  }
  bindCustomMusic(root, track => addCustomTrack(track, false, true));
  readPinnedTracks().then(saved => {
    saved.forEach(track => addCustomTrack(track, true));
  }).catch(() => {});
  seek.addEventListener('input', () => { if (!seek.disabled) audio.currentTime = Number(seek.value); });
  mode.onchange=()=>{
    audio.loop=mode.value==='one';
    try{localStorage.setItem('juren.music.mode',mode.value);}catch{}
  };
  try{
    const saved=localStorage.getItem('juren.music.mode');
    if(['one','random','all','stop'].includes(saved))mode.value=saved;
  }catch{}
  audio.loop=mode.value==='one';
  const files=get('[data-audio-file]');
  get('[data-import-audio]').onclick=()=>files.click();
  files.onchange=()=>{
    let count=0;
    for(const file of files.files){
      if(!/\.(mp3|m4a|wav|ogg|flac|aac|opus|webm)$/i.test(file.name)||!file.size)continue;
      addCustomTrack({id:crypto.randomUUID(),title:file.name.replace(/\.[^.]+$/,''),origin:'本地音频',blob:file});
      count++;
    }
    files.value='';
    filter.value='';
    filterTracks();
    status.textContent=count?'已加入 '+count+' 首本地音频，固定后可在此设备复用。':'请选择 MP3、M4A、WAV 等音频文件。';
  };
  for (const event of ['timeupdate','durationchange','loadedmetadata','emptied']) audio.addEventListener(event, updateTime);
  audio.addEventListener('playing', () => {
    play.textContent = '暂停';
    status.textContent = '正在播放《' + tracks[index].title + '》。';
  });
  audio.addEventListener('pause', () => { play.textContent = '播放'; });
  audio.addEventListener('ended', () => {
    if(mode.value!=='stop'){ change(nextTrack(),true); return; }
    play.textContent = '播放';
    status.textContent = '《' + tracks[index].title + '》播放完毕。';
  });
  audio.addEventListener('error', () => {
    play.textContent = '播放';
    status.textContent = '暂时无法读取曲目，请稍后重试。';
  });
  if ('mediaSession' in navigator) {
    for (const [event, handler] of Object.entries({
      play:start, pause:()=>audio.pause(), stop, previoustrack:()=>change(index-1,true), nexttrack:()=>change(nextTrack(),true),
    })) {
      try { navigator.mediaSession.setActionHandler(event,handler); }
      catch { /* Optional controls vary across browsers. */ }
    }
  }
  select(index);
}
