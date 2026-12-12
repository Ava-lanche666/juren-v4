// Reuse one idle engine across nearby calculations. Parallel requests stay isolated.
let idle, eviction;
export function releaseMath(){
  clearTimeout(eviction);
  idle?.terminate();
  idle=null;
}
export function localMath(request) {
  return new Promise((resolve, reject) => {
    const worker = idle || new Worker(new URL('./math-worker.js?v=69',import.meta.url), {type:'module'});
    idle=null;
    clearTimeout(eviction);
    let settled=false;
    const finish = (error,value) => {
      if(settled)return;
      settled=true;
      clearTimeout(timer);
      worker.onmessage=null;
      worker.onerror=null;
      if(error || idle)worker.terminate();
      else {
        idle=worker;
        eviction=setTimeout(releaseMath,45000);
      }
      if(error)reject(Error(error));
      else resolve(value);
    };
    const timer=setTimeout(()=>finish('本机推演超过时间上限，请缩小算式范围。'),9000);
    worker.onerror=()=>finish('本机计算引擎加载失败。');
    worker.onmessage=({data})=>finish(data.error,data.result);
    try { worker.postMessage(request); } catch(error){ finish(error.message); }
  });
}

export function mathRequest(message) {
  const input = String(message||'').normalize('NFKC').trim().replace(/[？?。]+$/g,'').trim();
  if (!input || input.length>600) return null;
  let source=input,operation='numeric',variable='x', explicit=false;
  const command=/^(?:(?:请(?:你)?|帮我|麻烦你|给我)\s*)*(计算(?:一下)?|算一下|求导(?:数)?|求(?:不定)?积分|因式分解|展开|化简|解(?:这个|一元二次|一元一次)?方程)\s*[:：]?\s*/.exec(input);
  const suffix=/\s*(?:的)?(导数|不定积分|原函数|因式分解|展开式|值|解)\s*$/.exec(input);
  const op = word => /导/.test(word)?'derivative':/积分|原函数/.test(word)?'integral':/因式/.test(word)?'factor':/展开/.test(word)?'expand':/解/.test(word)?'solve':'numeric';
  if(command){explicit=true;operation=op(command[1]);source=input.slice(command[0].length);}
  else if(suffix){explicit=true;operation=op(suffix[1]);source=input.slice(0,suffix.index).replace(/^求\s*/,'');}
  else if(/^求\s*(?=[a-z0-9(\\√])/i.test(input)){explicit=true;source=input.replace(/^求\s*/,'');}
  const leading=/^对\s*([a-z])\s*[:：]\s*/.exec(source);
  const trailing=/\s*(?:对|关于)\s*([a-z])\s*(?:求导|积分)?$/.exec(source);
  if(leading){variable=leading[1];source=source.slice(leading[0].length);}
  if(trailing){variable=trailing[1];source=source.slice(0,trailing.index);}
  source=source.trim().replace(/^(?:f|y)\s*\(\s*([a-z])\s*\)\s*=\s*/i,(_,v)=>{variable=v;return '';});
  if(!leading&&!trailing)variable=source.match(/(?:^|[^a-zA-Z])([xyzt])(?=[^a-zA-Z]|$)/)?.[1]||variable;
  if(!source || /[\u3400-\u9fff]/.test(source))return null;
  if(!explicit&&!/[0-9a-z)]\s*[-+×*/÷^=]|\\(?:int|frac|sqrt)|\b(?:sin|cos|sqrt|log)\(/i.test(source))return null;
  if(!/[\d]|[xyzt]|\\(?:int|frac|sqrt)|\b(?:sin|cos|sqrt|log|exp)\(/.test(source))return null;
  if(!/^[\x20-\x7e\n\tπ∞√∫−×÷²³⁴]+$/.test(source))return null;
  if(operation==='solve'&&source.includes('\n'))operation='calculator-equation';
  return {operation,source,variable};
}
