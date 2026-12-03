export function localMath(request) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./math-worker.js?v=68',import.meta.url), {type:'module'});
    const finish = (error, value) => {
      clearTimeout(timer);
      worker.terminate();
      if (error) reject(Error(error));
      else resolve(value);
    };
    const timer = setTimeout(() => finish('本机推演超过时间上限，请缩小算式范围。'), 9000);
    worker.onerror = () => finish('本机计算引擎加载失败。');
    worker.onmessage = ({data}) => finish(data.error, data.result);
    worker.postMessage(request);
  });
}

export function mathRequest(message) {
  const input = message.trim().replace(/[？?。]+$/g,'').trim();
  const command = /^(?:请|帮我)?(?:计算|算一下|求导|求(?:不定)?积分|因式分解|展开|化简|解方程)\s*[：:]?\s*/.exec(input);
  if (!command && (/[\u3400-\u9fff]/.test(input) || !/[0-9)]\s*[-+×*/÷^=]|\\(?:int|frac|sqrt)|\b(?:sin|cos|sqrt)\(/.test(input))) return null;
  const word = command?.[0] || '';
  const operation = /求导/.test(word) ? 'derivative' : /积分/.test(word) ? 'integral' :
    /因式/.test(word) ? 'factor' : /展开/.test(word) ? 'expand' : /解方程/.test(word) ? 'solve' : 'numeric';
  const source = input.slice(word.length).replace(/^对\s*([a-z])\s*[:：]\s*/,'').trim();
  const variable = input.slice(word.length).match(/^对\s*([a-z])\s*[:：]/)?.[1] ||
    (source.match(/\b(?:x|y|z|t)\b/)?.[0] || 'x');
  return source ? { operation, source, variable } : null;
}
