export const archiveLimit = 40 * 1024 * 1024;
const outputLimit = 64 * 1024 * 1024;

export function safeArchivePath(path) {
  const normalized = path.replaceAll('\\', '/').replace(/^(?:\.\/)+/, '');
  if (!normalized || /^[A-Za-z]:|^\//.test(normalized) || /[\x00-\x1f\x7f]/.test(normalized)) return '';
  return normalized.split('/').some(part => part === '..') ? '' : normalized;
}

export async function unpackGzip(file) {
  if (typeof DecompressionStream !== 'function') throw Error('当前浏览器无法解压单文件 GZIP。');
  const reader = file.stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > outputLimit) throw Error('解压后的文件超过 64 MB。');
      chunks.push(value);
    }
  } catch (error) {
    await reader.cancel().catch(() => {});
    throw error;
  } finally { reader.releaseLock(); }
  return new Blob(chunks);
}

export function createArchiveReader(createModule) {
  const loading = createModule();
  return async function readArchive(file, requested) {
    if (!file.size || file.size > archiveLimit) throw Error('请选择 40 MB 以内的非空压缩文件。');
    const bytes = new Uint8Array(await file.arrayBuffer());
    const mod = await loading;
    const input = mod._malloc(bytes.length);
    if (!input) throw Error('设备可用内存不足。');
    let archive = 0;
    try {
      mod.HEAPU8.set(bytes, input);
      archive = mod.cwrap('archive_open', 'number', ['number','number','string','string'])(input, bytes.length, null, 'en_US.UTF-8');
      if (!archive) throw Error('无法打开压缩包。格式可能不受支持，或压缩包已损坏或加密。');
      const readPath = mod.cwrap('archive_entry_pathname', 'string', ['number']);
      const entries = [];
      for (let id = 0; id < 3000; id++) {
        const entry = mod._get_next_entry(archive);
        if (!entry) {
          if (requested !== undefined) throw Error('没有找到该文件。');
          if (!entries.length) throw Error('没有找到可解压的文件。压缩包可能为空、损坏或已加密。');
          return {entries};
        }
        if (entry < 0) throw Error('无法读取压缩包。文件可能损坏或已加密。');
        const path = safeArchivePath(readPath(entry) || '');
        if (!path || mod._archive_entry_filetype(entry) !== 32768) {
          mod._archive_read_data_skip(archive);
          continue;
        }
        const size = mod._archive_entry_size(entry);
        const encrypted = mod._archive_entry_is_encrypted(entry) > 0;
        const blocked = encrypted ? '文件已加密' : size < 0 || size > outputLimit ? '文件大小超出限制' : '';
        if (id === requested) {
          if (blocked) throw Error(blocked + '。');
          if (!size) return {data:new ArrayBuffer(0)};
          const ptr = mod._get_filedata(archive, size);
          if (ptr <= 0) throw Error('无法解压该文件。文件可能损坏或已加密。');
          try { return {data:mod.HEAPU8.slice(ptr, ptr + size).buffer}; }
          finally { mod._free(ptr); }
        }
        if (requested === undefined) entries.push({id,path,size,blocked});
        if (mod._archive_read_data_skip(archive) < -20) throw Error('无法读取完整压缩包。文件可能损坏或已加密。');
      }
      throw Error('压缩包项目过多，最多处理 3000 项。');
    } finally {
      if (archive > 0) mod._archive_close(archive);
      mod._free(input);
    }
  };
}
