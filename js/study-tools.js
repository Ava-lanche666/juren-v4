export function calculate(expression) {
  const source = expression.replaceAll('×', '*').replaceAll('÷', '/').replaceAll('−', '-').replaceAll('√', 'sqrt').replaceAll('π', 'pi');
  if (source.length > 200) throw Error('算式最多 200 个字符。');
  const tokens = source.match(/(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|[a-z]+|[^\s]/gi) || [];
  let i = 0;
  const take = token => tokens[i] === token && Boolean(++i);
  function sum() {
    let value = product();
    while (tokens[i] === '+' || tokens[i] === '-') {
      const op = tokens[i++];
      const right = product();
      value = op === '+' ? value + right : value - right;
    }
    return value;
  }
  function product() {
    let value = unary();
    while (tokens[i] === '*' || tokens[i] === '/') {
      const op = tokens[i++];
      const right = unary();
      value = op === '*' ? value * right : value / right;
    }
    return value;
  }
  function unary() {
    if (take('-')) return -unary();
    if (take('+')) return unary();
    let value = atom();
    while (take('%')) value /= 100;
    return take('^') ? value ** unary() : value;
  }
  function group() {
    const value = sum();
    if (!take(')')) throw Error('缺少右括号。');
    return value;
  }
  function atom() {
    if (take('(')) return group();
    const token = tokens[i++];
    if (token === 'pi') return Math.PI;
    if (token === 'e') return Math.E;
    if (token === 'sqrt' && take('(')) return Math.sqrt(group());
    if (/^(?:\d|\.\d)/.test(token || '')) return Number(token);
    throw Error('请检查数字、运算符和括号。');
  }
  const answer = sum();
  if (i !== tokens.length) throw Error('请检查语法，乘法需要写乘号。');
  if (!Number.isFinite(answer)) throw Error('结果超出范围，或算式无定义。');
  return Number(answer.toPrecision(14));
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
      if (method === 8 && typeof DecompressionStream === 'function') {
        const reader = new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
        const out = new Uint8Array(expected);
        let written = 0;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (written + value.length > expected) {
            await reader.cancel();
            throw Error('Word 正文超过可处理的大小。');
          }
          out.set(value, written);
          written += value.length;
        }
        if (written === expected) return decoder.decode(out);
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
  <form class="study-form" id="studyCalc">
    <label class="field"><span>算式</span><input name="expression" maxlength="200" autocomplete="off" placeholder="例如 (12 + 8) ÷ 4"></label>
    <output class="study-result" aria-live="polite">0</output>
    <div class="study-keys">${['清空','(',')','⌫','√(','^','%','÷','7','8','9','×','4','5','6','−','1','2','3','+','π','0','.','='].map(key =>
      key === '=' ? '<button class="btn btn--primary" type="submit">=</button>' :
        '<button class="btn btn--soft" type="button" data-key="' + key + '">' + key + '</button>').join('')}</div>
    <p class="study-help">支持括号、幂、平方根和百分比（25% = 0.25）。键盘输入后按 Enter 计算。</p>
  </form>`;

const converterHTML = `
  <form class="study-form" id="studyConvert">
    <label class="field"><span>选择文件（可选，最大 10 MB）</span><input name="source" type="file" accept=".txt,.md,.markdown,.html,.htm,.docx"></label>
    <label class="field"><span>正文预览（可编辑或直接粘贴）</span><textarea name="text" rows="7" placeholder="选择文件后在这里检查正文"></textarea></label>
    <label class="field"><span>输出格式</span><select name="format"><option value="docx">Word 文档（DOCX）</option><option value="pdf">PDF（通过系统打印保存）</option><option value="txt">纯文本（TXT）</option><option value="md">Markdown（MD）</option><option value="html">网页（HTML）</option></select></label>
    <p class="study-help">文件在本机处理。转换保留正文与换行，图片、表格布局及 Word 样式不保留。Markdown 源码按原文导出。</p>
    <p class="study-status" role="status"></p>
    <button class="btn btn--primary" type="submit">转换并保存</button>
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
    form.addEventListener('click', event => {
      const key = event.target.closest('[data-key]')?.dataset.key;
      if (!key) return;
      const start = input.selectionStart, end = input.selectionEnd;
      if (key === '清空') { input.value = ''; output.textContent = '0'; }
      else if (key === '⌫') input.setRangeText('', start === end ? Math.max(0, start - 1) : start, end, 'end');
      else if (input.value.length - (end - start) + key.length <= input.maxLength) input.setRangeText(key, start, end, 'end');
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      try { output.textContent = String(calculate(input.value)); }
      catch (error) { output.textContent = error.message; }
    });
    return;
  }
  const form = document.querySelector('#studyConvert'), { source, text, format } = form.elements;
  const status = form.querySelector('[role=status]'), button = form.querySelector('button[type=submit]');
  let filename = '聚仁文档', selection = 0;
  source.addEventListener('change', async () => {
    const job = ++selection;
    const file = source.files[0];
    if (!file) { button.disabled = false; text.readOnly = false; status.textContent = ''; return; }
    button.disabled = true;
    text.readOnly = true;
    status.textContent = '正在读取文件…';
    try {
      const content = await readDocument(file);
      if (job !== selection) return;
      filename = file.name.replace(/\.[^.]+$/, '');
      text.value = content;
      status.textContent = content.trim() ? '已提取正文，可以检查或修改。' : '文件没有可提取的正文，可以手动粘贴内容。';
    } catch (error) {
      if (job === selection) status.textContent = error.message;
    } finally {
      if (job === selection) { button.disabled = false; text.readOnly = false; }
    }
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (button.disabled) return;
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
