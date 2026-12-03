import { localMath } from './local-math.js?v=69';
import { useInkModel } from './ink-client.js?v=67';
import { recognizeStructuredInk } from './structured-ink.js?v=66';
import { hasEquation } from './equation-input.js?v=66';
import { eraseStrokes } from './ink-eraser.js?v=66';
import { bindArchiveExtraction } from './archive-ui.js?v=66';
import { editableMath, showCalculatorMath } from './calculator-display.js?v=67';
import { icon } from './icons.js?v=69';

const functions = {sin:Math.sin,cos:Math.cos,tan:Math.tan,asin:Math.asin,acos:Math.acos,atan:Math.atan,sqrt:Math.sqrt,cbrt:Math.cbrt,ln:Math.log,log:Math.log10,exp:Math.exp,abs:Math.abs,floor:Math.floor,ceil:Math.ceil};
export function normalizeMath(expression) {
  const supers = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  let text = expression.trim().replaceAll('×','*').replaceAll('·','*').replaceAll('÷','/').replaceAll('−','-').replaceAll('π','pi').replaceAll('\\pi','pi')
    .replaceAll('（','(').replaceAll('）',')').replaceAll('，',',').replace(/\s*=\s*$/,'')
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, v => '^(' + [...v].map(c => c === '⁻' ? '-' : supers.indexOf(c)).join('') + ')')
    .replace(/\$|\\left|\\right/g,'').replace(/\\(?:cdot|times)/g,'*').replace(/\\div/g,'/');
  for (let i = 0; i < 12; i++) {
    const prior = text;
    text = text.replace(/\\(?:d?frac|tfrac)\{([^{}]*)\}\{([^{}]*)\}/g,'(($1)/($2))').replace(/\\sqrt\{([^{}]*)\}/g,'sqrt($1)');
    if (text === prior) break;
  }
  return text.replace(/[{}]/g, c => c === '{' ? '(' : ')')
    .replace(/\\(sin|cos|tan|ln|log|exp)\b/g,'$1')
    .replace(/√\s*(\d+(?:\.\d+)?)/g,'sqrt($1)').replaceAll('√','sqrt');
}
export function normalizeHandwritingDraft(text, confidence) {
  const normalized = text.replace(/[！-～]/g, char => String.fromCharCode(char.charCodeAt(0) - 0xfee0));
  if (!normalized.trim() || (Number.isFinite(confidence) && confidence < 40)) return null;
  const draft = normalizeMath(normalized.toLowerCase().replace(/[\r\n]+/g, ' '));
  if (!draft || /[^0-9a-z.()+*,/^!%\s-]/.test(draft)) return null;
  const names = draft.match(/[a-z]+/g) || [];
  if (names.some(name => !Object.hasOwn(functions, name) && !['e','pi','x','pow','min','max','integral','diff','sum'].includes(name))) return null;
  return draft;
}

export function calculate(expression, degrees = false) {
  if (expression.length > 600) throw Error('算式最多 600 个字符。');
  const tokens = normalizeMath(expression).match(/(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|[a-z]+|[^\s]/gi) || [];
  let i = 0, evaluations = 0;
  const take = token => tokens[i] === token && Boolean(++i);
  const requireToken = token => { if (!take(token)) throw Error('缺少 ' + token + '，请检查括号和参数。'); };
  const number = token => /^(?:\d|\.\d)/.test(token || '');
  const node = f => x => {
    if (++evaluations > 150000) throw Error('算式的计算量过大。');
    const result = f(x);
    if (!Number.isFinite(result)) throw Error('结果超出范围，或算式无定义。');
    return result;
  };
  function sum() {
    let value = product();
    while (tokens[i] === '+' || tokens[i] === '-') {
      const op = tokens[i++], left = value, right = product();
      value = node(x => op === '+' ? left(x) + right(x) : left(x) - right(x));
    }
    return value;
  }
  function product() {
    let value = unary();
    while (true) {
      const op = tokens[i];
      const implicit = op === '(' || /^[a-z]+$/i.test(op || '');
      if (op !== '*' && op !== '/' && !implicit) break;
      if (!implicit) i++;
      const left = value, right = unary();
      value = node(x => op === '/' ? left(x) / right(x) : left(x) * right(x));
    }
    return value;
  }
  function unary() {
    if (take('-')) { const value = unary(); return node(x => -value(x)); }
    if (take('+')) return unary();
    let value = atom();
    while (tokens[i] === '%' || tokens[i] === '!') {
      const op = tokens[i++], operand = value;
      value = node(x => {
        const n = operand(x);
        if (op === '%') return n / 100;
        if (!Number.isInteger(n) || n < 0 || n > 170) throw Error('阶乘只支持 0 到 170 的整数。');
        let f = 1;
        for (let j = 2; j <= n; j++) f *= j;
        return f;
      });
    }
    if (!take('^')) return value;
    const power = unary();
    return node(x => value(x) ** power(x));
  }
  function atom() {
    if (take('(')) { const value = sum(); requireToken(')'); return value; }
    const token = tokens[i++]?.toLowerCase();
    if (token === 'pi') return () => Math.PI;
    if (token === 'e') return () => Math.E;
    if (token === 'x') return node(x => x);
    if (number(token)) return node(() => Number(token));
    if (!Object.hasOwn(functions, token) && !['integral','diff','sum','pow','min','max'].includes(token)) throw Error('请检查算式，变量 x 仅用于积分、求导或求和。');
    requireToken('(');
    const first = sum(), args = [first];
    while (take(',')) args.push(sum());
    requireToken(')');
    if (Object.hasOwn(functions, token)) {
      if (args.length !== 1) throw Error(token + ' 需要一个参数。');
      return node(x => {
        const input = first(x);
        const scale = degrees ? Math.PI / 180 : 1;
        if (['sin','cos','tan'].includes(token)) return functions[token](input * scale);
        if (['asin','acos','atan'].includes(token)) return functions[token](input) / scale;
        return functions[token](input);
      });
    }
    if (['min','max'].includes(token)) return node(x => Math[token](...args.map(arg => arg(x))));
    if (args.length !== (['integral','sum'].includes(token) ? 3 : 2)) throw Error(token + ' 的参数数量不正确。');
    return node(x => {
      const a = args[1](x);
      if (token === 'pow') return first(x) ** a;
      if (token === 'diff') {
        const h = Math.cbrt(Number.EPSILON) * Math.max(1, Math.abs(a));
        return (first(a + h) - first(a - h)) / (2 * h);
      }
      const b = args[2](x);
      if (token === 'sum') {
        if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || b < a || b - a > 10000) throw Error('求和需要有效整数范围，最多 10001 项。');
        let total = 0;
        for (let j = 0; j <= b - a; j++) total += first(a + j);
        return total;
      }
      // 复合 Simpson 法，返回定积分的数值近似。
      const steps = 1024, h = (b - a) / steps;
      let total = first(a) + first(b);
      for (let j = 1; j < steps; j++) total += (j % 2 ? 4 : 2) * first(a + j * h);
      return total * h / 3;
    });
  }
  const run = sum();
  if (i !== tokens.length) throw Error('请检查多余的字符或缺失的运算符。');
  return Number(run().toPrecision(12));
}

const encoder = new TextEncoder();
const wordMime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const maxFile = 10 * 1024 * 1024;
const escape = text => text.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function crc32(bytes) {
  let crc = -1;
  for (const byte of bytes) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ -1) >>> 0;
}

function zip(entries) {
  const local = [], central = [];
  let offset = 0, size = 0;
  for (const [path, content] of Object.entries(entries)) {
    const name = encoder.encode(path), bytes = encoder.encode(content), crc = crc32(bytes);
    const header = new Uint8Array(30), record = new Uint8Array(46);
    const h = new DataView(header.buffer), r = new DataView(record.buffer);
    h.setUint32(0, 0x04034b50, true);
    h.setUint16(4, 20, true);
    h.setUint16(12, 33, true);
    h.setUint32(14, crc, true);
    h.setUint32(18, bytes.length, true);
    h.setUint32(22, bytes.length, true);
    h.setUint16(26, name.length, true);
    r.setUint32(0, 0x02014b50, true);
    r.setUint16(4, 20, true);
    record.set(header.subarray(4, 30), 6);
    r.setUint32(42, offset, true);
    local.push(header, name, bytes);
    central.push(record, name);
    offset += header.length + name.length + bytes.length;
    size += record.length + name.length;
  }
  const end = new Uint8Array(22), v = new DataView(end.buffer);
  v.setUint32(0, 0x06054b50, true);
  v.setUint16(8, central.length / 2, true);
  v.setUint16(10, central.length / 2, true);
  v.setUint32(12, size, true);
  v.setUint32(16, offset, true);
  return new Blob([...local, ...central, end], { type: wordMime });
}

const wordNs = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
export function makeWord(text) {
  const paragraphs = text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').split(/\r?\n/).map(line =>
    '<w:p><w:r><w:t xml:space="preserve">' + escape(line) + '</w:t></w:r></w:p>').join('');
  return zip({
    '[Content_Types].xml': '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    '_rels/.rels': '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    'word/document.xml': '<w:document xmlns:w="' + wordNs + '"><w:body>' + paragraphs + '</w:body></w:document>',
  });
}

export async function wordXml(buffer) {
  const v = new DataView(buffer), bytes = new Uint8Array(buffer), decoder = new TextDecoder();
  let end = buffer.byteLength - 22;
  const min = Math.max(0, end - 65535);
  while (end >= min && (v.getUint32(end, true) !== 0x06054b50 || end + 22 + v.getUint16(end + 20, true) !== bytes.length)) end--;
  if (end < min) throw Error('无法读取这个 Word 文件。');
  let p = v.getUint32(end + 16, true);
  const entries = v.getUint16(end + 10, true);
  for (let j = 0; j < entries && p + 46 <= end; j++) {
    if (v.getUint32(p, true) !== 0x02014b50) break;
    const nameSize = v.getUint16(p + 28, true);
    if (decoder.decode(bytes.subarray(p + 46, p + 46 + nameSize)) === 'word/document.xml') {
      const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true);
      const expected = v.getUint32(p + 24, true), offset = v.getUint32(p + 42, true);
      if (expected > maxFile || offset + 30 > bytes.length || (v.getUint16(p + 8, true) & 1)) break;
      const start = offset + 30 + v.getUint16(offset + 26, true) + v.getUint16(offset + 28, true);
      if (start + size > bytes.length) break;
      const packed = bytes.subarray(start, start + size);
      if (method === 0 && size === expected) return decoder.decode(packed);
      if (method === 8) {
        const { inflateSync } = await import('./vendor/inflate.mjs');
        const out = inflateSync(packed,{out:new Uint8Array(expected)});
        if (out.length === expected && (crc32(out) >>> 0) === v.getUint32(p+16,true)) return decoder.decode(out);
        throw Error('Word 正文损坏或压缩数据不完整。');
      }
      break;
    }
    p += 46 + nameSize + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  throw Error('未找到可读取的 Word 正文，或文件已加密。');
}

async function readDocument(file) {
  if (file.size > maxFile) throw Error('请选择 10 MB 以内的文件。');
  const ext = file.name.split('.').at(-1).toLowerCase();
  if (ext === 'docx') {
    const xml = new DOMParser().parseFromString(await wordXml(await file.arrayBuffer()), 'application/xml');
    const body = xml.getElementsByTagNameNS('*', 'body')[0];
    if (!body) throw Error('Word 正文格式有误。');
    return Array.from(body.getElementsByTagNameNS(body.namespaceURI, 'p'), p =>
      Array.from(p.getElementsByTagNameNS(body.namespaceURI, '*'), n =>
        n.localName === 't' ? n.textContent : n.localName === 'tab' ? '\t' : ['br', 'cr'].includes(n.localName) ? '\n' : '').join('')).join('\n');
  }
  const raw = await file.text();
  if (ext === 'html' || ext === 'htm') {
    const template = document.createElement('template');
    template.innerHTML = raw;
    template.content.querySelectorAll('head,title,script,style,noscript,template,iframe').forEach(n => n.remove());
    template.content.querySelectorAll('p,div,br,li,tr,h1,h2,h3,h4,h5,h6,pre').forEach(n => n.after('\n'));
    return template.content.textContent.trim();
  }
  if (['txt', 'md', 'markdown'].includes(ext)) return raw;
  throw Error('请选择 DOCX、TXT、Markdown 或 HTML 文件。');
}

function htmlDocument(text, title) {
  return '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>' + escape(title) +
    '</title><style>body{max-width:72ch;margin:2rem auto;padding:0 1rem;font:16px/1.7 system-ui,sans-serif;white-space:pre-wrap;overflow-wrap:anywhere}@page{margin:18mm}@media print{body{margin:0;padding:0}}</style><body>' + escape(text) + '</body></html>';
}

function save(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

const calculatorHTML = `
  <form class="study-form calc-workspace" id="studyCalc">
    <div class="calc-screen">
      <div class="field">
        <label for="calc-expression">算式</label>
        <textarea id="calc-expression" name="expression" rows="1" maxlength="600" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="例如 2x+3=7 或 sin(π/6)"></textarea>
        <button class="calc-formula" type="button" data-calc-formula hidden><span></span><small>编辑</small></button>
      </div>
      <div class="calc-result-row"><output class="study-result" aria-live="polite">待计算</output><button class="btn btn--primary calc-screen-solve" type="submit">计算</button></div>
    </div>
    <div class="calc-mode-bar">
      <div class="segmented" role="group" aria-label="计算器输入方式">
        <button class="is-active" type="button" data-calc-mode="keyboard" aria-pressed="true" aria-controls="calcKeyboard">键盘</button>
        <button type="button" data-calc-mode="ink" aria-pressed="false" aria-controls="calcInk">手写</button>
      </div>
      <label class="field"><span>角度</span><select name="angle"><option value="rad">弧度</option><option value="deg">角度</option></select></label>
    </div>
    <section id="calcInk" class="calc-ink" hidden>
      <canvas width="960" height="640" aria-label="手写算式画板"></canvas>
      <div class="calc-ink-actions">
        <button class="btn btn--soft" type="button" data-ink-eraser aria-label="橡皮擦" aria-pressed="false">橡皮擦</button>
        <button class="btn btn--ghost" type="button" data-ink-undo disabled>撤销</button>
        <button class="btn btn--ghost" type="button" data-ink-clear disabled>清空</button>
        <button class="btn btn--soft" type="button" data-ink-read>识别</button>
        <button class="btn btn--primary" type="button" data-ink-calculate>计算</button>
      </div>
      <p class="study-status calc-ink-status" role="status">写完后点「识别」，核对算式或方程再计算。</p>
      <div class="ink-candidates" data-ink-candidates></div>
      <details class="calc-examples"><summary>手写帮助</summary><p>手写可识别分数、上标和根式。写上等号可解一元一次、二次方程；联立一次方程每行写一个。橡皮擦划到哪一笔就擦掉哪一笔，再点一次可继续书写。首次使用需下载约 50 MB 的模型与运行组件，笔迹在本机识别。模型 <a href="https://github.com/aburousan/ink2latex" target="_blank" rel="noopener">ink2latex</a>（Kazi Abu Rousan，基于 Google MathWriting，权重 <a href="./js/vendor/ink2latex/WEIGHTS_LICENSE.md" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a>）。</p></details>
    </section>
    <section id="calcKeyboard" class="calc-keyboard">
      <div class="study-keys">${['清空','(',')','⌫','7','8','9','÷','4','5','6','×','1','2','3','−','.','0','+','='].map(key => {
        if (key === '=') return '<button class="btn btn--primary" type="submit" aria-label="计算">=</button>';
        if (key === '⌫') return `<button class="btn btn--soft calc-backspace" type="button" data-key="⌫" aria-label="退格">${icon('backspace',24)}</button>`;
        return `<button class="btn btn--soft" type="button" data-key="${key}">${key}</button>`;
      }).join('')}</div>
      <details class="calc-examples"><summary>科学函数与更多符号</summary>
        <div class="study-keys calc-functions">${['x','y','z','等号','换行','sin(','cos(','tan(','ln(','log(','√(','^','!','π','e','%',','].map(key =>
          '<button class="btn btn--soft" type="button" data-key="' + ({'等号':'=','换行':'newline'}[key] || key) + '">' + key.replace('(', '') + '</button>').join('')}</div>
        <p>数值定积分 <code>integral(x^2,0,1)</code>，指定点数值导数 <code>diff(x^3,2)</code>，整数求和 <code>sum(x^2,1,10)</code>。解方程可输入 <code>x^2-5x+6=0</code>，联立方程每行写一个等式。</p>
      </details>
    </section>
  </form>`;

function enableHandwriting(form, presentDraft) {
  const panel = form.querySelector('#calcInk');
  const canvas = panel.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const status = panel.querySelector('[role=status]');
  const read = panel.querySelector('[data-ink-read]');
  const solve = panel.querySelector('[data-ink-calculate]');
  const eraser = panel.querySelector('[data-ink-eraser]');
  const undo = panel.querySelector('[data-ink-undo]');
  const clear = panel.querySelector('[data-ink-clear]');
  const candidates = panel.querySelector('[data-ink-candidates]');
  const input = form.elements.expression;
  let strokes = [];
  const history = [];
  let active = null, revision = 0, draftRevision = 0, recognizedRevision = -1, manualDraft = false, warming = false;
  let busy = false;
  const canSubmit = () => {
    if (panel.hidden) return true;
    if (busy || active || (strokes.length && recognizedRevision !== revision && !manualDraft)) {
      status.textContent = '笔迹有改动，请先识别并核对。';
      return false;
    }
    return true;
  };
  solve.addEventListener('click', () => form.requestSubmit());
  eraser.addEventListener('click', () => {
    if (active) return;
    const enabled = eraser.getAttribute('aria-pressed') !== 'true';
    eraser.setAttribute('aria-pressed', String(enabled));
    eraser.textContent = enabled ? '退出擦除' : '橡皮擦';
    panel.classList.toggle('is-erasing',enabled);
    status.textContent = enabled ? '用橡皮擦碰到笔画即可整笔擦除。' : '已切回书写。';
  });
  function remember(previous) {
    history.push(previous);
    if (history.length > 40) history.shift();
  }
  function paint() {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = ctx.fillStyle = '#111';
    ctx.lineWidth = 6;
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const stroke of strokes) {
      ctx.beginPath();
      ctx.moveTo(...stroke[0]);
      for (const point of stroke.slice(1)) ctx.lineTo(...point);
      if (stroke.length > 1) ctx.stroke();
      else { ctx.arc(...stroke[0], 3, 0, 2 * Math.PI); ctx.fill(); }
    }
    read.disabled = busy || !strokes.length || Boolean(active);
    undo.disabled = !history.length || Boolean(active);
    clear.disabled = !strokes.length || Boolean(active);
  }
  function point(event, bounds) {
    const x = Math.max(0, Math.min(bounds.width, event.clientX - bounds.left));
    const y = Math.max(0, Math.min(bounds.height, event.clientY - bounds.top));
    return [x * canvas.width / bounds.width, y * canvas.height / bounds.height];
  }
  const keyboard = form.querySelector('#calcKeyboard');
  const modes = [...form.querySelectorAll('[data-calc-mode]')];
  for (const button of modes) button.addEventListener('click', () => {
    const ink = button.dataset.calcMode === 'ink';
    panel.hidden = !ink;
    keyboard.hidden = ink;
    for (const tab of modes) {
      tab.classList.toggle('is-active', tab === button);
      tab.setAttribute('aria-pressed', String(tab === button));
    }
    if (ink && !warming && !navigator.connection?.saveData && navigator.onLine) {
      warming = true;
      useInkModel().catch(() => { warming = false; });
    }
  });
  // Safari also needs non-passive touch handling to block page drag in the pad.
  for (const type of ['touchstart', 'touchmove']) {
    canvas.addEventListener(type, event => { if (event.cancelable) event.preventDefault(); }, { passive: false });
  }
  function invalidateInk() {
    revision++;
    if (recognizedRevision >= 0 && !manualDraft) input.value = '';
    input.dispatchEvent(new Event('input', {bubbles:true}));
    recognizedRevision = -1;
    manualDraft = false;
    candidates.replaceChildren();
    status.textContent = '笔迹有改动，请识别后再计算。';
  }
  function eraseAt(next) {
    const kept = eraseStrokes(strokes, active.last, next, active.bounds.width / canvas.width, active.bounds.height / canvas.height);
    active.last = next;
    if (kept.length === strokes.length) return;
    if (!active.changed) {
      remember(strokes);
      active.changed = true;
      invalidateInk();
    }
    strokes = kept;
  }
  canvas.addEventListener('pointerdown', event => {
    if (active || event.button !== 0) return;
    const bounds = canvas.getBoundingClientRect();
    const first = point(event, bounds);
    canvas.setPointerCapture(event.pointerId);
    active = { id: event.pointerId, bounds, last: first, erasing: eraser.getAttribute('aria-pressed') === 'true' };
    if (active.erasing) eraseAt(first);
    else {
      remember(strokes);
      invalidateInk();
      active.points = [first];
      strokes = [...strokes, active.points];
    }
    paint();
  });
  canvas.addEventListener('pointermove', event => {
    if (active?.id !== event.pointerId) return;
    const samples = event.getCoalescedEvents?.();
    for (const sample of samples?.length ? samples : [event]) {
      const next = point(sample, active.bounds);
      if (active.erasing) eraseAt(next);
      else active.points.push(next);
    }
    paint();
  });
  for (const type of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(type, event => {
    if (active?.id !== event.pointerId) return;
    if (type === 'pointerup' && active.erasing) eraseAt(point(event, active.bounds));
    active = null;
    paint();
  });
  undo.addEventListener('click', () => {
    if (active || !history.length) return;
    strokes = history.pop();
    invalidateInk();
    paint();
  });
  clear.addEventListener('click', () => {
    if (active || !strokes.length) return;
    remember(strokes);
    strokes = [];
    invalidateInk();
    paint();
  });
  input.addEventListener('input', () => {
    draftRevision++;
    manualDraft = true;
    solve.textContent = hasEquation(input.value) ? '求解' : '计算';
  });
  read.addEventListener('click', async () => {
    if (busy || !strokes.length || active) return;
    const submitted = revision, draftAtSubmit = draftRevision;
    const bounds = canvas.getBoundingClientRect();
    const snapshot = strokes.map(stroke => stroke.map(([x,y]) => [x*bounds.width/canvas.width, y*bounds.height/canvas.height]));
    const quick = recognizeStructuredInk(strokes);
    function applyDraft(draft) {
      if (draft.length > input.maxLength) {
        status.textContent = '识别稿超过 600 字符，请分段识别。';
        return false;
      }
      if (submitted !== revision) return false;
      input.value = draft;
      input.dispatchEvent(new Event('input', {bubbles:true}));
      recognizedRevision = submitted;
      manualDraft = false;

      presentDraft();
      for (const button of candidates.querySelectorAll('button')) {
        button.setAttribute('aria-pressed', String(button.dataset.draft === draft));
      }
      return true;
    }
    candidates.replaceChildren();

    busy = true;
    paint();
    read.textContent = '识别中…';
    status.textContent = '正在用本机公式模型识别，初次使用需联网下载模型…';
    try {
      const [latex,...alternatives] = await useInkModel(snapshot);
      if (!form.isConnected || submitted !== revision || draftAtSubmit !== draftRevision) return;
      if (!applyDraft(latex)) return;
      status.textContent = '已填入识别稿。请核对等号、分数线和指数。';
      const comparable = value => normalizeMath(value).replace(/\s+/g,'').replaceAll('Z','z');
      const used = new Set();
      const options = [latex,...alternatives,quick].filter(option => {
        if (!option) return false;
        const normalized = comparable(option);
        if (used.has(normalized)) return false;
        used.add(normalized);
        return true;
      });
      if (options.length > 1) {
        for (const option of options) {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'btn btn--soft';
          button.dataset.draft = option;
          button.setAttribute('aria-pressed', String(option === latex));
          button.addEventListener('click', () => applyDraft(option));
          candidates.append(button);
          showCalculatorMath(button,option);
        }
        if (options.some(option => option.replace(/[2z]/gi,'#') === latex.replace(/[2z]/gi,'#') && option !== latex)) {
          status.textContent = '请核对 2 和 z，可直接点选下方算式。';
        }
      }
    } catch (error) {
      if (submitted !== revision || draftAtSubmit !== draftRevision || !form.isConnected) return;
      if (quick && !applyDraft(quick)) return;
      status.textContent = (quick ? '已填入笔画备选，请核对。' : '') + (error.message || '本机公式识别失败。');
    } finally {
      busy = false;
      if (submitted !== revision && form.isConnected) status.textContent = '笔画已改变，点击「识别」读取当前算式。';
      read.textContent = '识别';
      paint();
    }
  });
  paint();
  return canSubmit;
}

export const converterHTML = `
  <form class="study-form" id="studyConvert">
    <div class="segmented" role="group" aria-label="文件工具">
      <button type="button" class="is-active" data-converter-mode="document" aria-pressed="true">文档转换</button>
      <button type="button" data-converter-mode="archive" aria-pressed="false">解压文件</button>
    </div>
    <label data-document-control class="field study-file"><span>添加文件 · TXT、MD、HTML、DOCX · 最大 10 MB</span>
      <input name="source" type="file" accept=".txt,.md,.markdown,.html,.htm,.docx,text/plain,text/markdown,text/html,application/vnd.openxmlformats-officedocument.wordprocessingml.document">
    </label>
    <label data-document-control class="field"><span>正文预览（可编辑或直接粘贴）</span><textarea name="text" rows="7" placeholder="选择文件后在这里检查正文"></textarea></label>
    <label data-document-control class="field"><span>输出格式</span><select name="format"><option value="docx">Word 文档（DOCX）</option><option value="pdf">PDF（通过系统打印保存）</option><option value="txt">纯文本（TXT）</option><option value="md">Markdown（MD）</option><option value="html">网页（HTML）</option></select></label>
    <p data-document-control class="study-help">文件在本机处理。转换保留正文与换行，图片、表格布局及 Word 样式不保留。Markdown 源码按原文导出。</p>
    <p data-document-control class="study-status" role="status"></p>
    <button data-document-control class="btn btn--soft" type="button" data-restore-draft hidden>继续用上一份正文</button>
    <button data-document-control class="btn btn--primary" type="submit" disabled>转换并保存</button>
    <section class="archive-pane" data-archive-pane hidden>
      <label class="field study-file"><span>添加压缩包</span>
        <input name="archive" type="file" accept=".zip,.rar,.7z,.tar,.gz,.gzip,.tgz,.bz2,.tbz,.tbz2,.xz,.txz">
      </label>
      <p class="study-help">支持 ZIP、RAR、7z、TAR、GZIP 和常见的压缩 TAR。文件在本机处理。压缩包最大 40 MB，单个解压文件最大 64 MB。</p>
      <p class="study-status" role="status"></p>
      <ul aria-label="压缩包文件"></ul>
    </section>
  </form>`;

export function openStudyTool(openSheet, kind) {
  const isCalc = kind === 'calculator';
  openSheet({
    title: isCalc ? '计算器' : '文档转换',
    kicker: '学习工具',
    body: isCalc ? calculatorHTML : converterHTML,
  });
  if (isCalc) {
    const form = document.querySelector('#studyCalc'), input = form.elements.expression, output = form.querySelector('output');
    const formula = form.querySelector('[data-calc-formula]');
    const formulaText = formula.querySelector('span');
    function presentDraft() {
      formula.hidden = !input.value.trim();
      input.hidden = !formula.hidden;
      if (!formula.hidden) showCalculatorMath(formulaText,input.value);
    }
    formula.addEventListener('click', () => {
      formula.hidden = true;
      input.hidden = false;
      const readable = editableMath(input.value);
      if (readable.length <= input.maxLength) input.value = readable;
      input.focus();
    });
    input.addEventListener('blur', presentDraft);
    form.addEventListener('pointerdown', event => {
      if (event.target.closest('[data-key]') && document.activeElement === input) event.preventDefault();
    });
    form.addEventListener('click', event => {
      const item = event.target.closest('[data-key]')?.dataset.key;
      if (!item) return;
      const key = item === 'newline' ? '\n' : item;
      const start = input.selectionStart ?? input.value.length, end = input.selectionEnd ?? start;
      if (key === '清空') { input.value = ''; input.setSelectionRange(0,0); }
      else if (key === '⌫') input.setRangeText('', start === end ? Math.max(0, start - 1) : start, end, 'end');
      else if (input.value.length - (end - start) + key.length <= input.maxLength) input.setRangeText(key, start, end, 'end');
      input.dispatchEvent(new Event('input', {bubbles:true}));
      if (document.activeElement !== input) presentDraft();
    });
    input.addEventListener('input', () => { if (input.hidden) presentDraft(); });
    const canSubmit = enableHandwriting(form,presentDraft);
    input.addEventListener('keydown', event => {
      if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); form.requestSubmit(); }
    });
    let calculation = 0;
    const invalidate = () => { calculation++; output.textContent = '待计算'; };
    input.addEventListener('input', invalidate);
    form.elements.angle.addEventListener('change', invalidate);
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (!canSubmit()) return;
      const job = ++calculation;
      const source = input.value;
      if (!source.trim()) { output.textContent = '请输入算式'; return; }
      const degrees = form.elements.angle.value === 'deg';
      const previous = source;
      presentDraft();
      const equation = hasEquation(source);
      try {
        if (!equation) { showCalculatorMath(output,String(calculate(source, degrees)),{result:true}); return; }
      } catch { /* Try the symbolic worker. */ }
      output.textContent = equation ? '正在解方程…' : '正在计算…';
      try {
        const result = await localMath({operation:equation ? 'calculator-equation' : 'numeric',source,degrees});
        if (job === calculation && input.value === previous && form.isConnected) showCalculatorMath(output,result,{result:true});
      } catch (error) {
        if (job !== calculation || input.value !== previous || !form.isConnected) return;
        const message = error?.message || '';
        output.textContent = /division by zero|除数.*0/i.test(message) ? '除数不能为 0' :
          /\p{Script=Han}/u.test(message) ? message : equation ? '无法解方程，请检查等号两边的算式。' : '无法计算。请检查括号、运算符或函数参数。';
      }
    });
    return;
  }
  bindDocumentConverter(document.querySelector('#studyConvert'));
}

export function bindDocumentConverter(form) {
  const { source, text, format } = form.elements;
  const status = form.querySelector('[role=status]'), button = form.querySelector('button[type=submit]');
  const archiveMode = bindArchiveExtraction(form, save);
  const restore = form.querySelector('[data-restore-draft]');
  const defaultName = '聚仁文档';
  let filename = defaultName, selection = 0, pending = null;
  const updateButton = () => { button.disabled = text.readOnly || !text.value.trim(); };
  text.addEventListener('input', updateButton);
  restore.addEventListener('click', () => {
    if (!pending || text.readOnly) return;
    ({filename} = pending);
    text.value = pending.text;
    pending = null;
    restore.hidden = true;
    status.textContent = '已恢复上一份正文，本次选中的文件未导入。';
    updateButton();
  });
  source.addEventListener('change', async () => {
    const job = ++selection;
    const file = source.files[0];
    if (!file) return;
    if (text.value.trim()) pending = {text:text.value, filename};
    restore.hidden = true;
    button.disabled = true;
    text.readOnly = true;
    status.textContent = '正在读取「' + file.name + '」…';
    try {
      const content = await readDocument(file);
      if (job !== selection) return;
      filename = file.name.replace(/\.[^.]+$/, '');
      if (content.trim()) pending = null;
      restore.hidden = !pending;
      text.value = content;
      status.textContent = content.trim() ? '已读取「' + file.name + '」，可以检查或修改正文。' : '文件没有可提取的正文，可以手动粘贴内容。';
    } catch (error) {
      if (job !== selection) return;
      if (source.value) source.value = ''; // allow choosing the same file again after a failed read
      text.value = '';
      filename = defaultName;
      status.textContent = '未读取「' + file.name + '」。' + (error.message || '请重新选择文件。');
      restore.hidden = !pending;
    } finally {
      if (job === selection) { text.readOnly = false; updateButton(); }
    }
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (archiveMode() || button.disabled) return;
    const content = text.value, type = format.value;
    if (!content.trim()) { status.textContent = '请先选择包含正文的文件，或粘贴文字。'; return; }
    if (type === 'pdf') {
      const win = window.open('', '_blank');
      if (!win) { status.textContent = '请允许打开打印页面，再试一次。'; return; }
      win.opener = null;
      win.document.open();
      win.document.write(htmlDocument(content, filename));
      win.document.close();
      win.focus();
      win.print();
      status.textContent = '在打印菜单中选择“保存为 PDF”。';
      return;
    }
    const blob = type === 'docx' ? makeWord(content) : new Blob(
      [type === 'html' ? htmlDocument(content, filename) : content],
      { type: ({ html: 'text/html', txt: 'text/plain', md: 'text/markdown' })[type] + ';charset=utf-8' });
    save(blob, filename + '.' + type);
    status.textContent = '已生成文件，请查看下载。';
  });
}
