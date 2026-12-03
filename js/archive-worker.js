import createModule from './vendor/libarchive/libarchive.mjs?v=66';
import { createArchiveReader, unpackGzip } from './archive-reader.js?v=66';

let read;
self.onmessage = async ({data:{file, id}}) => {
  try {
    const header = new Uint8Array(await file.slice(0, 2).arrayBuffer());
    const singleGzip = header[0] === 0x1f && header[1] === 0x8b && /(?<!\.tar)\.(?:gz|gzip)$/i.test(file.name);
    if (singleGzip && id === -1) {
      const data = await (await unpackGzip(file)).arrayBuffer();
      self.postMessage({data}, [data]);
      return;
    }
    read ||= createArchiveReader(() => createModule({ locateFile: name => new URL('./vendor/libarchive/' + name + '?v=66', import.meta.url).href }));
    let result;
    try { result = await read(file, id); }
    catch (error) {
      if (!singleGzip || id !== undefined) throw error;
      const output = await unpackGzip(file);
      result = {entries:[{id:-1,path:file.name.replace(/\.(?:gz|gzip)$/i, '') || '解压文件',size:output.size,blocked:''}]};
    }
    self.postMessage(result, result.data ? [result.data] : []);
  } catch (error) {
    const message = error?.message || '';
    self.postMessage({error:/\p{Script=Han}/u.test(message) ? message : '无法解压。请检查文件格式、密码或压缩包是否损坏。'});
  }
};
