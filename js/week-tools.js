import { addDays, toISODate, weekdayCN } from './parser.js';

export function repeatDates(first, mode, count) {
  if (mode === 'once') return [first];
  const start = new Date(first + 'T12:00:00');
  if (!['daily', 'weekly', 'weekdays'].includes(mode) || !Number.isInteger(count)
      || count < 2 || count > 30 || !Number.isFinite(start.getTime())) return [];
  const dates = [];
  for (let offset = 0; dates.length < count; offset += mode === 'weekly' ? 7 : 1) {
    const day = addDays(start, offset);
    if (mode === 'weekdays' && [0, 6].includes(day.getDay())) continue;
    dates.push(toISODate(day));
  }
  return dates;
}

export function weekSummary(state, start) {
  const days = Array.from({ length:7 }, (_, index) => {
    const day = addDays(start, index);
    return { date:toISODate(day), label:weekdayCN(day), total:0, done:0, minutes:0, reviews:0, correct:0 };
  });
  const byDate = new Map(days.map(day => [day.date, day]));
  for (const event of state.events) {
    const day = byDate.get(event.date);
    if (!day) continue;
    day.total++;
    if (event.done) day.done++;
  }
  for (const session of state.focusSessions || []) {
    const day = byDate.get(session.date);
    if (day) day.minutes += Number(session.minutes) || 0;
  }
  for (const question of state.questions) {
    for (const review of question.reviews || []) {
      const day = byDate.get(toISODate(new Date(review.at)));
      if (!day) continue;
      day.reviews++;
      if (review.result === 'good') day.correct++;
    }
  }
  return days;
}
