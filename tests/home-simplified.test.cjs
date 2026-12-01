const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const html = fs.readFileSync('index.html','utf8');
const home = html.slice(html.indexOf('id="page-home">'), html.indexOf('id="page-checkin">'));
const launch = home.match(/<section class="home-launch"[\s\S]*?<\/section>/)[0];

test('the wordmark precedes shortcuts and Daily Check-In within one panel', () => {
  assert.ok(home.indexOf('class="home-launch"') < home.indexOf('id="home-counter"'));
  assert.equal((home.match(/id="hero-logo-image"/g) || []).length, 1);
  assert.match(launch, /<h1 id="home-brand-title" class="sr-only">Front Porch Recovery<\/h1>/);
  assert.match(launch, /id="hero-logo-image"[^>]*alt="" aria-hidden="true"/);
  assert.match(html, /\.home-launch-art\{display:block;[^}]*height:auto/);
  assert.doesNotMatch(html, /\.home-launch-art\{[^}]*position:absolute/);
  assert.ok(launch.indexOf('id="hero-logo-image"') < launch.indexOf('class="home-quick-tabs"'));
  assert.ok(launch.indexOf('class="home-quick-tabs"') < launch.indexOf('class="home-checkin-link"'));
  assert.doesNotMatch(html, /\.home-launch::after/);
  assert.match(html, /heroImg\.src = CONFIG\.brand\.heroImageUrl/);
  const links = [...launch.matchAll(/href="#([a-z]+)" data-nav="\1"/g)].map(x => x[1]);
  assert.deepEqual(links,['today','myrecovery','workbook','community','meetings','checkin']);
  assert.doesNotMatch(home,/home-recovery-title|hero-progress|<!-- Final CTA -->/);
});

test('redundant entry points are trimmed without dropping tools', () => {
  const list = html.match(/homeNav:\s*\[([\s\S]*?)\],/)[1];
  assert.deepEqual([...list.matchAll(/page:'([^']+)'/g)].map(x => x[1]),['toolbox','porch']);
  for (const route of ['daily','music','about']) assert.ok(home.includes('data-nav="'+route+'"'),route);
  const footer = html.slice(html.indexOf('<footer'), html.indexOf('</footer>'));
  for (const route of ['books','shop','supporter']) assert.ok(footer.includes('data-nav="'+route+'"'),route);
  assert.doesNotMatch(home,/home-support-title|Featured book|Shop teaser/);
  assert.match(home,/id="home-milestone-date"/);
  assert.match(home,/id="home-ms-days"/);
  assert.match(home,/Your Recovery Counter information stays on your device/);
  assert.match(html,/id="jr-workbook-title"[^>]*>Workbook reflections<\/h2><p>These are the answers you saved/);
  assert.match(html,/id="supporter-workbook-title"[^>]*>Choose a reflection<\/h2>/);
  const todayOut = html.slice(html.indexOf('id="td-signedout"'),html.indexOf('id="td-signedin"'));
  assert.doesNotMatch(todayOut,/data-nav="(?:checkin|daily)"/);
  assert.match(todayOut,/data-nav="roughday"/);
});

test('guest pathways stay visible and Check-In depth stays optional', () => {
  assert.match(home, /class="home-rough-link"[^>]*href="#roughday"[^>]*>I need support now/);
  const form = html.slice(html.indexOf('<form class="form-card" id="checkin-form">'),html.indexOf('id="ci-result-title"'));
  for (const group of ['mood','craving']) assert.ok(form.indexOf('data-group="'+group+'"') < form.indexOf('id="ci-reflect-more"'));
  assert.match(form, /<details class="ci-disclosure" id="ci-reflect-more">/);
  assert.match(form, /type="submit"[^>]*>See my next step/);
  assert.ok(html.indexOf('id="ci-step-link"') < html.indexOf('id="ci-response-more"'));
  assert.ok(html.indexOf('id="td-porch"') < html.indexOf('id="td-signedout"'));
});
