import { addDays, findConflicts, hhmmOf, minutesOf, toISODate, weekdayCN } from './parser.js';

const validTime = /^(?:[01]?\d|2[0-3]):[0-5]\d$/;
const pad = 10;
const defaultWindow = [9 * 60, 22 * 60];

function windowFrom(text) {
  const match = String(text || '').match(/(\d{1,2}[:：]\d\d)\s*[-–—~～到至]\s*(\d{1,2}[:：]\d\d)/);
  if (!match) return defaultWindow;
  const times = match.slice(1).map(value => value.replace('：', ':'));
  return times.every(value => validTime.test(value)) && minutesOf(times[1]) > minutesOf(times[0])
    ? times.map(minutesOf) : defaultWindow;
}

function freeSlots(events, start, end) {
  let edge = start;
  const free = [];
  for (const event of events) {
    const left = Math.max(start, minutesOf(event.start) - pad);
    const right = Math.min(end, Math.max(minutesOf(event.end), minutesOf(event.start) + 15) + pad);
    if (right <= edge) continue;
    if (left >= end) break;
    if (left > edge) free.push([edge,left]);
    edge = right;
  }
  if (edge < end) free.push([edge,end]);
  return free;
}

export function makeDayPlans(events, { start = new Date(), days = 7, now = new Date(), studyWindow = '' } = {}) {
  const usable = events.filter(event => !event.done && event.date && validTime.test(event.start))
    .sort((a,b) => a.date.localeCompare(b.date) || minutesOf(a.start) - minutesOf(b.start));
  const today = toISODate(now);
  const [opens, closes] = windowFrom(studyWindow);
  const prepared = new Set();
  return Array.from({length:days}, (_, i) => {
    const day = addDays(start,i);
    const date = toISODate(day);
    const fixed = usable.filter(event => event.date === date && event.category !== 'deadline');
    const deadlines = usable.filter(event => event.date === date && event.category === 'deadline');
    const notBefore = date === today ? (now.getHours() * 60 + now.getMinutes() + 9) : opens;
    const available = date < today ? [] : freeSlots(fixed, Math.max(opens, Math.ceil(notBefore / 10) * 10), closes);
    const upcoming = usable.find(event => (event.category === 'deadline' || event.category === 'exam') && !prepared.has(event)
      && event.date >= date && event.date <= toISODate(addDays(day,2))
      && (event.date !== date || minutesOf(event.start) > notBefore));
    const cutoff = upcoming?.date === date ? minutesOf(upcoming.start) - pad : closes;
    const preferred = upcoming && available.find(([left,right]) => Math.min(right,cutoff) - left >= 30);
    const general = available.find(([left,right]) => right - left >= 45);
    const chosen = preferred || general;
    if (preferred) prepared.add(upcoming);
    const focus = chosen ? {
      start:hhmmOf(chosen[0]),
      end:hhmmOf(chosen[0] + (preferred ? Math.min(45, Math.floor((Math.min(chosen[1],cutoff)-chosen[0]) / 5) * 5) : 45)),
      label:preferred ? (upcoming.category === 'exam' ? '考前复习 · ' : '提前处理 · ') + upcoming.title : '留给最重要的学习任务',
    } : null;
    return { date, weekday:weekdayCN(day), fixed, deadlines, focus, conflicts:findConflicts(fixed), past:date < today };
  });
}

export function planText(plans) {
  return plans.map(day => {
    const items = day.fixed.map(e=>e.start + '–' + (e.end || e.start) + ' ' + e.title)
      .concat(day.deadlines.map(e=>e.start + ' 截止 · ' + e.title));
    return [
      day.date.slice(5).replace('-','/') + ' ' + day.weekday,
      items.length ? items.join('；') : '无固定日程',
      day.conflicts.length ? '有 ' + day.conflicts.length + ' 处冲突，请先确认。' : '',
      day.focus ? '建议 ' + day.focus.start + '–' + day.focus.end + ' ' + day.focus.label
        : day.past ? '' : '常用学习时段内没有合适的连续空档。',
    ].filter(Boolean).join('\n');
  }).join('\n\n');
}
