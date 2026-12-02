let database;
function openLibrary() {
  if (!database) database = new Promise((resolve, reject) => {
    const request = indexedDB.open('juren-music-library', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('tracks', {keyPath:'id'});
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }).catch(error => { database = null; throw error; });
  return database;
}

async function transaction(mode, action) {
  const db = await openLibrary();
  return new Promise((resolve,reject) => {
    const tx = db.transaction('tracks',mode);
    const request = action(tx.objectStore('tracks'));
    tx.oncomplete = () => resolve(request.result);
    tx.onabort = tx.onerror = () => reject(tx.error);
  });
}

export const readPinnedTracks = () => transaction('readonly', store => store.getAll());
export const pinTrack = track => transaction('readwrite', store => store.put(track));
export const unpinTrack = id => transaction('readwrite', store => store.delete(id));
