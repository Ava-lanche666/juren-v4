const storageKey='juren.appearance.v1';
export const defaults={transparency:45,blur:22,art:16,saturation:46,grain:100,refraction:72,fog:false,fogLevel:48,details:true,motion:true,contrast:false,compact:false,enter:true,duration:60,alarm:0,clock:25};
export function sanitize(data={}) {
  const result={...defaults};
  for(const [key,value] of Object.entries(defaults)){
    if(typeof value==='boolean' && typeof data?.[key]==='boolean')result[key]=data[key];
  }
  for(const [key,min,max] of [['transparency',15,70],['blur',6,36],['fogLevel',15,85],['art',0,42],['saturation',0,100],['grain',65,155],['refraction',10,100],['clock',1,180]]){
    if(Number.isFinite(data?.[key]))result[key]=Math.max(min,Math.min(max,Math.round(data[key])));
  }
  if([15,25,30,45,50,60,90,120].includes(data?.duration))result.duration=data.duration;
  if([0,10,30,60,180,1440].includes(data?.alarm))result.alarm=data.alarm;
  return result;
}
function read(){
  try{return sanitize(JSON.parse(localStorage.getItem(storageKey)))}catch{return {...defaults}}
}
export const prefs=read();
const tabs=[['look','外观'],['tools','学习'],['coach','教练'],['privacy','账户'],['backup','数据']];
let tab='look', query='';
const range=(key,label,min,max,unit)=>`<label class="tune-line"><span>${label}</span><output data-meter="${key}">${prefs[key]}${unit}</output>
<input type="range" min="${min}" max="${max}" value="${prefs[key]}" data-tune="${key}" data-unit="${unit}"></label>`;
const toggle=(key,label,help)=>`<label class="pref-row"><span><b>${label}</b><small>${help}</small></span><input type="checkbox" role="switch" data-tune="${key}" ${prefs[key]?'checked':''}></label>`;
const picker=(key,label,items)=>`<label class="pref-row"><b>${label}</b><select class="input" data-tune="${key}">${items.map(x=>`<option value="${x.value}" ${prefs[key]===x.value?'selected':''}>${x.label}</option>`).join('')}</select></label>`;
export function settingsNav(){
  return `<div class="pref-nav">
    <input type="search" id="prefSearch" aria-label="搜索设置" placeholder="搜索设置，例如玻璃、闹钟、备份">
    <div class="pref-tabs" role="group" aria-label="设置分类">${tabs.map(([id,name])=>`<button type="button" data-group="${id}">${name}</button>`).join('')}</div>
    <div id="prefMatches" role="status"></div>
  </div>`;
}
export function visuals(){
  return `<section class="settings-card settings-card--full" data-part="look" data-keywords="通透 透明 磨砂 雾气 水滴 起雾 擦玻璃 特效 玻璃 预设 动画 按钮 色彩 饱和 高光 插图 插画 背景 模糊 还原 恢复 重置">
    <h3>玻璃与插画</h3><p>在本机即时生效。系统开启减弱透明度或增强对比度时，以系统偏好为准。</p>
    <div class="material-sample" aria-hidden="true"><span>聚仁 · 今日</span><i>学习空间</i></div>
    <div class="preset-bar"><button type="button" data-style="clear">清透</button><button type="button" data-style="silk">柔雾</button><button type="button" data-style="read">专注阅读</button></div>
    <div class="tune-grid">${range('transparency','玻璃透明度',15,70,'%')}${range('blur','背景模糊',6,36,' px')}${range('art','环境插图浓度',0,42,'%')}${range('saturation','插图饱和度',0,100,'%')}</div>
    ${toggle('fog','玻璃起雾','划过插图擦开水雾，停下 3 秒后重新凝结。增强可读性时暂停。')}
    <div class="fog-setting">${range('fogLevel','雾气浓度',15,85,'%')}</div>
    ${toggle('details','主题小插图','在教练、错题本和弹窗中显示主题物件')}
    ${toggle('motion','动态高光','跟随触点移动，关闭后保留静态玻璃')}
    ${toggle('contrast','增强可读性','加深文字和背景的对比，降低透光度')}
    ${toggle('compact','紧凑布局','减少卡片留白，保留触控区域')}
    <div class="pref-foot"><button type="button" data-style="reset">恢复材质默认值</button><small>不改变主题、壁纸和字号</small></div>
  </section>`;
}
export function glaze(){
  return `<div class="glaze-preview" aria-hidden="true"><strong>光影预览</strong></div>
  <div class="tune-grid glaze-controls">${range('refraction','折射强度',10,100,'%')}${range('grain','开片密度',65,155,'%')}</div>
  <div class="pref-foot"><button type="button" data-glaze-reset>恢复纹理参数</button><small>仅重置强度和密度</small></div>`;
}
export function studyDefaults(alarms,focus){
  return `<section class="settings-card settings-card--full" data-part="tools" data-keywords="计划 日历 时间 番茄钟 专注舱 默认时长 快捷键 提醒 闹钟">
    <h3>学习习惯</h3><p>以下设置保存在本机，新日程可单独调整，不改变已有安排。</p>
    ${picker('duration','新日程时长',[15,25,30,45,50,60,90,120].map(m=>({value:m,label:m+' 分钟'})))}
    ${picker('alarm','默认闹钟提醒',alarms)}
    <label class="pref-row"><span><b>专注时长（分钟）</b><small>可选 1–180 分钟，进行中的专注保持原时长</small></span>
    <input type="number" class="input" min="1" max="180" step="1" data-tune="clock" value="${focus}"></label>
    ${toggle('enter','回车发送消息','关闭后回车换行，按 Ctrl 或 ⌘ 加回车发送')}
  </section>`;
}

function apply(){
  const root=document.documentElement;
  root.style.setProperty('--opacity81',(100-prefs.transparency)+'%');
  root.style.setProperty('--blur81',prefs.blur+'px');
  root.style.setProperty('--art81',prefs.art+'%');
  root.style.setProperty('--chroma',prefs.saturation+'%');
  root.style.setProperty('--depth',prefs.refraction/100);
  if(root.dataset.grain!==String(prefs.grain))root.dataset.grain=String(prefs.grain);
  root.style.setProperty('--fog-level',prefs.fogLevel/100);
  const refreshFog=root.dataset.fog!==String(prefs.fog)||root.dataset.contrast!==String(prefs.contrast);
  for(const k of ['motion','contrast','details','compact','fog']){
    if(root.dataset[k]!==String(prefs[k]))root.dataset[k]=String(prefs[k]);
  }
  if(refreshFog)document.dispatchEvent(new Event('juren:fog-change'));
  for(const el of document.querySelectorAll('[data-tune]')){
    const k=el.dataset.tune;
    if(k==='clock')continue;
    if(el.type==='checkbox')el.checked=prefs[k];
    else el.value=String(prefs[k]);
    const meter=document.querySelector('[data-meter="'+k+'"]');
    if(meter)meter.textContent=prefs[k]+el.dataset.unit;
  }
  document.querySelectorAll('.glaze-controls input,[data-glaze-reset]').forEach(el=>el.disabled=root.dataset.glassFracture==='off');
  for(const btn of document.querySelectorAll('[data-style]')){
    const values=presets[btn.dataset.style];
    if(values)btn.setAttribute('aria-pressed',Object.entries(values).every(([k,v])=>prefs[k]===v));
  }
}
const presets={
  clear:{transparency:61,blur:15,art:23,contrast:false},
  silk:{transparency:38,blur:32,art:15,contrast:false},
  read:{transparency:20,blur:28,art:6,contrast:true}
};
export function showSettings(reset=false) {
  if(reset){tab='look';query='';}
  const input=document.getElementById('prefSearch');
  if(!input)return;
  if(input.value!==query)input.value=query;
  const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  let count=0;
  document.querySelectorAll('.settings-layout>[data-part]').forEach(card=>{
    const words=(card.dataset.keywords+' '+card.textContent).toLowerCase();
    card.hidden=terms.length?!terms.every(t=>words.includes(t)):card.dataset.part!==tab;
    const title=(card.querySelector('h3').textContent+' '+card.dataset.keywords).toLowerCase();
    card.style.order=terms.length && terms.every(t=>title.includes(t))?'-1':'';
    if(!card.hidden)count++;
  });
  document.querySelectorAll('.pref-tabs [data-group]').forEach(b=>b.setAttribute('aria-pressed',!terms.length && b.dataset.group===tab));
  const sample=document.querySelector('.fracture-sample--ice');
  if(sample?.clientWidth&&!sample.querySelector('canvas'))document.dispatchEvent(new Event('juren:show-samples'));
  document.getElementById('prefMatches').textContent=terms.length?(count?'找到 '+count+' 个设置分组':'没有匹配项，试试“主题”或“提醒”。'):'';
  apply();
}
export function selectGroup(id){
  tab=id;query='';showSettings();
}
export function initPreferences(toast,setClock){
  apply();
  function save(){
    apply();
    try {localStorage.setItem(storageKey,JSON.stringify(prefs));}
    catch {toast('设备存储不可用，设置仅在本次生效','error');}
  }
  window.addEventListener('storage',e=>{if(e.key===storageKey){Object.assign(prefs,read());apply();}});
  document.addEventListener('click',event=>{
    const btn=event.target.closest('button');
    if(!btn)return;
    if(btn.hasAttribute('data-glaze-reset')){
      prefs.grain=defaults.grain;prefs.refraction=defaults.refraction;save();return;
    }
    if(btn.dataset.group){
      selectGroup(btn.dataset.group);
      if(!btn.closest('.pref-tabs'))document.querySelector('.pref-tabs [aria-pressed=true]')?.focus();
      return;
    }
    if(btn.dataset.style){
      const values=presets[btn.dataset.style] || Object.fromEntries(['transparency','blur','art','saturation','fog','fogLevel','motion','details','compact','contrast'].map(k=>[k,defaults[k]]));
      Object.assign(prefs,values);save();
    }
  });
  function adjust(event){
    const el=event.target;
    if(el.id==='prefSearch'){query=el.value;showSettings();return;}
    const key=el.dataset?.tune;
    if(!key || !(key in defaults) || (el.type==='range')!==(event.type==='input'))return;
    const value=el.type==='checkbox'?el.checked:Number(el.value);
    if(key==='art'||key==='transparency')prefs.contrast=false;
    if(key==='clock'){
      if(!Number.isInteger(value)||value<1||value>180){el.value=el.defaultValue;toast('请输入 1–180 的整数','error');return;}
      setClock(value);el.defaultValue=String(value);
    }
    Object.assign(prefs,sanitize({...prefs,[key]:value}));save();
  }
  document.addEventListener('input',adjust);
  document.addEventListener('change',adjust);
}
