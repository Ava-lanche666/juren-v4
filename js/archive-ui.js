import { archiveLimit } from './archive-reader.js?v=66';

export function bindArchiveExtraction(form, save) {
  const fileInput = form.elements.archive;
  const pane = form.querySelector('[data-archive-pane]');
  const status = pane.querySelector('[role=status]');
  const list = pane.querySelector('ul');
  const modes = [...form.querySelectorAll('[data-converter-mode]')];
  let worker, timer;

  function stop() {
    worker?.terminate();
    worker = null;
    clearTimeout(timer);
  }

  function request(file, id, onComplete) {
    stop();
    try { worker = new Worker(new URL('./archive-worker.js?v=66', import.meta.url), {type:'module'}); }
    catch { onComplete({error:'当前浏览器无法启动本地解压。'}); return; }
    const done = result => {
      stop();
      if (form.isConnected) onComplete(result);
    };
    worker.onmessage = event => done(event.data);
    worker.onerror = () => done({error:'无法加载本地解压组件，请刷新后重试。'});
    timer = setTimeout(() => done({error:'处理超时。请尝试较小的压缩包。'}), 20000);
    worker.postMessage({ file, id });
  }

  for (const button of modes) button.addEventListener('click', () => {
    const archive = button.dataset.converterMode === 'archive';
    pane.hidden = !archive;
    form.classList.toggle('is-archive-mode', archive);
    for (const mode of modes) {
      mode.classList.toggle('is-active', mode === button);
      mode.setAttribute('aria-pressed', String(mode === button));
    }
  });

  fileInput.addEventListener('change', () => {
    stop();
    const file = fileInput.files[0];
    list.replaceChildren();
    if (!file) { status.textContent = ''; return; }
    if (!file.size || file.size > archiveLimit) {
      status.textContent = '请选择 40 MB 以内的非空压缩文件。';
      fileInput.value = '';
      return;
    }
    status.textContent = '正在读取压缩包…';
    request(file, undefined, ({entries, error}) => {
      if (error) { status.textContent = error; fileInput.value = ''; return; }
      status.textContent = `找到 ${entries.length} 个文件。`;
      const rows = entries.map(entry => {
        const row = document.createElement('li');
        const label = document.createElement('span');
        label.textContent = entry.path;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'btn btn--soft';
        button.textContent = entry.blocked || '下载';
        button.disabled = !!entry.blocked;
        button.setAttribute('aria-label', `${entry.blocked || '下载'} ${entry.path}`);
        button.addEventListener('click', () => {
          if (worker) return;
          button.disabled = true;
          const name = entry.path.split('/').at(-1);
          status.textContent = `正在解压「${name}」…`;
          request(file, entry.id, result => {
            button.disabled = false;
            if (result.error) { status.textContent = result.error; return; }
            save(new Blob([result.data], {type:'application/octet-stream'}), name);
            status.textContent = `已解压「${name}」，请查看下载。`;
          });
        });
        row.append(label, button);
        return row;
      });
      list.replaceChildren(...rows);
    });
  });
  return () => !pane.hidden;
}
