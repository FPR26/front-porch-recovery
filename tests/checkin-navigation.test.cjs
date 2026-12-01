const fs = require('node:fs');
const assert = require('node:assert/strict');
const test = require('node:test');
const html = fs.readFileSync('index.html', 'utf8');

function page(id) {
  const start = html.indexOf('id="page-' + id + '">');
  assert.ok(start >= 0, id);
  const next = html.slice(start + 1).search(/<section class="page(?: active)?" id="page-/);
  return html.slice(start, next >= 0 ? start + 1 + next : html.indexOf('</main>', start));
}

test('one Check-In notice before the fields and shortcuts only after the result', () => {
  const checkIn = page('checkin');
  assert.equal((checkIn.match(/data-storage="device"/g) || []).length, 1);
  assert.ok(checkIn.indexOf('data-storage="device"') < checkIn.indexOf('data-group="mood"'));
  assert.match(checkIn, /Front Porch Recovery doesn’t receive them\. Anything you type here isn’t saved\./);
  assert.doesNotMatch(checkIn, /Your Privacy Matters|ci-(?:need|commit)-other-note/);
  assert.match(checkIn, /id="checkin-reflection-echo"><\/div>\s*<p id="streak-note"><\/p>\s*<\/details>\s*<\/section>\s*<nav[^>]*fpr-result-nav/);
  assert.match(checkIn, /<a[^>]*href="#today" data-nav="today" data-scroll-target="today-start-title">Back to Today/);
  assert.match(html, /\.fpr-result-nav\{display:none\}#checkin-result\.show \+ \.fpr-result-nav\{display:flex\}/);
  assert.match(checkIn, /class="crisis-box"/);
  assert.match(page('today'), /id="today-start-title" tabindex="-1"/);
});

test('private and public storage distinctions stay visible without duplicate boxes', () => {
  for (const id of ['daily', 'journal', 'workbook']) {
    assert.equal((page(id).match(/data-storage="account"/g) || []).length, 1, id);
  }
  assert.equal((page('toolbox').match(/data-storage="device"/g) || []).length, 1);
  assert.match(page('toolbox'), /not sent to Front Porch Recovery/);
  assert.equal((page('community').match(/data-storage="public"/g) || []).length, 1);
  assert.match(page('community'), /Posting shares this text with other people/);
  for (const id of ['today','myrecovery','toolbox','workbook','journal','recoveryplan','weekly','meetings','history','progress','milestones','daily','community']) {
    assert.equal((page(id).match(/data-back-to-top>/g) || []).length, 1, id);
  }
});

test('Back to top focuses the heading without routing, Back to Today uses the existing router', () => {
  const start = html.indexOf("document.body.addEventListener('click', (e) => {\n  if (e.target.closest('[data-back-to-top]'))");
  assert.ok(start >= 0);
  const end = html.indexOf('/* ---------- Mobile menu:', start);
  let onClick, focus, scroll, route, prevented;
  const heading = {hasAttribute: () => false, focus: o => focus = o};
  const document = {body:{addEventListener: (_,fn) => onClick = fn}, querySelector: s => {
    assert.equal(s, '.page.active h1');
    return heading;
  }};
  const window = {scrollTo: o => scroll = o};
  const goTo = (id, opts) => route = {id, opts};
  new Function('document','window','goTo','reduceMotion',html.slice(start,end))(document,window,goTo,()=>true);
  onClick({target:{closest: s => s === '[data-back-to-top]' ? {} : null}});
  assert.equal(heading.tabIndex,-1);
  assert.deepEqual(focus,{preventScroll:true});
  assert.deepEqual(scroll,{top:0,behavior:'auto'});
  assert.equal(route,undefined);
  onClick({preventDefault: () => prevented = true,target:{closest: s => s === '[data-nav]' ? {dataset:{nav:'today',scrollTarget:'today-start-title'}} : null}});
  assert.equal(prevented,true);
  assert.deepEqual(route,{id:'today',opts:{scrollTarget:'today-start-title'}});
});
