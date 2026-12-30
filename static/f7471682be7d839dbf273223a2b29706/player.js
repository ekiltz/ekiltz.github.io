(async () => {
  const panel = document.querySelector('main');
  const message = document.querySelector('p');
  const progress = document.querySelector('progress');
  const video = document.querySelector('video');
  function fail(text) {
    panel.hidden = false;
    progress.hidden = true;
    video.hidden = true;
    message.textContent = text;
  }
  const token = location.hash.slice(1);
  if (!/^[a-zA-Z0-9_-]{43}$/.test(token)) return fail('Bitte öffne den vollständigen Link.');
  try {
    const key = await crypto.subtle.importKey('jwk', {kty:'oct', k:token, alg:'A256GCM'}, 'AES-GCM', false, ['decrypt']);
    const count = 11;
    const parts = [];
    let next = 0, loaded = 0;
    async function load() {
      while (next < count) {
        const i = next++;
        const response = await fetch('./' + i + '.bin', {credentials:'omit', redirect:'error'});
        if (!response.ok) throw Error();
        const bytes = new Uint8Array(await response.arrayBuffer());
        const params = {name:'AES-GCM',iv:bytes.subarray(0,12),additionalData:new Uint8Array([i,count])};
        const plain = await crypto.subtle.decrypt(params,key,bytes.subarray(12));
        parts[i] = new Blob([plain]);
        progress.value = Math.round(100 * ++loaded / count);
        message.textContent = 'Video wird geladen … ' + progress.value + ' %';
      }
    }
    await Promise.all([load(),load(),load()]);
    const movie = new Blob(parts,{type:'video/mp4'});
    video.addEventListener('error', () => fail('Das Video konnte nicht abgespielt werden.'));
    video.addEventListener('loadedmetadata', () => { video.currentTime = 0.1; }, {once:true});
    video.src = URL.createObjectURL(movie);
    panel.hidden = true;
    video.hidden = false;
  } catch {
    fail('Bitte prüfe deine Verbindung und öffne den vollständigen Link erneut.');
  }
})();
