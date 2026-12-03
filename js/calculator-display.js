const scriptDigits = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const superPattern = /[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g;
const asSuper = value => [...value].map(char => char === '-' ? '⁻' : scriptDigits[Number(char)]).join('');
const expandSupers = value => value.replace(superPattern, digits => '^{' + [...digits].map(char => char === '⁻' ? '-' : scriptDigits.indexOf(char)).join('') + '}');

export function editableMath(value) {
  let text = value.replace(/\\(?:left|right)\b/g,'').replace(/\\(?:cdot|times)\b/g,'×').replace(/\\div\b/g,'÷')
    .replace(/\\pi\b/g,'π').replace(/\\(sin|cos|tan|ln|log|exp)\b/g,'$1').replace(/(?<![\\a-z])sqrt(?=\s*\()/g,'√');
  for (let i = 0; i < 12; i++) {
    const next = text.replace(/\\(?:d?frac|tfrac)\{([^{}]+)\}\{([^{}]+)\}/g,'(($1)÷($2))')
      .replace(/\\sqrt\{([^{}]+)\}/g,'√($1)').replace(/\^\{(-?\d+)\}/g,(_,n) => asSuper(n));
    if (next === text) break;
    text = next;
  }
  return text;
}

function resultParts(value) {
  return value.split(/[；\n]/).map(line => line.trim()).filter(Boolean).map(line => {
    const pair = /^([a-z]\s*=\s*)(.+?)\s+或\s+(.+)$/i.exec(line);
    if (pair) {
      const [,left,a,b] = pair;
      if (b === '-' + a || a === '-' + b) return [left+'±'+(b === '-' + a ? a : b)];
    }
    return line.split(/\s+或\s+/);
  });
}

function radicalTex(source) {
  const start = /(?:(?<![\\a-z])sqrt|√)\s*\(/.exec(source);
  if (!start) return source.replace(/√\s*([0-9.]+|[a-z])/g,'\\sqrt{$1}');
  const opening = start.index + start[0].length - 1;
  let depth = 1, cursor = opening + 1;
  while (cursor < source.length && depth) {
    if (source[cursor] === '(') depth++;
    if (source[cursor] === ')') depth--;
    cursor++;
  }
  if (depth) return source;
  return source.slice(0,start.index) + '\\sqrt{' + radicalTex(source.slice(opening+1,cursor-1)) + '}' + radicalTex(source.slice(cursor));
}

export function mathTex(value, result = false) {
  if (!result) return /\\begin\{/.test(value) ? [toTex(value.trim())] : value.trim().split(/\r?\n/).filter(Boolean).map(toTex);
  return resultParts(value).map(parts => parts.map(part => {
    const fraction = /^((?:[a-z]\s*=\s*)?±?\s*)(-?\d+)\s*\/\s*(\d+)$/.exec(part);
    if (fraction) return toTex(fraction[1]) + `\\frac{${fraction[2]}}{${fraction[3]}}`;
    return toTex(part);
  }).join('\\quad\\text{或}\\quad'));
}

function toTex(source) {
  return radicalTex(expandSupers(source))
    .replace(/(?<![\da-z.])(\d+(?:\.\d+)?)[eE]([+-]?\d+)(?![\da-z])/g,'$1\\times 10^{$2}')
    .replace(/\^\s*\((-?\d+)\)/g,'^{$1}').replace(/\^(-?\d+)/g,'^{$1}')
    .replace(/\{(align|aligned)\*\}/g,'{$1}').replace(/[×*]/g,'\\times ').replace(/÷/g,'\\div ').replace(/±/g,'\\pm ')
    .replace(/π/g,'\\pi ').replace(/−/g,'-')
    .replace(/(?<![\\a-z])(sin|cos|tan|ln|log|exp)\b/g,'\\$1').replace(/(?<!\\)%/g,'\\%');
}

function legibleText(value) {
  return editableMath(value).replace(/(?<![\\a-z])sqrt\(([^()]*)\)/g,'√($1)')
    .replace(/\^\(?(-?\d+)\)?/g,(_,n) => asSuper(n)).replaceAll('*',' × ');
}

export function showCalculatorMath(target, raw, {result = false} = {}) {
  const value = raw.trim();
  const fallback = legibleText(result ? resultParts(value).map(parts=>parts.join(' 或 ')).join('\n') : value);
  const usableFallback = !/[\\{}^]|\b(?:sqrt|nthroot|integrate)\s*\(/.test(fallback);
  target.textContent = usableFallback ? fallback : '数学公式';
  const pending = target.textContent;
  if (!value || /[\p{Script=Han}]/u.test(value.replace(/\s+或\s+/g,' ').replaceAll('；',';'))) return;
  const request = {};
  requests.set(target,request);
  import('./question-image.js?v=55').then(module => module.loadMathRenderer()).then(katex => {
    if (!target.isConnected || target.textContent !== pending || requests.get(target) !== request) return;
    const lines = mathTex(value,result).map(source => katex.renderToString(source,{trust:false,throwOnError:true,displayMode:false}));
    target.innerHTML = lines.map(line => `<span class="calc-math-line">${line}</span>`).join('');
  }).catch(() => {});
}

const requests = new WeakMap();
