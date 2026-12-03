import * as ort from './vendor/ink2latex/ort.wasm.min.mjs';
import { readInkOptions } from './ink-recognition.js?v=67';

const modelRoot = 'https://aburousan.github.io/ink2latex/models/';
const modelMirror = 'https://raw.githubusercontent.com/aburousan/ink2latex/9c7e01ecc67e8d3d8c52542e63f1ba4a99b4fdaa/demo/models/';
const runtimeRoot = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/';
const checksums = {
  'encoder.onnx':'6d1c9ecea0b16c166c4a5bcd6aa651d84e155de63269f2b723813f2cfe9befde',
  'decoder.onnx':'559be7d00c9256699eb9a9f9cafb7b0b497b02e9301998bdcc240b27b16af2f5',
  'ort-wasm-simd-threaded.wasm':'71aef04959c5c1b6de461b6538e2058e306610034a85aad2742d0c7fd4533fe4',
};
const vendor = new URL('./vendor/ink2latex/', import.meta.url);
let sessions;
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = vendor.href;

async function asset(url, mirror) {
  let cache;
  try { cache = await caches.open('juren-ink-r3-ort122'); } catch { /* Storage is optional. */ }
  const cached = await cache?.match(url);
  if (cached) return cached.arrayBuffer();
  const request = location => fetch(location, { credentials:'omit', signal:AbortSignal.timeout(52000) });
  const expected = checksums[url.split('/').at(-1)];
  for (const location of [url,mirror].filter(Boolean)) {
    const response = await request(location).catch(() => null);
    if (!response?.ok) continue;
    const bytes = await response.arrayBuffer().catch(() => null);
    if (!bytes) continue;
    const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))]
      .map(value=>value.toString(16).padStart(2,'0')).join('');
    if (hash !== expected) continue;
    if (cache) await cache.put(url,new Response(bytes)).catch(() => {});
    return bytes;
  }
  throw Error('模型下载或校验失败，请检查网络后重试。');
}

function prepare() {
  if (!sessions) {
    sessions = (async () => {
      const file = name => asset(modelRoot + name, modelMirror + name);
      const [encoderBytes, decoderBytes, wasm, vocabResponse] = await Promise.all([
        file('encoder.onnx'), file('decoder.onnx'),
        asset(runtimeRoot + 'ort-wasm-simd-threaded.wasm'),
        fetch(new URL('vocab.json', vendor)),
      ]);
      if (!vocabResponse.ok) throw Error('模型词表下载失败。');
      ort.env.wasm.wasmBinary = wasm;
      const options = { executionProviders:['wasm'] };
      const encoder = await ort.InferenceSession.create(encoderBytes, options);
      try {
        const decoder = await ort.InferenceSession.create(decoderBytes, options);
        return [encoder, decoder, (await vocabResponse.json()).tokens];
      } catch (error) { await encoder.release(); throw error; }
    })().catch(error => { sessions = null; throw error; });
  }
  return sessions;
}

self.onmessage = async ({data}) => {
  try {
    const model = await prepare();
    const drafts = data.strokes ? await readInkOptions(ort, ...model, data.strokes) : null;
    self.postMessage({ id:data.id, drafts });
  } catch (error) {
    self.postMessage({ id:data.id, error:error.message });
  }
};
