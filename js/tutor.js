import {addDays, toISODate, hhmmOf, minutesOf} from './parser.js';
import {topicOf} from './coach-local.js?v=80';

const reply = (text,kind,extra={})=>({text,engine:'local',context:{kind,...extra}});
const today = d=>toISODate(d);
const compact = x=>String(x||'').normalize('NFKC').toLowerCase().replace(/高数/g,'高等数学').replace(/线代/g,'线性代数').replace(/[^\p{Letter}\d]/gu,'');
const snippet = q=>String(q.text || q.subject || '').slice(0,130);
const recent = state => state.chats?.slice(-8).reverse().find(m=>m.role==='assistant')?.context;

function grams(s) {
  const t=compact(s).slice(0,400);
  return new Set(t.length<=1?[t]:Array.from({length:t.length-1},(_,i)=>t.slice(i,i+2)));
}
export function searchQuestions(qs,query,date) {
  const key=compact(query), terms=grams(key);
  if(!key)return [...qs].sort((a,b)=>Number(Boolean(b.nextReview && b.nextReview<=date))-Number(Boolean(a.nextReview && a.nextReview<=date)) || (a.mastery||0)-(b.mastery||0));
  const rows=qs.map(q=>{
    const fields=[q.subject,...(q.tags||[]),q.text,q.errorType,q.analysis?.summary].map(compact);
    const tokens=grams(fields.join(' '));
    return {q,exact:key && fields.some(s=>s.includes(key)),tokens};
  });
  const freq=new Map();
  for(const row of rows) for(const term of terms) if(row.tokens.has(term)) freq.set(term,(freq.get(term)||0)+1);
  return rows.map(({q,tokens,exact})=>{
    let score=exact?8:0,hits=0;
    for(const term of terms) if(tokens.has(term)){
      score+=Math.log(1+(rows.length+1)/(1+freq.get(term))); hits++;
    }
    if(key && !exact && (!hits || hits/terms.size<.3)) return null;
    return {q,score:score+(q.nextReview && q.nextReview<=date?2:0)+(100-(Number(q.mastery)||0))/100};
  }).filter(Boolean).sort((a,b)=>b.score-a.score).map(x=>x.q);
}

// Exact Gauss-Jordan elimination for small integer matrices.
function matrix(text) {
  if (!/(?:秩|消元|阶梯|行化简|rank)/i.test(text) || !/\d/.test(text)) return;
  const body=text.replace(/^[^\d+\-\[]*/,'').replace(/[^\d\]]*$/,'').trim();
  if (!/^[\[\]\d+\-,;\s]+$/.test(body) || !/[,;\n\s]/.test(body)) return;
  const rows=body.replace(/\]\s*,?\s*\[/g,';').replace(/[\[\]]/g,'').trim().split(/\s*[;\n]\s*/).map(row=>row.split(/[,\s]+/));
  const cols=rows[0].length;
  if(!cols||cols>7||rows.length>6||rows.some(row=>row.length!==cols||row.some(n=>!/^[-+]?\d{1,6}$/.test(n))))
    return reply('请按行输入至多 6 行、7 列的整数矩阵，每项最多 6 位数。例如「求秩 1 2 3; 2 4 6」。','matrix');
  const gcd=(a,b)=>b?gcd(b,a%b):a<0n?-a:a;
  function frac(n,d=1n){
    const g=gcd(n,d)*(d<0n?-1n:1n);
    return [n/g,d/g];
  }
  const mul=([a,b],[c,d])=>frac(a*c,b*d);
  const sub=([a,b],[c,d])=>frac(a*d-b*c,b*d);
  const fmt=([a,b])=>b===1n?String(a):a+'/'+b;
  const m=rows.map(row=>row.map(n=>frac(BigInt(n))));
  const log=[], pivots=[];
  let r=0;
  for(let j=0;j<cols && r<m.length;j++){
    const k=m.findIndex((row,i)=>i>=r && row[j][0]!==0n);
    if(k<0) continue;
    if(k!==r){ [m[k],m[r]]=[m[r],m[k]]; log.push('R'+(r+1)+' ↔ R'+(k+1)); }
    const [a,b]=m[r][j];
    if(a!==b) {
      m[r]=m[r].map(x=>mul(x,[b,a]));
      log.push('R'+(r+1)+' ÷ ('+fmt([a,b])+')');
    }
    for(let i=0;i<m.length;i++) if(i!==r && m[i][j][0]){
      const factor=m[i][j];
      m[i]=m[i].map((x,l)=>sub(x,mul(factor,m[r][l])));
      log.push('R'+(i+1)+' ← R'+(i+1)+' − ('+fmt(factor)+') × R'+(r+1));
    }
    pivots.push(j+1); r++;
  }
  return reply(['矩阵的秩为 '+r+'。',log.length?'初等行变换\n'+log.join('\n'):'原矩阵已是最简行阶梯形。',
    '最简行阶梯形\n'+m.map(row=>'[ '+row.map(fmt).join('　')+' ]').join('\n'),
    (r?'主元在第 '+pivots.join('、')+' 列。':'没有主元。')+'非零行有 '+r+' 行，所以秩是 '+r+'。若它是齐次方程组的系数矩阵，自由变量有 '+cols+' − '+r+' = '+(cols-r)+' 个。'].join('\n\n'),'matrix',{rank:r,cols});
}

function plan(text,state,prev,now) {
  const change=prev?.kind==='plan' && /^(那|改|换|再|明天|后天|今天|只|缩|延|\d|半小时|晚上|上午|下午)/.test(text) && /分钟|小时|明天|后天|今天|晚上|上午|下午/.test(text);
  if(!change && !/有空|空档|空闲|先学什么|该学什么|学什么好|现在学|先做什么|(?:安排|规划|计划|学习|复习).{0,9}(?:分钟|小时)|(?:分钟|小时).{0,8}(?:怎么|学|安排|复习)|(?:今天|今晚|明天|后天).{0,6}(?:怎么安排|怎么学|学什么|怎么复习|学习计划)/.test(text))return;
  if(/这周|本周|下周|每天/.test(text))return;
  const date=/明天|后天|今天|今晚/.test(text)?today(addDays(now,/后天/.test(text)?2:/明天/.test(text)?1:0)):change?prev.date:today(now);
  const length=text.match(/(\d{1,3}|半|一|两|二)\s*(分钟|小时)/);
  const duration=length?Number(({半:.5,一:1,两:2,二:2})[length[1]]??length[1])*(length[2]==='小时'?60:1):change?prev.duration:30;
  if(!Number.isInteger(duration)||duration<5||duration>240)return reply('请指定 5 至 240 分钟的学习时长。','duration');
  const period=text.match(/今晚|晚上|上午|下午|早上/)?.[0] || (change?prev.period:'');
  const limits=String(state.profile?.studyWindow||'').match(/(\d{1,2}:\d{2})\s*[-~—至到]\s*(\d{1,2}:\d{2})/);
  const [lo,hi]=/晚/.test(period)?[1080,1380]:/早|上午/.test(period)?[420,720]:period?[720,1080]:limits?[minutesOf(limits[1]),minutesOf(limits[2])]:[480,1320];
  let start=Math.max(lo,date===today(now)?Math.ceil((now.getHours()*60+now.getMinutes()+1)/5)*5:0);
  const busy=(state.events||[]).filter(e=>e.date===date).sort((a,b)=>minutesOf(a.start)-minutesOf(b.start));
  for (const e of busy){
    const left=minutesOf(e.start)-5,right=Math.max(minutesOf(e.end),minutesOf(e.start)+5)+5;
    if(start+duration<=left)break;
    start=Math.max(start,right);
  }
  const subject=text.match(/高数|高等数学|线性代数|线代|英语|四级|C语言|编程|仓颉|物理|电路/i)?.[0] || (change?prev.subject:'');
  const info={date,duration,period,subject};
  if(start+duration>hi)return reply(date+' 的 '+hhmmOf(lo)+'–'+hhmmOf(hi)+' 内没有连续 '+duration+' 分钟。可以说「改成 15 分钟」或「换到明天上午」。','plan',info);
  const next=(state.events||[]).filter(e=>!e.done && /^(exam|deadline)$/.test(e.category) &&
    (e.date>date||e.date===date && minutesOf(e.start)>start+duration) && (!subject||compact(e.title).includes(compact(subject))))
    .sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start))[0];
  const q=searchQuestions(state.questions||[],subject,date).find(q=>q.nextReview && q.nextReview<=date);
  const task=next?'准备「'+next.title+'」':q?'重做错题 #'+q.no+' · '+snippet(q).slice(0,35):subject||'自主学习';
  const prep=Math.max(1,Math.floor(duration*.15)),end=start+duration;
  const focus=/英语|四级/.test(subject+task)?'听一段短文，先记关键词，再逐句对照原文。':/编程|C语言|仓颉/.test(subject+task)?'独立写核心逻辑，用最小输入和边界值各跑一次。':'独立解一道题，卡住时标出最后能确定的一步。';
  return reply([date+'  '+hhmmOf(start)+'–'+hhmmOf(end)+' · '+task,
    next?'优先原因：'+next.date+' '+next.start+' 有'+(next.category==='exam'?'考试。':'截止事项。'):q?'这道题已经到复习时间。':'这个时段与已记录的日程没有冲突。',
    hhmmOf(start)+'　合上资料，写出已知条件和目标。',hhmmOf(start+prep)+'　'+focus,hhmmOf(end-prep)+'　核对结果，记下下次要复习的一点。'].join('\n'),'plan',{...info,slot:{date,start:hhmmOf(start),end:hhmmOf(end),title:task.slice(0,60)}});
}

function quiz(topic) {
  const rand=n=>Math.floor(Math.random()*n);
  let title,answer,reason;
  if(/指针|程序|数组|循环|C语言|编程/i.test(topic)){
    const n=2+rand(6),i=1+rand(n-1);
    title='C 语言中，int a['+n+']; int *p = a; 则 p + '+i+' 指向下标为几的元素？';
    answer=i;reason='p 指向 a[0]，每加 1 就前进一个 int，所以 p + '+i+' 指向 a['+i+']。';
  }else if(/秩|线代|线性|矩阵|向量|方程组/.test(topic)){
    const n=3+rand(7),r=1+rand(n-1);
    title='一个齐次线性方程组有 '+n+' 个未知量，系数矩阵的秩为 '+r+'。自由变量有几个？';
    answer=n-r;reason='每个主元对应一个基本变量。用未知量个数减去主元个数，得到 '+n+' − '+r+' = '+answer+'。';
  }else if(/积分/.test(topic)){
    const n=2+rand(6),k=1+rand(6);
    title='计算从 0 到 '+n+' 的定积分 ∫ '+(2*k)+'x dx。';
    answer=k*n*n;reason='原函数可以取 '+k+'x²，代入上限再减下限，得 '+k+' × '+n+'² − 0 = '+answer+'。';
  }else{
    const a=2+rand(8),b=1+rand(9),x=1+rand(4);
    title='已知 f(x) = '+a+'x² + '+b+'x，求 f′('+x+')。';
    answer=2*a*x+b;reason='逐项求导，f′(x) = '+2*a+'x + '+b+'。代入 x = '+x+'，得到 '+2*a+' × '+x+' + '+b+' = '+answer+'。';
  }
  return reply(title+'\n\n直接回复数字，我来核对。也可以发「提示」。','quiz',{topic,title,answer,reason});
}

export function tutor(text,state,now=new Date()) {
  const prev=recent(state);
  const qs=state.questions||[], date=today(now);
  const s=text.replace(/[。?!]+$/,'').trim();
  if(prev?.kind==='quiz'){
    if(/^提示|给点提示/.test(s))return reply(prev.reason.split(/[。，]/)[0]+'。再试一次，直接发数字。','quiz',prev);
    const answer=s.match(/^(?:我选|答案是?|应该是|等于|是|=)?\s*(-?\d+(?:\.\d+)?)$/);
    if(answer || /^(?:我)?(?:不会|不知道|答案|看答案|公布答案|怎么做|讲解)$/.test(s)){
      const correct=answer && Number(answer[1])===prev.answer;
      return reply((correct?'答对了。':answer?'你填的是 '+answer[1]+'，正确答案是 '+prev.answer+'。':'答案是 '+prev.answer+'。')+'\n\n'+prev.reason,'graded',{topic:prev.topic});
    }
  }
  if(/^(再来一题|换一题|再出一道|继续出题)$/.test(s) && ['quiz','graded'].includes(prev?.kind))return quiz(prev.topic);
  const base=s.match(/^(?:把|将)?(二|八|十六|十)进制(?:数)?\s*([0-9a-f]+)\s*(?:转为?|转换为|换成|变成)(二|八|十六|十)进制$/i);
  if(base){
    const radix={二:2,八:8,十:10,十六:16};
    const [from,to]=[radix[base[1]],radix[base[3]]];
    const digits=[...base[2].toUpperCase()];
    if(digits.length>40||digits.some(d=>parseInt(d,16)>=from))return reply('请检查数字是否符合原进制，最多输入 40 位。','base');
    const value=digits.reduce((n,d)=>n*BigInt(from)+BigInt(parseInt(d,16)),0n);
    const terms=digits.map((d,i)=>parseInt(d,16)+' × '+from+String(digits.length-1-i).split('').map(x=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[x]).join(''));
    return reply(base[1]+'进制 '+base[2]+' = '+base[3]+'进制 '+value.toString(to).toUpperCase()+'。\n\n按位权展开：'+terms.join(' + ')+' = '+value.toString()+'（十进制）。'+(to!==10?'再反复除以 '+to+'，把余数倒过来读。':''),'base');
  }
  const m=matrix(s);
  if(m)return m;
  if(prev?.kind==='matrix' && /自由变量|几个主元|为什么|几列/.test(s) && !/\d/.test(s) && prev.cols)
    return reply('上一个矩阵有 '+prev.cols+' 列、'+prev.rank+' 个主元。作为系数矩阵时，每个没有主元的列对应一个自由变量，所以有 '+(prev.cols-prev.rank)+' 个。','matrix',prev);
  const p=plan(s,state,prev,now);
  if(p)return p;
  if(/考考我|考我|出(?:一[道个题]|道题|个题|题)|来一道|随堂测验|来一题/.test(s) && !/错题/.test(s)){
    const topic=topicOf(s)?.name||s.match(/高数|线代|C语言|编程/i)?.[0]||prev?.topic||qs.filter(q=>q.nextReview<=date)[0]?.tags?.[0]||'导数';
    if(/导数|微分|高数|积分|指针|程序|数组|循环|C语言|编程|秩|线代|线性|矩阵|向量|方程组/i.test(topic))return quiz(topic);
  }
  const ref=s.match(/(?:#|错题第?|第)\s*(\d+)\s*(?:题|道)?/);
  if(ref && (/错题|#/.test(s)||prev?.kind==='list') || prev?.kind==='question' && /答案|解析|讲解|提示|怎么做|思路/.test(s)){
    const q=ref?qs.find(q=>q.no===Number(ref[1])):qs.find(q=>q.id===prev.id);
    if(!q)return reply('错题本中没有找到这道题，请核对编号。','list');
    const hint=/提示|不要答案|别给答案/.test(s);
    const detail=hint?q.analysis?.steps?.[0]:[q.correctAnswer?'已记录答案：'+q.correctAnswer:'尚未录入标准答案。',q.analysis?.diagnosis,...(q.analysis?.steps||[])].filter(Boolean).join('\n');
    return reply('#'+q.no+' · '+q.subject+'\n'+snippet(q)+'\n\n'+(detail||'还没有提示。先写下题目给出的已知条件。'),'question',{id:q.id});
  }
  if(/错题/.test(s)&&/查|搜|找|有关|相关|复习|有哪些|哪道|薄弱|到期|优先/.test(s)){
    const key=s.replace(/多少道|多少|今天|给我|帮我|想要|有关|相关|到期|薄弱|优先|错题本?|找出|查找|查询|搜索|一下|先复习|复习|哪些|哪道|哪几道|应该|关于|看看|推荐|有|问|一下|请|我|的|找|搜|查|该|先|要|了|吗|呢|中|里|几道|什么/g,'');
    if(!qs.length)return reply('错题本还是空的。点「标记为错题」录入第一题后，就能按学科、知识点和到期时间检索。','list');
    const rows=searchQuestions(qs,key,date).filter(q=>!/到期/.test(s)||q.nextReview<=date);
    if(!rows.length&&!key&&/到期/.test(s))return reply('今天没有到期错题。错题本共 '+qs.length+' 道题。','list');
    return reply(rows.length?'找到 '+rows.length+' 道相关错题，优先列出匹配度高、到期或掌握度较低的题。\n\n'+rows.slice(0,5).map(q=>'#'+q.no+' · '+(q.nextReview<=date?'待复习':'掌握 '+q.mastery+'%')+'\n'+snippet(q)).join('\n\n')+'\n\n回复「#'+rows[0].no+' 提示」可以先看第一步。':'没有匹配的错题。可以换一个关键词，例如「找矩阵错题」。','list');
  }
  if(/(?:专注|学习).{0,6}(多久|多长|多少分钟|统计|了多少)|学习周报|学习报告|学习复盘/.test(s)){
    const start=/今天/.test(s)?date:today(addDays(now,-6));
    const within=d=>d>=start && d<=date;
    const sessions=(state.focusSessions||[]).filter(x=>within(x.date));
    const reviews=qs.flatMap(q=>q.reviews||[]).filter(r=>within(today(new Date(r.at))));
    const games=(state.playRounds||[]).filter(r=>within(r.date)).length;
    const words=(state.wordRounds||[]).filter(r=>within(r.date));
    return reply([start===date?'今日学习记录':'近 7 天学习记录','专注 '+sessions.reduce((a,b)=>a+Number(b.minutes),0)+' 分钟，共 '+sessions.length+' 次。','完成日程 '+(state.events||[]).filter(e=>e.done&&within(e.date)).length+' 项，复习错题 '+reviews.length+' 次。','拼写答对 '+words.reduce((n,r)=>n+r.correct,0)+' / '+words.reduce((n,r)=>n+r.count,0)+' 词，完成挑战 '+games+' 局。'].join('\n'),'report');
  }
  if(/粗心|计算.{0,4}丢分/.test(s))return reply('先把验算拆成三次。\n1. 抄题后圈出负号、指数和范围。\n2. 每行只做一次变换，遇到除法先标记分母不能为零。\n3. 最后把答案代回原式。比如 x² = 9，既要验 3，也要验 −3。','check');
  if(/^(?:那|再|请|给我|帮我|能不能|可以|接着|继续|详细|具体|讲讲|解释|怎么|举|换|有|为什么|没|不|请问|这个|例子|易错|做题|只要|简单|答案|提示)/.test(s) && prev?.kind==='lesson' && !topicOf(s) && /例子|举例|没懂|没看懂|为什么|易错|做题方法|简单点|再讲|讲细|答案|提示/.test(s)){
    const lesson=topicOf(prev.topic);
    if(lesson)return reply(/易错/.test(s)?lesson.mistake:/为什么/.test(s)?lesson.why:/方法/.test(s)?lesson.method:lesson.example,'lesson',prev);
  }
}
