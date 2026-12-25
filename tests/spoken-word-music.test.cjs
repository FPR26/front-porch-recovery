const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('index.html', 'utf8');

test('spoken word is separate, shares the music renderer and keeps existing recovery songs', () => {
  const tracks = name => vm.runInNewContext('[' + html.match(new RegExp('^  '+name+': \\[([\\s\\S]*?)^  \\],','m'))[1] + ']');
  const grids = Object.fromEntries(['music-grid', 'spoken-word-grid'].map(id => [id, {innerHTML:'', querySelectorAll(){return [];}}]));
  assert.match(html, /<h2[^>]*>Spoken Word<\/h2>[\s\S]*?<div[^>]*id="spoken-word-grid"/);
  const CONFIG = { music: tracks('music'), spokenWord: tracks('spokenWord') };
  assert.equal(CONFIG.music.length, 12);
  assert.equal(CONFIG.spokenWord.length, 5);
  const ids = ['8FdLO9Xh--M','SYr2D5bCNbE','3BMeCnejI9A','YyPQZbGqQsY','XNjXOz_QKR8'];
  assert.deepEqual(Array.from(CONFIG.spokenWord, m => m.url), ids.map(id => 'https://youtu.be/'+id));
  const renderer = html.slice(html.indexOf('function youtubeVideoId('),html.indexOf('/* ---------- Phase 5: published database Porch Stories'));
  vm.runInNewContext(renderer+'\nrenderMusic();', {CONFIG, document:{getElementById:id=>grids[id]}});
  assert.equal((grids['music-grid'].innerHTML.match(/<div class="card">/g)||[]).length,12);
  assert.equal((grids['spoken-word-grid'].innerHTML.match(/<div class="card">/g)||[]).length,5);
  for (const id of ids) {
    assert.ok(grids['spoken-word-grid'].innerHTML.includes('data-load-youtube="'+id+'"'));
    assert.ok(grids['spoken-word-grid'].innerHTML.includes('href="https://youtu.be/'+id+'"'));
  }
  assert.doesNotMatch(grids['spoken-word-grid'].innerHTML, /<iframe/);
});
