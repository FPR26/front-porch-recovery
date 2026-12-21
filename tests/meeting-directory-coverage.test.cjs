const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const source = fs.readFileSync('meeting-finder.js','utf8');
const seam = "  const box = document.getElementById('ms-find');";
assert.ok(source.includes(seam));
const sandbox = {};
vm.runInNewContext(source.replace(seam,"  globalThis.audit = {codes, countryMeetings, auditedMeetings, directSupport, countryResources}; return;\n"+seam),sandbox);
const {codes,countryMeetings,auditedMeetings,directSupport,countryResources} = sandbox.audit;

assert.equal(codes.length,249);
assert.equal(new Set(codes).size,249);
assert.doesNotMatch(source,/findahelpline\.com/i);
for(const map of [countryMeetings,auditedMeetings,directSupport]){
  assert.ok(map.size>0);
  for(const [code,links] of map){
    assert.ok(codes.includes(code),code);
    assert.ok(links.length);
    for(const [label,link] of links){
      assert.ok(label.trim(),code);
      assert.equal(new URL(link).protocol,'https:');
    }
  }
}
const counts={total:0,meetings:0,support:0,both:0,direct:0,fallbackOnly:0};
const report=['iso3166_1\tmeeting_or_fellowship_links\tdirect_support_links\tonline_links\tworldwide_links\toutcome'];
for(const code of [...codes].sort()){
  const {meetings,support,online,worldwide}=countryResources(code,'');
  assert.equal(new Set(meetings.map(x=>x[1])).size,meetings.length,code);
  assert.equal(new Set(support.map(x=>x[1])).size,support.length,code);
  assert.equal(new Set(online.map(x=>x[1])).size,3,code);
  assert.equal(new Set(worldwide.map(x=>x[1])).size,3,code);
  counts.total++;
  counts.meetings+=Number(meetings.length>0);
  counts.support+=Number(support.length>0);
  counts.both+=Number(meetings.length>0&&support.length>0);
  counts.direct+=Number(meetings.length>0||support.length>0);
  counts.fallbackOnly+=Number(!meetings.length&&!support.length);
  report.push([code,meetings.length,support.length,online.length,worldwide.length,
    meetings.length&&support.length?'both':meetings.length?'meetings':support.length?'direct_support':'worldwide_and_online_fallback'].join('\t'));
}
assert.equal(counts.direct+counts.fallbackOnly,249);
assert.equal(counts.meetings+counts.support-counts.both,counts.direct);
const links=(code,type)=>new Set(countryResources(code,'')[type].map(x=>x[1]));
for(const [code,meeting,support] of [
  ['AL','https://tirana12steppers.com/','https://www.qsut.gov.al/pai-semundjeve-te-brendshme/sherbimi-i-adiktologjise-dhe-toksikologjise-klinike/'],
  ['AW','https://aa-aruba.org/','https://www.gobierno.aw/en/bureau-of-addiction-care-and-counselling-bov'],
  ['JP','https://aajapan.org/english/','https://japanmac.or.jp/addiction/soudan.html'],
  ['CN','https://www.aabeijing.com/meetings/?tsml-day=any','https://www.lifelinechina.org/about-us/'],
  ['BD','https://nadhaka.org/na-meetings/','https://muktidrughelpline.com/24-hours-helpline-service'],
  ['CA','https://canaacna.org/find-a-meeting/','https://www.canada.ca/en/health-canada/services/substance-use/get-help-with-substance-use.html'],
  ['MX','https://aamexico.org/directorio_buscar.php','https://www.gob.mx/lineadelavida']
]){
  assert.ok(links(code,'meetings').has(meeting),code);
  assert.ok(links(code,'support').has(support),code);
}
const ut = 'https://www.myusara.com/';
assert.ok(countryResources('US','Utah').meetings.some(x=>x[1]===ut));
for(const [code,state] of [['US','Idaho'],['AL','Utah']]) assert.ok(!countryResources(code,state).meetings.some(x=>x[1]===ut));
assert.equal(countryResources('AQ','').meetings.length+countryResources('AQ','').support.length,0);

const file='docs/meeting-directory-coverage.tsv';
const generated=report.join('\n')+'\n';
if(process.argv.includes('--write-audit')) fs.writeFileSync(file,generated);
assert.equal(fs.readFileSync(file,'utf8'),generated);
console.log('PASS: country coverage, HTTPS provider routes, Utah gating, and fallback for every choice',counts);
