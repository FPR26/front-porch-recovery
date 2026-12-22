import {parseHTML} from 'npm:linkedom@0.18.12';import fs from 'node:fs';import assert from 'node:assert/strict';
const html=fs.readFileSync('index.html','utf8');const start=html.indexOf('function renderMusic(){'),end=html.indexOf('/* ---------- Phase 5:',start),code=html.slice(start,end);
Deno.test('Music makes no player request until explicit Load video and loads only the selected video',()=>{const {document}=parseHTML(html);new Function('document','CONFIG','youtubeVideoId',code+';renderMusic();')(document,{music:[{title:'First song',url:'one'},{title:'Second song',url:'two'}]},url=>url==='one'?'abcdefghijk':'lmnopqrstuv');const grid=document.getElementById('music-grid');assert.equal(grid.querySelectorAll('iframe').length,0);assert.equal(grid.querySelectorAll('[data-load-youtube]').length,2);grid.querySelector('[data-load-youtube]').click();assert.equal(grid.querySelectorAll('iframe').length,1);assert.equal(grid.querySelector('iframe').src,'https://www.youtube-nocookie.com/embed/abcdefghijk');assert.equal(grid.querySelector('iframe').title,'First song');assert.equal(grid.querySelectorAll('[data-load-youtube]').length,1);assert.ok(grid.querySelector('a[href="one"]'));});
Deno.test('legal pages and new provider links resolve without removing crisis or owner contact disclosures',()=>{const {document}=parseHTML(html);for(const id of ['privacy','terms','affiliate'])assert.ok(document.getElementById('page-'+id));for(const el of document.querySelectorAll('.legal-link[data-nav]'))assert.ok(document.getElementById('page-'+el.dataset.nav));assert.match(document.getElementById('page-privacy').textContent,/account-deletion request/);assert.match(document.getElementById('page-terms').textContent,/FPR also operates an on-site Community/);assert.match(document.querySelector('footer .disclaimer').textContent,/not affiliated/);});

Deno.test('Music categories are ordered, omit empty groups, and preserve alternate take links',()=>{
  const {document}=parseHTML(html);
  const music=[
    {title:'Quiet reflection',url:'https://youtu.be/abcdefghijk',alternateUrl:'https://youtu.be/lmnopqrstuv',category:'reflection'},
    {title:'Keep going',url:'https://youtu.be/abcdefghijz',category:'hope'},
    {title:'Visual album',url:'https://youtu.be/lmnopqrstux',category:'album'}
  ];
  new Function('document','CONFIG','youtubeVideoId',code+';renderMusic();')(document,{music},url=>url.split('/').pop());
  const grid=document.getElementById('music-grid');
  const nav=document.getElementById('music-category-nav');
  assert.deepEqual(Array.from(grid.querySelectorAll('h2'),el=>el.textContent),['Hope & encouragement','Grief & reflection','Full visual albums']);
  assert.deepEqual(Array.from(nav.querySelectorAll('button'),el=>el.textContent),['Hope & encouragement','Grief & reflection','Full visual albums']);
  assert.equal(grid.querySelectorAll('iframe').length,0);
  assert.equal(grid.querySelectorAll('[data-load-youtube]').length,3);
  const alternate=grid.querySelector('.music-alternate');
  assert.equal(alternate.getAttribute('href'),'https://youtu.be/lmnopqrstuv');
  assert.equal(alternate.textContent,'Alternate Take on YouTube');
  assert.equal(alternate.getAttribute('rel'),'noopener noreferrer');
});
