/* Front Porch Recovery: public, device-local country finder. */
(function(){
  'use strict';
  // ISO 3166-1 alpha-2 choices, not a list of meetings or coverage claims.
  const codes = 'AW AF AO AI AX AL AD AE AR AM AS AQ TF AG AU AT AZ BI BE BJ BQ BF BD BG BH BS BA BL BY BZ BM BO BR BB BN BT BV BW CF CA CC CH CL CN CI CM CD CG CK CO KM CV CR CU CW CX KY CY CZ DE DJ DM DK DO DZ EC EG ER EH ES EE ET FI FJ FK FR FO FM GA GB GE GG GH GI GN GP GM GW GQ GR GD GL GT GF GU GY HK HM HN HR HT HU ID IM IN IO IE IR IQ IS IL IT JM JE JO JP KZ KE KG KH KI KN KR KW LA LB LR LY LC LI LK LS LT LU LV MO MF MA MC MD MG MV MX MH MK ML MT MM ME MN MP MZ MR MS MQ MU MW MY YT NA NC NE NF NG NI NU NL NO NP NR NZ OM PK PA PN PE PH PW PG PL PR KP PT PY PS PF QA RE RO RU RW SA SD SN SG GS SH SJ SB SL SV SM SO PM RS SS ST SR SK SI SE SZ SX SC SY TC TD TG TH TJ TK TM TL TO TT TN TR TV TW TZ UG UA UM UY US UZ VA VC VE VG VI VN VU WF WS YE ZA ZM ZW'.split(' ');
  const aliases = new Map(Object.entries({
    US:'usa u.s. u.s.a. america united states of america', GB:'uk u.k. great britain england scotland wales northern ireland',
    KR:'south korea republic of korea', KP:'north korea', BR:'brasil', MX:'méxico',
    CZ:'czech republic', TR:'turkey türkiye', CI:'ivory coast', VN:'viet nam', AE:'uae',
    NZ:'aotearoa', IE:'eire', DE:'deutschland', ES:'españa', JP:'nippon', TW:'taiwan'
  }));
  const countryMeetings = new Map(Object.entries({
    US: [['AA meetings and local offices in the United States','https://www.aa.org/find-aa/world?cc=US'],['SMART Recovery meetings in the United States','https://meetings.smartrecovery.org/meetings/']],
    GB: [['AA Great Britain meeting finder','https://www.alcoholics-anonymous.org.uk/find-a-meeting/']],
    AU: [['AA meetings in Australia','https://meetings.aa.org.au/'],['SMART Recovery meetings in Australia','https://au.meetings.smartrecovery.org/meetings/']],
    BR: [['AA meetings in Brazil (Português)','https://www.aa.org.br/grupos/']],
    IN: [['AA meetings in India','https://www.aagsoindia.org/find-aa-near-you']],
    IE: [['SMART Recovery in Ireland','https://smartrecovery.ie/']],
    SE: [['SMART Recovery meetings in Sweden (Svenska)','https://www.smartrecoverysverige.se/svenska-smart-recovery-moten/']],
    JP: [['AA Japan meeting information (English)','https://aajapan.org/english/'],['NA Japan meeting information (English)','https://najapan.org/english-information/']],
    CN: [['AA meetings in Beijing, China','https://www.aabeijing.com/meetings/?tsml-day=any']],
    BD: [['AA meetings in Dhaka, Bangladesh','https://aabangladesh.org/meeting.html'],['NA meetings in Dhaka, Bangladesh','https://nadhaka.org/na-meetings/']]
  }));
  // Paths checked against Find A Helpline's published substance-use directory.
  const helplineCountries = new Set('AU BD BR CA CN CU DE DO GB IE IN JP KE MX NO NZ US ZA'.split(' '));
  const helpURL = 'https://findahelpline.com/topics/substance-use';
  const states = 'Alabama|Alaska|Arizona|Arkansas|California|Colorado|Connecticut|Delaware|District of Columbia|Florida|Georgia|Hawaii|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|Michigan|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|New York|North Carolina|North Dakota|Ohio|Oklahoma|Oregon|Pennsylvania|Rhode Island|South Carolina|South Dakota|Tennessee|Texas|Utah|Vermont|Virginia|Washington|West Virginia|Wisconsin|Wyoming'.split('|');
  const online = [
    ['AA online meetings','https://aa-intergroup.org/meetings/'],
    ['NA online meetings','https://na.org/meetingsearch/virtual-meeting-search/'],
    ['SMART Recovery online meetings','https://www.smartrecoveryinternational.org/onlinemeetings']
  ];
  const worldwide = [
    ['AA international meeting directory','https://www.aa.org/find-aa'],
    ['NA in-person meeting directory','https://na.org/meetingsearch/find-na/'],
    ['SMART Recovery worldwide meeting directory','https://www.smartrecoveryinternational.org/meetings']
  ];

  const box = document.getElementById('ms-find');
  const title = document.getElementById('ms-find-title');
  const legacy = document.getElementById('ms-links');
  if (!box || !title || !legacy || document.getElementById('ms-country')) return;
  const make = (tag, attrs = {}, text) => {
    const node = document.createElement(tag);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const para = text => make('p', {class:'mr-muted'}, text);
  const block = (id, heading) => {
    const section = make('section', {class:'ms-finder-group', 'aria-labelledby':id});
    section.append(make('h3', {id}, heading));
    return section;
  };
  function list(links){
    const ul = make('ul', {class:'ms-links'});
    links.forEach(([label, url]) => {
      const li = make('li', {class:'ms-link'});
      const link = make('a', {href:url,target:'_blank',rel:'noopener noreferrer','aria-label':label+' (opens in a new tab)'},label);
      link.append(make('span',{'aria-hidden':'true'},' ↗'));
      li.append(link); ul.append(li);
    });
    return ul;
  }
  function field(name, label, input){
    const wrap = make('div', {class:'field'});
    wrap.append(make('label',{for:name},label),input);
    return wrap;
  }
  const layout = make('div', {id:'ms-meeting-finder'});
  const style = make('style');
  style.textContent = `
    #ms-meeting-finder .ms-finder-group{margin:18px 0;min-width:0;}
    #ms-meeting-finder h3{font-size:1.07rem;margin:0 0 6px;}
    #ms-meeting-finder h4{font-size:1rem;margin:16px 0 0;}
    #ms-meeting-finder .ms-link{overflow-wrap:anywhere;padding:4px 12px;}
    #ms-meeting-finder .ms-link a{display:flex;align-items:center;min-height:44px;gap:4px;}
    #ms-meeting-finder input,#ms-meeting-finder select{width:100%;min-width:0;min-height:44px;box-sizing:border-box;}
    #ms-meeting-finder .ms-country-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 12px;margin:12px 0 0;}
    #ms-meeting-finder #ms-country-apply{min-height:44px;margin:4px 0 12px;white-space:normal;overflow-wrap:anywhere;}
    #ms-meeting-finder .ms-country-fields .field,#ms-meeting-finder #ms-state-wrap{margin:0 0 12px;}
    #ms-meeting-finder :is(a,input,select):focus-visible{outline:3px solid var(--charcoal);outline-offset:3px;}
    @media(max-width:540px){#ms-meeting-finder .ms-country-fields{grid-template-columns:minmax(0,1fr);}}
  `;
  const onlineBox = block('ms-online-title','Join an online meeting');
  onlineBox.append(list(online));
  const local = block('ms-country-title','Find local meetings');
  local.append(para('Search or choose a country or territory to see its links. No sign-in required. Front Porch Recovery doesn’t request your location or save what you choose here.'));
  const countrySearch = make('input', {id:'ms-country-search',type:'search',maxlength:'80',autocomplete:'off',placeholder:'e.g. Australia or USA','aria-controls':'ms-country'});
  const country = make('select', {id:'ms-country',autocomplete:'off','aria-describedby':'ms-country-status'});
  const fields = make('div', {class:'ms-country-fields'});
  fields.append(field('ms-country-search','Search countries and territories',countrySearch),field('ms-country','Country or territory',country));
  const countryStatus = make('p', {class:'mr-muted',id:'ms-country-status',role:'status'});
  const apply = make('button', {class:'btn btn-outline',type:'button',id:'ms-country-apply'});
  apply.hidden = true;
  const state = make('select', {id:'ms-state',autocomplete:'off'});
  state.append(make('option',{value:''},'All U.S. states'));
  states.forEach(name => state.append(make('option',{value:name},name)));
  const stateWrap = field('ms-state','U.S. state (optional)',state);
  stateWrap.id = 'ms-state-wrap'; stateWrap.hidden = true;
  const status = make('p', {class:'mr-muted',role:'status'});
  const results = make('div',{id:'ms-country-results'});
  local.append(fields,countryStatus,apply,stateWrap,status,results);
  const global = block('ms-world-title','Search worldwide directories');
  global.append(para('Choose your area on the organization’s own site. Check its schedule before attending.'),list(worldwide));
  const lines = block('ms-helpline-title','Support lines (not meetings)');
  const lineLink = make('div',{id:'ms-helpline-link'});
  lines.append(lineLink);
  layout.append(style,onlineBox,local,global,lines);
  const labels = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['en'],{type:'region',fallback:'code'}) : null;
  const countries = codes.map(code => [code, labels?.of(code) || code]).sort((a,b) => a[1].localeCompare(b[1],'en'));
  const nameMap = new Map(countries);
  const normalize = v => v.toLocaleLowerCase('en').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\./g,'');
  let singleMatch = null;
  function renderPrompt(){
    apply.hidden = !singleMatch || !!country.value;
    if (!apply.hidden) apply.textContent = 'Show links for ' + nameMap.get(singleMatch);
    const n = country.options.length - 1;
    if (!countrySearch.value.trim() || country.value) countryStatus.textContent = '';
    else if (singleMatch) countryStatus.textContent = 'One match: ' + nameMap.get(singleMatch) + '. Tap the button or press Enter to show its links.';
    else countryStatus.textContent = n ? n + ' matches. Choose one from the dropdown.' : 'No matching country name. Try another spelling or clear the search. Online meetings are still available above.';
  }
  function renderOptions(){
    const q = normalize(countrySearch.value.trim());
    const items = countries.filter(([code,name]) => normalize([code,name,aliases.get(code) || ''].join(' ')).includes(q));
    const current = country.value;
    country.replaceChildren(make('option',{value:''},'Choose a country or territory'));
    items.forEach(([code,name]) => country.append(make('option',{value:code},name)));
    country.value = items.some(([code]) => code === current) ? current : '';
    country.disabled = !items.length;
    singleMatch = q && items.length === 1 ? items[0][0] : null;
    renderPrompt();
  }
  function renderLocation(){
    const code = country.value, isUS = code === 'US';
    stateWrap.hidden = !isUS;
    if (!isUS) state.value = '';
    const localLinks = [...(countryMeetings.get(code) || [])];
    if (isUS && state.value === 'Utah') localLinks.push(['USARA peer support and meetings in Utah','https://www.myusara.com/']);
    results.replaceChildren();
    status.textContent = code ? (localLinks.length
      ? 'Directory links for ' + nameMap.get(code) + '. Check the organization’s listings for meetings.'
      : 'We haven’t added a direct meeting link for ' + nameMap.get(code) + ' yet. You can still look for local meetings in the worldwide directories below or join online above.')
      : 'Choose a country to see country-specific links where available. You can use the worldwide directories below without choosing.';
    if (localLinks.length) results.append(list(localLinks));
    if (isUS) results.append(make('h4',{},'U.S. treatment referrals (not meetings)'),list([
      ['FindTreatment.gov: U.S. treatment directory','https://findtreatment.gov/']
    ]));
    const specific = helplineCountries.has(code);
    const url = specific ? 'https://findahelpline.com/countries/'+code.toLowerCase()+'/topics/substance-use' : helpURL;
    lineLink.replaceChildren(list([[specific ? 'Substance-use support lines in '+nameMap.get(code) : 'Find a substance-use support line by country',url]]));
  }
  countrySearch.addEventListener('input',() => {renderOptions();renderLocation();});
  function applyCountry(){
    if (!singleMatch || country.value) return;
    country.value = singleMatch;
    state.value = '';
    renderLocation();
    country.focus();
    renderPrompt();
  }
  countrySearch.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.isComposing && singleMatch && !country.value) {
      e.preventDefault();
      applyCountry();
    }
  });
  apply.addEventListener('click',applyCountry);
  country.addEventListener('change',() => {state.value = '';renderLocation();renderPrompt();});
  state.addEventListener('change',renderLocation);
  renderOptions();
  renderLocation();

  // Keep the original directory if the enhancement cannot initialize.
  title.textContent = 'Find a Meeting';
  const intro = title.nextElementSibling;
  if (intro) intro.textContent = 'Find online and in-person recovery meetings. Links open each organization’s own site in a new tab.';
  const emergency = box.querySelector('.ms-crisis')?.parentElement;
  if (emergency) emergency.insertBefore(document.createTextNode('U.S. crisis and emergency numbers: '),emergency.firstChild);
  legacy.before(layout);
  legacy.hidden = true;
  // Keep the public finder ahead of the optional account/planner.
  const planner = document.getElementById('ms-signedout');
  if (planner && planner.parentElement === box.parentElement) planner.before(box);
})();
