let worker, seq = 0;
const pending = new Map();

function reset(error) {
  worker?.terminate();
  worker = null;
  for (const item of pending.values()) item.finish(error);
}

export function useInkModel(strokes) {
  return new Promise((resolve, reject) => {
    if (!worker) {
      worker = new Worker(new URL('./ink-worker.js?v=67', import.meta.url), {type:'module'});
      worker.onerror = () => reset(Error('本机公式模型加载失败。'));
      worker.onmessage = ({data}) => pending.get(data.id)?.finish(data.error && Error(data.error), data.drafts);
    }
    const id = ++seq;
    const timer = setTimeout(() => reset(Error('首次下载或识别超时，请重试。')), 120000);
    pending.set(id, {
      finish(error, result) {
        clearTimeout(timer);
        pending.delete(id);
        if (error) reject(error);
        else resolve(result);
      },
    });
    worker.postMessage({ id, strokes });
  });
}
