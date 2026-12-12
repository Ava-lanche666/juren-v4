import { shuffled, launch, upcoming } from './playroom.js?v=79';
import { addDays, toISODate, weekdayCN } from './parser.js';
import { icon } from './icons.js?v=69';

const vocabulary = [
  ['achieve','实现，达成','achieve a goal'], ['adapt','适应，改编','adapt to change'],
  ['adjust','调整','adjust the schedule'], ['admire','钦佩，欣赏','admire the view'],
  ['affect','影响（动词）','affect our choices'], ['alternative','替代选择','an alternative to driving'],
  ['analyze','分析（美式拼写）','analyze the results'], ['approach','方法，途径','a practical approach'],
  ['assume','假定，认为','assume responsibility'], ['available','可获得的，有空的','available online'],
  ['balance','平衡','strike a balance'], ['benefit','益处，获益','benefit from practice'],
  ['challenge','挑战','face a challenge'], ['combine','结合','combine theory with practice'],
  ['communicate','交流，沟通','communicate clearly'], ['compare','比较','compare two methods'],
  ['concentrate','集中注意力','concentrate on reading'], ['confidence','信心','build confidence'],
  ['consider','考虑','consider the cost'], ['contribute','贡献，促成','contribute to society'],
  ['creative','有创造力的','creative thinking'], ['critical','批判性的，关键的','critical thinking'],
  ['culture','文化','traditional culture'], ['decline','下降，婉拒','decline an invitation'],
  ['demand','需求，要求','meet demand'], ['depend','依赖，取决于','depend on the weather'],
  ['destination','目的地','a tourist destination'], ['develop','发展，培养','develop a habit'],
  ['efficient','高效的','an efficient method'], ['encourage','鼓励','encourage participation'],
  ['environment','环境','protect the environment'], ['essential','必不可少的','essential skills'],
  ['evidence','证据','provide evidence'], ['experience','经验，经历','personal experience'],
  ['explore','探索','explore new ideas'], ['feature','特色，特征','a key feature'],
  ['flexible','灵活的','a flexible timetable'], ['genuine','真诚的，真正的','genuine interest'],
  ['gradually','逐渐地','gradually improve'], ['identify','识别，确定','identify a problem'],
  ['improve','改善，提高','improve accuracy'], ['increase','增加，增长','increase production'],
  ['independent','独立的','independent learning'], ['influence','影响，影响力','a positive influence'],
  ['inform','告知，通知','inform the public'], ['inspire','激励，启发','inspire creativity'],
  ['maintain','保持，维护','maintain a balance'], ['opportunity','机会','seize an opportunity'],
  ['participate','参与','participate in a debate'], ['perspective','视角，观点','a fresh perspective'],
  ['potential','潜力，潜在的','reach your potential'], ['practical','实用的，实际的','practical advice'],
  ['preserve','保护，保存','preserve local traditions'], ['prevent','预防，阻止','prevent accidents'],
  ['priority','优先事项','a top priority'], ['promote','促进，推广','promote tourism'],
  ['recognize','认出，认可（美式拼写）','recognize the importance'],
  ['reduce','减少，降低','reduce waste'], ['reflect','反映，反思','reflect on mistakes'],
  ['reliable','可靠的','a reliable source'], ['require','需要，要求','require patience'],
  ['resource','资源','a valuable resource'], ['responsibility','责任','take responsibility'],
  ['significant','显著的，重要的','significant progress'], ['solution','解决办法','find a solution'],
  ['specific','具体的，特定的','a specific example'], ['strengthen','加强，巩固','strengthen cooperation'],
  ['sustainable','可持续的','sustainable development'], ['technology','技术，科技','modern technology'],
  ['traditional','传统的','traditional gardens'], ['variety','多样性，种类','a variety of choices'],
  ['widespread','广泛的，普遍的','widespread support'],
];

export function activity(state, now = new Date()) {
  const days = new Map();
  function day(date) {
    if (!days.has(date)) days.set(date, { date, tasks:0, minutes:0, reviews:0, words:0, games:0 });
    return days.get(date);
  }
  for (const event of state.events) if (event.done) day(event.date).tasks++;
  for (const session of state.focusSessions || []) day(session.date).minutes += Number(session.minutes) || 0;
  for (const question of state.questions) {
    for (const review of question.reviews || []) day(toISODate(new Date(review.at))).reviews++;
  }
  for (const round of state.wordRounds || []) day(round.date).words += Number(round.count) || 0;
  for (const round of state.playRounds || []) day(round.date).games++;
  const recent = Array.from({ length:28 }, (_, i) => day(toISODate(addDays(now, i - 27))));
  for (const item of days.values()) {
    item.score = item.tasks + Math.ceil(item.minutes / 15) + item.reviews + item.words + item.games;
  }
  let streak = 0;
  let cursor = recent.at(-1).score ? now : addDays(now, -1);
  while (days.get(toISODate(cursor))?.score) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  return { recent, streak };
}

function describe(day) {
  return `${day.date.slice(5).replace('-', '/')} · 完成 ${day.tasks} 项 · 专注 ${day.minutes} 分 · 复习 ${day.reviews} 次 · 拼写 ${day.words} 词 · 挑战 ${day.games} 局`;
}

function milestones(state) {
  const rounds = state.wordRounds || [];
  return [
    ['心算家','独立解出 24 点',(state.playRounds||[]).some(r=>r.mode==='math' && r.perfect),'target'],
    ['神配合','配对零失误',(state.playRounds||[]).some(r=>['bits','words'].includes(r.mode) && r.perfect),'layers'],
    ['启程','完成 1 项日程',state.events.some(e => e.done),'check'],
    ['入定','累计专注 60 分钟',(state.focusSessions || []).reduce((n,s) => n + Number(s.minutes),0) >= 60,'timer'],
    ['温故','累计复习 10 次',state.questions.reduce((n,q) => n + (q.reviews?.length || 0),0) >= 10,'book'],
    ['满分','一轮拼对 5 个词',rounds.some(r => r.correct === 5 && r.count === 5),'spark'],
  ];
}

export function openMoments(state, openSheet, save, toast, edit) {
  const { recent, streak } = activity(state);
  const badges = milestones(state);
  const next = upcoming(state.events)[0];
  const tiles = [
    ['dates','考试倒计时',next ? (next.days ? '最近还有 '+next.days+' 天' : '今天有安排') : '考试与截止日','calendar'],
    ['plan','找空档','安排 15–90 分钟','clock'],
    ['math','24 点','四张牌算出 24','target'],
    ['words','英汉配对','单词与释义','book'],
    ['bits','进制配对','二、八、十六进制','layers'],
    ['spell','四级拼写','每轮 5 词','edit']
  ];
  const active = recent.filter(day => day.score).length;
  const rounds = state.wordRounds || [];
  const best = rounds.filter(r => r.count === 5).reduce((n,r) => Math.max(n,r.correct),0);
  const missed = new Set();
  for (const round of rounds) {
    for (const word of round.solved || []) missed.delete(word);
    for (const word of round.missed || []) missed.add(word);
  }
  const retry = vocabulary.filter(([word]) => missed.has(word));
  openSheet({title:'拾光', kicker:'学习足迹', body:`
    <div class="moments">
      <div class="memory-scene"><span>近 28 天 · 活跃 ${active} 天</span>
        <strong>连续学习 ${streak} 天</strong>
        <span>${recent.at(-1).score ? '今天已点亮' : '完成日程、专注、复习或挑战即可点亮今天'}</span>
      </div>
      <div class="play-tiles">${tiles.map(([mode,title,hint,symbol])=>{
        const roundsForMode=(state.playRounds||[]).filter(r=>r.mode===mode);
        const text=roundsForMode.length ? '最快 '+Math.min(...roundsForMode.map(r=>Number(r.seconds)))+' 秒 · '+roundsForMode.length+' 局' : hint;
        return `<button type="button" data-play="${mode}">${icon(symbol,19)}<b>${title}</b><small>${text}</small></button>`;
      }).join('')}</div>
      <section><h3>四级拼写记录</h3>
        <p>每轮 5 词 · ${rounds.length ? `最高 ${best} / 5 · 已完成 ${rounds.length} 轮` : '看释义写单词，答完看搭配'}</p>
        <div class="word-actions">
        ${retry.length ? `<button class="btn btn--soft" id="retryWords" type="button">重练错词（${retry.length}）</button>` : ''}</div>
      </section>
      <section><h3>学习日历</h3>
        <div class="day-map">${recent.slice(0,7).map(d => `<span>${weekdayCN(new Date(d.date+'T12:00:00'))}</span>`).join('')}
        ${recent.map((d,i) => `<button type="button" data-day="${i}" data-heat="${Math.min(3,Math.ceil(d.score / 2))}" aria-label="${describe(d)}" aria-pressed="${i===27}">${Number(d.date.slice(-2))}</button>`).join('')}</div>
        <p id="dayDetail" aria-live="polite">${describe(recent.at(-1))}</p>
      </section>
      <section><h3>成就印章 · ${badges.filter(b => b[2]).length} / ${badges.length}</h3>
        <div class="stamps">${badges.map(([title,goal,earned,symbol]) => `<div class="${earned ? 'earned' : ''}">${icon(earned ? symbol : 'lock',20)}<b>${title}</b><small>${goal}</small></div>`).join('')}</div>
      </section>
    </div>`});
  const root = document.querySelector('.moments');
  root.querySelector('.day-map').onclick = event => {
    const button = event.target.closest('[data-day]');
    if (!button) return;
    root.querySelector('[data-day][aria-pressed="true"]').setAttribute('aria-pressed','false');
    button.setAttribute('aria-pressed','true');
    root.querySelector('#dayDetail').textContent = describe(recent[Number(button.dataset.day)]);
  };
  const back = () => openMoments(state, openSheet, save, toast, edit);
  function play(pack) {
    let index = 0;
    const solved = [], missed = [];
    const start = performance.now();
    openSheet({title:'四级拼写挑战', kicker:'拾光', body:`<div class="word-game">
      <progress max="${pack.length}" value="0" aria-label="本轮进度"></progress>
      <p class="word-count"></p><h3 aria-live="polite"></h3>
      <form><input type="text" aria-label="拼写英文单词" lang="en" autocapitalize="none" spellcheck="false" autocorrect="off" autocomplete="off" maxlength="45" enterkeyhint="go">
      <div class="word-result" aria-live="polite"></div>
      <div class="word-actions"><button type="submit" class="btn btn--primary">核对</button>
      <button type="button" class="btn btn--soft" id="skipWord">不会</button></div></form>
    </div>`});
    const game = document.querySelector('.word-game');
    const input = game.querySelector('input');
    const check = game.querySelector('[type="submit"]');
    const skip = game.querySelector('#skipWord');
    const result = game.querySelector('.word-result');
    function promptWord() {
      const [word, meaning] = pack[index];
      game.querySelector('.word-count').textContent = `第 ${index + 1} / ${pack.length} 词 · 已答对 ${solved.length} 个`;
      game.querySelector('h3').textContent = meaning;
      input.value = '';
      input.placeholder = `${word[0]}… · ${word.length} 个字母`;
      input.readOnly = false;
      skip.hidden = false;
      check.textContent = '核对';
      result.replaceChildren();
      input.focus();
    }
    function grade(value) {
      const [word,,phrase] = pack[index];
      const right = word === value;
      (right ? solved : missed).push(word);
      input.readOnly = true;
      skip.hidden = true;
      game.querySelector('progress').value = index + 1;
      result.innerHTML = `<b>${right ? '正确' : '正确拼写'} · ${word}</b><p lang="en">${phrase}</p>`;
      check.textContent = index + 1 === pack.length ? '查看成绩' : '下一词';
      check.focus();
    }
    skip.onclick = () => grade('');
    game.querySelector('form').onsubmit = async event => {
      event.preventDefault();
      if (check.disabled) return;
      if (!input.readOnly) {
        if (!input.value.trim()) { input.focus(); return; }
        grade(input.value.trim().toLowerCase());
        return;
      }
      if (++index < pack.length) { promptWord(); return; }
      check.disabled = true;
      const seconds = Math.max(1, Math.round((performance.now() - start) / 1000));
      const round = {id:crypto.randomUUID(), date:toISODate(new Date()), count:pack.length, correct:solved.length, solved, missed, seconds};
      state.wordRounds ||= [];
      state.wordRounds.push(round);
      try { await save(); }
      catch {
        state.wordRounds = state.wordRounds.filter(r => r !== round);
        toast('成绩未保存，请检查设备空间后重试','error');
        index--;
        check.disabled = false;
        return;
      }
      if (!game.isConnected || !game.closest('dialog')?.open) return;
      game.innerHTML = `<div class="memory-scene"><span>${missed.length ? '本轮答对' : '全部答对'}</span><strong>${solved.length} / ${pack.length}</strong><span>用时 ${seconds} 秒</span></div>
        ${pack.filter(([word]) => missed.includes(word)).map(([word,meaning,phrase]) => `<div class="word-result"><b>${word} · ${meaning}</b><p>${phrase}</p></div>`).join('')}
        <div class="word-actions"><button class="btn btn--primary" type="button" id="againWords">${missed.length ? '重练本轮错词' : '再来一轮'}</button>
        <button class="btn btn--soft" type="button" id="returnMap">返回拾光</button></div>`;
      game.querySelector('#againWords').onclick = () => play(missed.length ? pack.filter(([word]) => missed.includes(word)) : shuffled(vocabulary).slice(0,5));
      game.querySelector('#returnMap').onclick = back;
      game.querySelector('#againWords').focus();
    };
    promptWord();
  }
  root.querySelectorAll('[data-play]').forEach(button=>button.onclick=()=>{
    const mode=button.dataset.play;
    if (mode==='spell') play(shuffled(vocabulary).slice(0,5));
    else launch(mode,{state,openSheet,save,back,vocabulary,edit});
  });
  if (retry.length) root.querySelector('#retryWords').onclick = () => play(shuffled(retry).slice(0,5));
}
