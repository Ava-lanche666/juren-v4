import { addDays, toISODate, startOfWeek, weekdayCN, minutesOf, hhmmOf, findConflicts, EVENT_CATEGORIES } from './parser.js';
import { icon, weatherIcon, weatherMeta } from './icons.js?v=69';

const html = (s='') => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const local = iso => new Date(iso+'T12:00:00');
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const titleMonth=d=>d.getFullYear()+'年'+(d.getMonth()+1)+'月';
const dateLabel=d=>(d.getMonth()+1)+'月'+d.getDate()+'日';
const smallDate=d=>(d.getMonth()+1)+'/'+d.getDate();
const countLabel=n=>n?n+' 项':'暂无日程';
const category=e=>Object.hasOwn(EVENT_CATEGORIES,e.category)?e.category:'personal';
const title=e=>e.title||'未命名日程';
const when=e=>e.start+(e.end&&e.start!==e.end?' – '+e.end:'');
const importance=e=>e.importance==='critical'?'关键':e.importance==='important'?'重要':'';
export const modes=['week','month','list'];
export function savedMode(){
  try{const m=localStorage.getItem('juren.calendar.mode');if(modes.includes(m))return m;}catch{}
  return 'week';
}
export function moveDate(iso,delta,unit){
  const d=local(iso);
  if(unit!=='month')return toISODate(addDays(d,delta*7));
  const day=d.getDate();
  d.setDate(1);d.setMonth(d.getMonth()+delta);
  d.setDate(Math.min(day,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));
  return toISODate(d);
}
export function monthDates(iso){
  const d=local(iso);
  d.setDate(1);
  const first=startOfWeek(d);
  const days=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();
  const weeks=Math.ceil((days+(d.getDay()+6)%7)/7);
  return seq(7*weeks,i=>addDays(first,i));
}

// Columns are reused only inside each connected group. Short events reserve
// a readable minimum height without changing their actual times or conflicts.
export function packDay(events,minSpan=24){
  const items=events.map(event=>{
    const start=Math.min(1439,Math.max(0,minutesOf(event.start)||0));
    const end=Math.min(1440,Math.max(start+1,minutesOf(event.end)||0));
    const top=Math.min(start,1440-minSpan);
    return {event,start,end,top,bottom:Math.max(end,top+minSpan)};
  }).sort((a,b)=>a.top-b.top||a.start-b.start||b.end-a.end);
  let group=[],ends=[],until=-1;
  function flush(){
    for(const item of group)item.count=ends.length;
    group=[];ends=[];
  }
  for(const item of items){
    if(item.top>=until)flush();
    const free=ends.findIndex(t=>t<=item.top);
    item.col=free<0?ends.length:free;
    ends[item.col]=item.bottom;
    group.push(item);until=Math.max(until,item.bottom);
  }
  flush();
  return items;
}
export function slotAt(y,height){
  return Math.max(0,Math.min(1425,Math.floor(y*96/height)*15));
}
const arrow=(dir,unit,mini=false)=>`<button type="button" data-action="cal-step" data-amount="${dir}" data-unit="${unit}" aria-label="${mini?'小日历':''}${dir<0?'上一':'下一'}${unit==='month'?'月':'周'}">${icon(dir<0?'chevronLeft':'chevronRight',17)}</button>`;
const dots=items=>`<span class="cal-dots" aria-hidden="true">${items.slice(0,3).map(e=>`<i data-kind="${category(e)}"></i>`).join('')}</span>`;
function dayAttrs(iso,items,ctx){
  const d=local(iso),today=iso===ctx.today;
  return `type="button" data-action="cal-date" data-date="${iso}" aria-pressed="${ctx.selected===iso}" ${today?'aria-current="date"':''} aria-label="${titleMonth(d)}${d.getDate()}日 ${weekdayCN(d)}，${countLabel(items.length)}"`;
}
function monthGrid(ctx,mini){
  const current=ctx.selected.slice(0,7);
  return `<div class="cal-matrix ${mini?'cal-tiny':'cal-month'}">
    ${[...'一二三四五六日'].map(x=>`<span class="cal-dow">${mini?'':'周'}${x}</span>`).join('')}
    ${monthDates(ctx.selected).map(d=>{
      const iso=toISODate(d),items=ctx.byDay.get(iso)||[];
      return `<button ${dayAttrs(iso,items,ctx)} class="cal-date ${iso.startsWith(current)?'':'outside'}">
        <b>${d.getDate()}</b>${dots(items)}
        ${mini?'':`<span class="cal-previews">${items.slice(0,2).map(e=>`<span data-kind="${category(e)}" class="${e.done?'finished':''}">${html(title(e))}</span>`).join('')}${items.length>2?`<small>另有 ${items.length-2} 项</small>`:''}</span>`}
      </button>`;
    }).join('')}
  </div>`;
}
function miniCalendar(ctx){
  return `<section class="cal-mini" aria-label="小日历">
    <div class="cal-mini-head"><b>${titleMonth(local(ctx.selected))}</b>${arrow(-1,'month',true)}${arrow(1,'month',true)}</div>
    ${monthGrid(ctx,true)}
  </section>`;
}
function flags(e,conflicts){
  if(e.done)return '已完成';
  return [conflicts.has(e.id)?'时间冲突':'',importance(e)].filter(Boolean).join(' · ');
}
function agendaRow(e,ctx){
  const note=flags(e,ctx.conflicts);
  const meta=[EVENT_CATEGORIES[category(e)],e.location].filter(Boolean).join(' · ');
  return `<div class="cal-row ${e.done?'finished':''}" data-kind="${category(e)}">
    <button type="button" data-action="cal-done" data-id="${html(e.id)}" aria-label="${e.done?'撤销完成':'标为完成'} ${html(title(e))}" aria-pressed="${!!e.done}">${e.done?icon('check',15):''}</button>
    <button type="button" class="cal-open" data-action="open-event" data-id="${html(e.id)}">
      <time>${html(when(e))}</time><b>${html(title(e))}</b>
      <small>${html(meta)}</small>${note?`<em>${note}</em>`:''}
    </button>
  </div>`;
}
function dayPanel(ctx){
  const {selected,today,byDay,weather}=ctx;
  const d=local(selected),items=byDay.get(selected)||[],w=weather(selected);
  const n=items.filter(e=>e.done).length;
  const add=`<button type="button" data-action="add-event-day" data-date="${selected}" class="cal-add">${icon('plus',16)} 添加日程</button>`;
  return `<aside class="cal-detail" aria-label="当天安排">
    <div class="cal-land">
      <div><span>${selected===today?'今天 · ':''}${weekdayCN(d)}</span><h3>${dateLabel(d)}</h3></div>
      ${w?`<span class="cal-weather" title="${weatherMeta(w.code).label}">${weatherIcon(w.code,17)} ${html(w.max)}°</span>`:''}
    </div>
    <div class="cal-agenda"><div class="cal-subhead"><b>当天安排</b><span>${items.length?'已完成 '+n+' / '+items.length:''}</span></div>
      ${items.length?`<div class="cal-rows">${items.map(e=>agendaRow(e,ctx)).join('')}</div>`:`<div class="cal-empty"><i aria-hidden="true"></i><span>${ctx.pending?'没有待办日程':'这一天还没有安排'}</span></div>`}
      ${add}
    </div>
  </aside>`;
}
function listView(ctx){
  return `<div class="cal-list">${ctx.days.map(d=>{
    const iso=toISODate(d),items=ctx.byDay.get(iso)||[];
    return `<section class="${iso===ctx.selected?'chosen':''}">
      <div class="cal-list-date"><button ${dayAttrs(iso,items,ctx)}><b>${weekdayCN(d)}</b> ${dateLabel(d)}${iso===ctx.today?' · 今天':''}</button>
        <button type="button" data-action="add-event-day" data-date="${iso}" aria-label="${dateLabel(d)}添加日程">${icon('plus',17)}</button>
      </div>
      ${items.length?items.map(e=>agendaRow(e,ctx)).join(''):`<span class="cal-vacant">${ctx.pending?'无待办':'暂无安排'}</span>`}
    </section>`;
  }).join('')}</div>`;
}
function block(item,ctx){
  const {event:e,top,bottom,col,count}=item;
  const span=bottom-top,flag=flags(e,ctx.conflicts);
  const label=html([when(e),title(e),e.location,flag].filter(Boolean).join(' · '));
  return `<button type="button" class="cal-block ${e.done?'finished':''} ${span<49?'brief':''} ${count>1?'narrow':''}" data-kind="${category(e)}"
    data-action="open-event" data-id="${html(e.id)}" title="${label}" aria-label="${label}"
    style="top:${top/14.4}%;height:calc(${span/14.4}% - 2px);left:calc(${col*100/count}% + 1px);width:calc(${100/count}% - 2px)">
    <b>${html(title(e))}</b><time>${html(count>1?e.start:when(e))}</time>
    ${span>=73&&e.location?`<small>${html(e.location)}</small>`:''}
    ${ctx.conflicts.has(e.id)?'<i aria-hidden="true"></i>':''}
  </button>`;
}
function weekView(ctx){
  const {days,selected,today,byDay,weather}=ctx;
  const headers=days.map(d=>{
    const iso=toISODate(d),items=byDay.get(iso)||[],w=weather(iso);
    return `<button ${dayAttrs(iso,items,ctx)} class="cal-date">
      <span>${weekdayCN(d)}</span><b>${d.getDate()}</b>
      ${w?`<small>${weatherIcon(w.code,14)} ${html(w.max)}°</small>`:''}${dots(items)}
    </button>`;
  }).join('');
  const hours=seq(24,i=>`<time>${hhmmOf(i*60)}</time>`).join('');
  const columns=days.map(d=>{
    const iso=toISODate(d),items=packDay(byDay.get(iso)||[]);
    return `<div class="cal-column ${selected===iso?'chosen':''}" data-date="${iso}">
      ${items.map(item=>block(item,ctx)).join('')}
      ${iso===today?'<span class="cal-now" aria-hidden="true"></span>':''}
      <span class="cal-hover" aria-hidden="true"></span>
    </div>`;
  }).join('');
  return `<div class="cal-scroll" tabindex="0" role="region" aria-label="每周课表，纵向滚动查看全天">
    <div class="cal-week-head"><span>时间</span>${headers}</div>
    <div class="cal-grid"><div class="cal-hours">${hours}</div>${columns}</div>
  </div>`;
}
export function calendarHTML({events,selected,today,start,mode,pending,weather,weekNo,deadlines}){
  const byDay=new Map(),days=seq(7,i=>addDays(start,i));
  const last=toISODate(days[6]),first=toISODate(start);
  const month=mode==='month',unit=month?'month':'week';
  const visible=[];
  for(const e of events){
    if(!e.date || (pending&&e.done))continue;
    if(!byDay.has(e.date))byDay.set(e.date,[]);
    byDay.get(e.date).push(e);
    if(month?e.date.slice(0,7)===selected.slice(0,7):e.date>=first&&e.date<=last)visible.push(e);
  }
  for(const list of byDay.values())list.sort((a,b)=>minutesOf(a.start)-minutesOf(b.start));
  const pairs=findConflicts(visible.filter(e=>!e.done));
  const conflicts=new Set(pairs.flatMap(p=>[p.a.id,p.b.id]));
  const ctx={byDay,selected,today,weather,days,pending,conflicts};
  const deadlineCount=visible.filter(e=>!e.done&&e.category==='deadline').length;
  const caption=month?'整月':`第 ${weekNo} 周 · ${smallDate(days[0])} – ${smallDate(days[6])}`;
  const monthName=titleMonth(local(selected));
  const selector=modes.map((m,i)=>`<button type="button" data-action="cal-mode" data-mode="${m}" aria-pressed="${m===mode}">${['周','月','清单'][i]}</button>`).join('');
  return {
    mini:miniCalendar(ctx),
    markup:`<section class="cal-shell ${deadlines?'cal-deadlines':''}" data-mode="${mode}" aria-label="日历">
      <div class="cal-toolbar">
        <div class="cal-title" aria-live="polite">
          <label title="跳转到指定日期"><b>${monthName}</b>${icon('calendar',16)}<input type="date" value="${selected}" aria-label="跳转到指定日期" min="1000-01-01" max="9998-12-31" id="calJump"></label>
          <small>${caption} · ${visible.length} 项${pending?'待办':''}</small>
        </div>
        <div class="cal-modes" role="group" aria-label="日历视图">${selector}</div>
        <div class="cal-stepper">${arrow(-1,unit)}<button type="button" data-action="cal-today">今天</button>${arrow(1,unit)}</div>
        <button class="cal-options" type="button" aria-label="日历显示选项" title="日历显示选项" data-action="cal-options">${icon('layers',18)}${pending?'<i></i>':''}</button>
      </div>
      <div class="cal-space">
        <div class="cal-paper">
          ${month?monthGrid(ctx,false):mode==='list'?listView(ctx):weekView(ctx)}
          <footer class="cal-foot">
            <div class="cal-status">
              ${pairs.length?`<button type="button" data-action="cal-conflicts">${icon('alert',15)} ${pairs.length} 处冲突</button>`:''}
              ${deadlines&&deadlineCount?`<span>${deadlineCount} 项待截止</span>`:''}
              ${pending?'<button type="button" data-action="cal-pending">仅待办 ×</button>':''}
              ${!month&&mode!=='list'?'<span class="cal-tip">点空白处新建 · 上下滚动查看全天</span>':''}
            </div>
            <button type="button" data-action="week-report">${icon('calendar',15)} 每周回顾</button>
          </footer>
        </div>
        ${dayPanel(ctx)}
      </div>
    </section>`
  };
}
