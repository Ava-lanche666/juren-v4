import { addDays, toISODate, minutesOf, hhmmOf, weekdayCN } from './parser.js';

export function shuffled(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// One suggestion per free interval. Round starts up, never into a busy interval.
export function slots(events, duration, now = new Date()) {
  const results = [];
  for (let offset = 0; offset < 7; offset++) {
    const d = addDays(now, offset);
    const date = toISODate(d);
    let cursor = Math.max(480, offset ? 0 : now.getHours()*60 + now.getMinutes() + (now.getSeconds() ? 1 : 0));
    const busy = events.filter(e => e.date === date)
      .map(e => [minutesOf(e.start), minutesOf(e.end || e.start)])
      .sort((a,b) => a[0] - b[0]);
    for (const [start,end] of [...busy,[1320,1320]]) {
      cursor = Math.ceil(cursor/5)*5;
      if (cursor + duration <= Math.min(start,1320)) {
        results.push({ date, start:hhmmOf(cursor), end:hhmmOf(cursor + duration) });
      }
      cursor = Math.max(cursor, end > start ? end : start + 15);
      if (cursor >= 1320) break;
    }
  }
  return results;
}

export function upcoming(events, now = new Date()) {
  const today = toISODate(now);
  return events.filter(e => !e.done && ['exam','deadline'].includes(e.category) &&
    (e.date > today || (e.date === today && (e.end || e.start) >= hhmmOf(now.getHours()*60 + now.getMinutes()))))
    .sort((a,b) => (a.date+a.start).localeCompare(b.date+b.start))
    .map(event => ({event, days:(Date.parse(event.date)-Date.parse(today))/86400000}));
}

const ops = ['+','−','×','÷'];
export function calc(a, op, b) {
  if (op === '+') return a+b;
  if (op === '−') return a-b;
  if (op === '×') return a*b;
  if (op === '÷' && Math.abs(b)>1e-10) return a/b;
  return NaN;
}
const show = x => String(Number(x.toFixed(6))).replace('-', '−');
const target = x => Math.abs(x-24)<1e-8;
export function solve24(nums) {
  if (nums.length === 1) return target(nums[0]) ? [] : null;
  for (const [i,a] of nums.entries()) for (const [j,b] of nums.entries()) {
    if (i === j) continue;
    for (const op of ops) {
      if (i>j && (op==='+' || op==='×')) continue;
      const result = calc(a,op,b);
      if (!Number.isFinite(result)) continue;
      const tail = solve24([...nums.filter((_,k)=>k!==i && k!==j),result]);
      if (tail) return [{a,b,op,result},...tail];
    }
  }
  return null;
}
const stepText = ({a,op,b,result}) => [show(a),op,show(b),Number(show(result).replace('−','-'))===result?'=':'≈',show(result)].join(' ');
const action = (id,label,primary=false) => '<button type="button" class="btn '+(primary?'btn--primary':'btn--soft')+'" id="'+id+'">'+label+'</button>';

export function launch(mode,{state,openSheet,save,back,vocabulary,edit}) {
  const title = {plan:'找学习空档',dates:'考试与截止日',math:'24 点',words:'英汉配对',bits:'进制配对'}[mode];
  openSheet({title,kicker:'拾光',body:'<div class="moments arcade"><div id="board"></div>'+action('exitPlay','返回拾光')+'</div>'});
  const board = document.querySelector('#board');
  document.querySelector('#exitPlay').onclick = back;
  const get = id => board.querySelector('#'+id);
  const again = () => launch(mode,{state,openSheet,save,back,vocabulary,edit});
  if (mode === 'plan') {
    board.innerHTML = '<h3>想留出多少分钟？</h3><div class="play-grid">'+[15,30,50,90].map(n=>'<button data-min="'+n+'">'+n+'</button>').join('')+'</div><p>未来 7 天 · 08:00–22:00<br>避开已有日程，每段空闲推荐一个开始时间。点选后可调整。</p><div id="times"></div>';
    const buttons = board.querySelectorAll('[data-min]');
    function suggest(n) {
      buttons.forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.min)===n));
      const times = slots(state.events,n);
      get('times').replaceChildren();
      if (!times.length) get('times').textContent = '这周时间很满，试试更短的时长。';
      for (const slot of times) {
        const b = document.createElement('button');
        b.textContent = slot.date.slice(5).replace('-','/')+' '+weekdayCN(new Date(slot.date+'T12:00:00'))+'　'+slot.start+' – '+slot.end+'　＋';
        b.onclick = () => edit(null,{...slot,title:'自主学习',category:'personal'});
        get('times').append(b);
      }
    }
    buttons.forEach(b=>b.onclick=()=>suggest(Number(b.dataset.min)));
    suggest(30);
    return;
  }
  if (mode === 'dates') {
    const items = upcoming(state.events);
    board.innerHTML = '<p>自动汇总时间轴中未完成的考试和截止事项。点选可修改提醒。</p><div class="word-actions">'+action('newExam','＋ 考试',true)+action('newDue','＋ 截止日')+'</div><div id="times"></div>';
    get('newExam').onclick = () => edit(null,{category:'exam',date:toISODate(addDays(new Date(),1))});
    get('newDue').onclick = () => edit(null,{category:'deadline',date:toISODate(addDays(new Date(),1))});
    if (!items.length) get('times').textContent = '还没有临近的考试或截止事项。';
    for (const {event,days} of items) {
      const b = document.createElement('button');
      const label = document.createElement('strong');
      label.textContent = (days ? '还有 '+days+' 天' : '今天')+' · '+event.title;
      const detail = document.createElement('small');
      detail.textContent = (event.category==='exam'?'考试':'截止')+' · '+event.date+' '+event.start;
      b.append(label,detail);
      b.onclick = () => edit(event);
      get('times').append(b);
    }
    return;
  }

  const started = performance.now();
  async function win(message,perfect) {
    const seconds = Math.max(1,Math.round((performance.now()-started)/1000));
    const round = {id:crypto.randomUUID(),mode,date:toISODate(new Date()),seconds,perfect};
    board.innerHTML = '<div class="memory-scene"><span>'+title+' · 挑战完成</span><strong>'+message+'</strong><span id="time"></span></div><div id="recap"></div>'+action('nextPlay','再来一局',true);
    get('nextPlay').disabled = true;
    state.playRounds ||= [];
    state.playRounds.push(round);
    const best = Math.min(...state.playRounds.filter(r=>r.mode===mode).map(r=>r.seconds));
    get('time').textContent = '用时 '+seconds+' 秒 · 最快 '+best+' 秒';
    try { await save(); }
    catch {
      state.playRounds = state.playRounds.filter(r=>r!==round);
      get('time').textContent = '用时 '+seconds+' 秒 · 保存失败，请检查设备空间';
    }
    get('nextPlay').disabled = false;
    get('nextPlay').onclick = again;
  }
  if (mode === 'math') {
    let nums = [3,3,8,8];
    for (let i=0;i<40;i++) {
      const candidate = Array.from({length:4},()=>1+Math.floor(Math.random()*10));
      if (solve24(candidate)) { nums=candidate; break; }
    }
    const history = [], steps = [];
    let first=null, op=null, helped=false;
    board.innerHTML = '<h3>用四张牌算出 24</h3><p>依次点数字、运算符、另一个数字。结果会变成新牌。</p><div class="play-grid cards"></div><div class="play-grid operators"></div><div id="steps"></div><p aria-live="polite" id="feedback"></p><div class="word-actions">'+action('undo24','撤销')+action('hint24','提示')+action('change24','换题')+'</div>';
    const say = msg=>get('feedback').textContent=msg;
    function draw() {
      board.querySelector('.cards').innerHTML=nums.map((n,i)=>'<button aria-pressed="'+(i===first)+'">'+show(n)+'</button>').join('');
      board.querySelector('.operators').innerHTML=ops.map(o=>'<button aria-pressed="'+(op===o)+'">'+o+'</button>').join('');
      get('steps').textContent=steps.join('\n');
      get('undo24').disabled=!history.length && first===null;
      board.querySelectorAll('.operators button').forEach((b,i)=>b.onclick=()=>{
        if (first===null) return say('先选一张数字牌。');
        op=ops[i]; say('再选另一张牌。'); draw();
      });
      board.querySelectorAll('.cards button').forEach((b,i)=>b.onclick=()=>{
        say('');
        if (!op || first===i) { first=first===i?null:i; op=null; draw(); return; }
        const a=nums[first], other=nums[i], result=calc(a,op,other);
        if (!Number.isFinite(result)) return say('不能除以零，请换一个运算符。');
        history.push(nums);
        steps.push(stepText({a,b:other,op,result}));
        nums=[...nums.filter((_,k)=>k!==first && k!==i),result];
        first=op=null;
        if (nums.length===1 && target(result)) {
          win(helped?'成功解出 24':'独立解出 24',!helped);
          get('recap').textContent = steps.join('\n');
          return;
        }
        if (nums.length===1) say('还差一点，撤销后再试试。');
        draw();
      });
    }
    get('undo24').onclick=()=>{
      if (first===null && history.length) { nums=history.pop(); steps.pop(); }
      first=op=null; say(''); draw();
    };
    get('hint24').onclick=()=>{
      helped=true;
      const solution=solve24(nums);
      first=op=null; draw();
      say(solution?.length?'试试 '+stepText(solution[0]):'这条路算不出 24，撤销一步再试。');
    };
    get('change24').onclick=again;
    draw();
    return;
  }
  const bits = mode==='bits';
  const pairs = bits ? shuffled(Array.from({length:63},(_,i)=>i+1)).slice(0,5).map((n,i)=>{
    const base=[2,8,16,2,16][i];
    return [n.toString(base).toUpperCase()+({2:'₂',8:'₈',16:'₁₆'})[base],String(n)];
  }) : shuffled(vocabulary).slice(0,5);
  board.innerHTML = '<h3 id="pairCount">已配对 0 / 5</h3><p>'+(bits?'左侧下标表示进制，右侧为十进制。':'点一个英文单词，再选对应的中文释义。')+'</p><div class="pair-grid"><div></div><div></div></div><p id="feedback" aria-live="polite"></p>';
  let selected=null, misses=0, done=0;
  const columns=board.querySelectorAll('.pair-grid div');
  columns.forEach((column,side)=>{
    for (const pair of shuffled(pairs)) {
      const b=document.createElement('button');
      b.textContent=pair[side];
      b.setAttribute('aria-pressed','false');
      column.append(b);
      b.onclick=()=>{
        if (!selected || selected.side===side) {
          selected?.b.setAttribute('aria-pressed','false');
          selected={side,b,pair};
          b.setAttribute('aria-pressed','true');
          get('feedback').textContent='请选择另一列。';
          return;
        }
        selected.b.setAttribute('aria-pressed','false');
        if (selected.pair!==pair) {
          misses++;
          get('feedback').textContent='这两个不匹配，再试一次。';
          selected=null;
          return;
        }
        selected.b.disabled=b.disabled=true;
        selected=null;
        done++;
        get('feedback').textContent=bits?pair[0]+' = '+pair[1]:pair[2];
        get('pairCount').textContent='已配对 '+done+' / 5';
        if (done===5) {
          win(misses?'配对成功 · 错 '+misses+' 次':'零失误通关',!misses);
          get('recap').textContent=pairs.map(([a,b,c])=>bits?a+' = '+b:a+' · '+b+'\n'+c).join('\n');
        }
      };
    }
  });
}
