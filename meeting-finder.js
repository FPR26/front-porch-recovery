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
  // Verified operator/service links; update together with docs/meeting-directory-audit.md.
  // Curated meeting links are not a promise of nationwide coverage or a current schedule.
  const auditedMeetings = new Map(Object.entries({
    // BEGIN AUDITED MEETINGS
    AE: [["AA service website in United Arab Emirates","https://www.aauae.net/"]],
    AF: [["NA Afghanistan fellowship and meeting information","https://naafg.org/"]],
    AL: [["Tirana 12 Steppers (AA; English-speaking)","https://tirana12steppers.com/"],["NA Albania (local fellowship and online meeting)","https://na-albania.al/en/"]],
    AM: [["AA Yerevan group contact and meeting information","https://12steps.am/en/contacts/"]],
    AR: [["AA service website in Argentina","https://aa.org.ar/"],["NA Argentina fellowship and meeting information","https://sites.google.com/na.org.ar/rrpp-na/p%C3%A1gina-principal/encontrar-una-reunion"]],
    AT: [["AA service website in Austria","https://www.anonyme-alkoholiker.at/"],["NA Vienna fellowship","https://www.navienna.com/en/"]],
    AU: [["NA Australia fellowship and meeting information","https://www.na.org.au/multi/"]],
    AW: [["AA Aruba meeting directory","https://aa-aruba.org/"],["NA Aruba meeting listings (confirm schedule before attending)","https://na-aruba.org/"]],
    BA: [["AA in Bosnia and Herzegovina (Sarajevo)","https://www.aabih.org/"]],
    BB: [["NA Barbados fellowship and meeting information","https://nabarbados.org/"]],
    BE: [["AA service website in Belgium (Dutch)","https://www.aa-vlaanderen.be/"],["AA service website in Belgium (French)","https://alcooliquesanonymes.be/"],["NA Belgium fellowship and meeting information","https://na-belgium.org/en/meetings/"]],
    BG: [["AA service website in Bulgaria","https://aa-bg.info/"],["NA Bulgaria fellowship and meeting information","https://www.na-bulgaria.com/"]],
    BH: [["AA Bahrain meeting list (Middle East Region)","https://mercaa.com/bahrain-meeting-list/"]],
    BM: [["AA Bermuda meeting calendar","https://aa.bm/calendar/"],["NA Bermuda fellowship and meeting information","https://nabermuda.org/bermuda-meetings/"]],
    BO: [["AA service website in Bolivia","https://aabolivia.org.bo/"],["NA Bolivia fellowship and meeting information","https://www.narcoticosanonimosbolivia.org/"]],
    BQ: [["12-step meetings in Bonaire","https://www.12stepmeetingbonaire.com/"]],
    BR: [["NA Brazil fellowship and meeting information","https://www.na.org.br/grupos/"]],
    BS: [["AA service website in Bahamas","https://www.bahamasaa.org/"],["NA Bahamas fellowship and meeting information","https://bahamasna.org/"]],
    BT: [["NA Bhutan information (Asia Pacific Forum)","https://www.apfna.org/bhutan"]],
    CA: [["NA Canada fellowship and meeting information","https://canaacna.org/find-a-meeting/"]],
    CH: [["AA service website in Switzerland (German)","https://www.anonyme-alkoholiker.ch/"],["NA Switzerland fellowship and meeting information","https://narcotics-anonymous.ch/"]],
    CL: [["AA service website in Chile","https://www.alcoholicosanonimos.cl/"],["NA Servicio y Recuperación (Chile service area)","https://naservicioyrecuperacion.cl/"]],
    CO: [["AA Colombia meeting directory","https://aacolombia.org/directorio/"],["NA Colombia fellowship and meeting information","https://www.nacolombia.org/presenciales"]],
    CR: [["Grupo Renace (University of Costa Rica, AA)","https://aarenace.org/"],["NA Costa Rica fellowship and meeting information","https://narcoticosanonimoscr.org/nuestros-grupos/"]],
    CU: [["AA Cuba group finder","https://aa-cuba.com/buscas-un-grupo/"]],
    CY: [["AA Cyprus Intergroup","https://www.alcoholics-anonymous.org.uk/intergroups/cyprus-intergroup/"]],
    CZ: [["AA service website in Czechia","https://www.anonymnialkoholici.cz/"],["NA Czechia fellowship and meeting information","https://anonymni-narkomani.webnode.cz/"]],
    DE: [["AA service website in Germany","https://www.anonyme-alkoholiker.de/"],["NA meetings in the German-speaking region","https://narcotics-anonymous.de/en/all-meetings-2/"]],
    DK: [["AA service website in Denmark","https://dkaa.dk/"],["NA Denmark fellowship and meeting information","https://www.nadanmark.dk/"],["SMART Recovery Denmark","https://smartrec.dk/"]],
    DO: [["AA Dominican Republic group directory","https://aadominicana.org/?page_id=125"]],
    EC: [["AA Ecuador group directory","https://aaecuador.org/grupos-de-a-a/"],["NA Ecuador fellowship and meeting information","https://www.narcoticosanonimos.ec/"]],
    EE: [["AA service website in Estonia","https://aaestonia.com/"],["NA Estonia fellowship and meeting information","https://na-estonia.ee/"]],
    EG: [["AA Egypt meeting list","https://aaegypt.org/en/meetings"],["NA Egypt fellowship and meeting information","https://www.naegypt.org/en/meetings"]],
    ES: [["AA service website in Spain","https://www.alcoholicos-anonimos.org/v_portal/apartados/apartado.asp"],["NA Spain fellowship and meeting information","https://narcoticosanonimos.es/"]],
    FI: [["AA service website in Finland","https://www.aa.fi/en"],["NA Finland fellowship and meeting information","https://www.nasuomi.org/"]],
    FJ: [["AA service website in Fiji","https://aafiji.org/"]],
    FR: [["AA service website in France","https://alcooliques-anonymes.fr/"],["NA France fellowship and meeting information","https://www.narcotiquesanonymes.org/"]],
    GB: [["NA United Kingdom fellowship and meeting information","https://ukna.org/"]],
    GE: [["AA meetings in Tbilisi (English)","https://aa-en.ge/"]],
    GI: [["Gibraltar Tuesday group (AA Continental European Region)","https://alcoholics-anonymous.eu/meetings/gibraltar-tuesday"]],
    GR: [["AA service website in Greece","https://aa-greece.gr/"],["NA Greece fellowship and meeting information","https://www.na-greece.gr/"]],
    GT: [["AA meetings in Guatemala City (Grupo San Martín)","https://aasanmartin.org/directorio-de-grupos-aa-en-guatemala/"],["NA Guatemala fellowship and meeting information","https://naguate.org/"]],
    GU: [["NA Guam fellowship and meeting information","https://guamna.org/"]],
    HK: [["AA meetings in Hong Kong","https://www.aa-hk.org/meetings/"],["NA Hong Kong and Macau fellowship","https://www.nahongkong.org/"]],
    HN: [["AA service website in Honduras","https://aainformacionhonduras.net/osg-honduras/"]],
    HR: [["AA service website in Croatia","https://aahrvatska.org/"]],
    HU: [["AA service website in Hungary","https://anonimalkoholistak.hu/"],["NA Hungary fellowship and meeting information","https://nahungary.hu/en/gyuleslista/"]],
    ID: [["AA Indonesia meetings (English)","https://www.aaindonesia.org/en/meetings"],["NA Indonesia fellowship and meeting information","https://naindonesia.org/"]],
    IE: [["AA service website in Ireland","https://www.alcoholicsanonymous.ie/"],["NA meetings across the island of Ireland","https://na-northernireland.org/all-ireland-na-meetings/"]],
    IL: [["AA service website in Israel","https://www.aa-israel.co.il/"],["NA Israel meeting directory","https://naisrael.org.il/en/meetings/"]],
    IN: [["NA India fellowship and meeting information","https://naindia.in/"]],
    IS: [["AA service website in Iceland","https://www.aa.is/"],["NA Iceland fellowship and meeting information","https://nai.is/"]],
    IT: [["AA Italy meeting directory","https://alcolistianonimiitalia.it/cerca-gruppo/"],["NA Italy fellowship and meeting information","https://na-italia.org/"]],
    KE: [["AA service website in Kenya","https://aa-kenya.or.ke/"],["NA Kenya fellowship and meeting information","https://www.nakenya.com/"]],
    KG: [["AA Kyrgyzstan listings (AA Kazakhstan)","https://aakaz.kz/kyrgyzstan/"]],
    KH: [["AA service website in Cambodia","https://www.aacambodia.org/"],["NA Phnom Penh meeting information","https://www.nacambodia.com/phnom-penh-meeting"]],
    KR: [["AA meetings in South Korea (English)","https://aainkorea.org/meeting-list/"],["AA service website in South Korea (Korean)","https://www.aakorea.org/"],["NA South Korea fellowship and meeting information","https://nakorea.org/meetings?lang=en"]],
    KW: [["AA service website in Kuwait","https://www.aakuwait.org/"],["NA Kuwait fellowship and meeting information","https://nakuwait.org/"]],
    KY: [["AA meetings in the Cayman Islands","https://caymanaa.org/cayman-meetings/"]],
    KZ: [["AA Kazakhstan meeting list","https://aaorg.kz/sobraniya/"]],
    LB: [["AA Lebanon meeting list (Middle East Region)","https://mercaa.com/lebanon-meeting-list/"],["NA Beirut fellowship (online meeting information)","https://www.nalebanon.com/"]],
    LK: [["AA Sri Lanka meeting directory","https://www.aameetingssrilanka.org/"]],
    LT: [["AA service website in Lithuania","https://aalietuvoje.org/"]],
    LU: [["AA service website in Luxembourg","https://www.alcoholicsanonymous.lu/"]],
    LV: [["AA service website in Latvia","https://aa.org.lv/lv/"],["NA Latvia fellowship and meeting information","https://www.na-latvija.lv/sapulcu_vietas"]],
    MA: [["AA Morocco listing (Continental European Region)","https://alcoholics-anonymous.eu/meetings?tsml-day=any&tsml-region=morocco"]],
    MD: [["AA Moldova group directory","https://aamoldova.org/groups"],["NA Moldova fellowship and meeting information","https://namoldova.org/"]],
    ME: [["AA service website in Montenegro","https://aacg.me/"]],
    MO: [["NA Hong Kong and Macau fellowship","https://www.nahongkong.org/"]],
    MT: [["AA Malta listing (Continental European Region)","https://alcoholics-anonymous.eu/meetings?tsml-day=any&tsml-region=malta"]],
    MX: [["AA México meeting directory","https://aamexico.org/directorio_buscar.php"],["NA Mexico fellowship and meeting information","https://www.narcoticosanonimos.org.mx/"]],
    MY: [["AA Malaysia meeting list","https://www.aamalaysia.org/about.php?pg=AA+Meeting"],["NA Malaysia fellowship and meeting information","https://www.namalaysia.my/"]],
    NL: [["AA service website in Netherlands","https://aa-nederland.nl/"],["NA Netherlands fellowship and meeting information","https://www.nahelp.nl/"]],
    NO: [["AA service website in Norway","https://www.anonymealkoholikere.no/"],["NA Norway fellowship and meeting information","https://nanorge.org/"]],
    NP: [["AA service website in Nepal","https://aanepal.org/"],["NA Nepal fellowship and meeting information","https://nanepal.org/"]],
    NZ: [["AA service website in New Zealand","https://aa.org.nz/"],["NA New Zealand fellowship and meeting information","https://nzna.org/"]],
    OM: [["AA Oman meeting list (Middle East Region)","https://mercaa.com/oman-meeting-list/"]],
    PA: [["AA meetings in Panama (English)","https://aapanama.info/meetings/"],["AA meetings in Panama (Spanish)","https://aapanama.info/reuniones-en-panama/"],["NA Panama fellowship and meeting information","https://napanama.org/grupos/"]],
    PE: [["AA Peru meeting directory","https://aajunta.org.pe/directorio/"],["NA Peru fellowship and meeting information","https://naregionperu.org/"]],
    PH: [["AA Philippines meeting directory","https://aa-philippines.org/all-meetings/"]],
    PK: [["NA Pakistan fellowship and meeting information","https://napak.org/"]],
    PL: [["AA service website in Poland","https://aa.org.pl/"],["NA Poland fellowship and meeting information","https://www.na-poland.pl/en"]],
    PR: [["AA Area 77 (Puerto Rico)","https://pr-area77.org/"]],
    PT: [["AA service website in Portugal","https://www.aaportugal.org/en_US/"],["NA Portugal fellowship and meeting information","https://na-pt.org/index.php/pt/"]],
    PY: [["NA Paraguay fellowship and meeting information","https://www.na.org.py/"]],
    QA: [["AA service website in Qatar","https://www.aaqatar.org/"],["NA Qatar fellowship and meeting information","https://naqatar.net/"]],
    RO: [["AA service website in Romania","https://alcooliciianonimi.ro/"]],
    RS: [["AA service website in Serbia","https://aasrbija.com/"],["NA Serbia fellowship and meeting information","https://www.na-srbija.org/"]],
    RU: [["AA service website in Russia","https://aarussia.ru/"],["NA Russia fellowship and meeting information","https://na-russia.org/"]],
    SA: [["AA Saudi Arabia meeting list (Middle East Region)","https://mercaa.com/saudi-arabia-meeting-list/"],["NA Saudi Arabia fellowship and meeting information","https://saudina.org/"]],
    SE: [["AA service website in Sweden","https://www.aa.se/"],["NA Sweden fellowship and meeting information","https://www.nasverige.org/"]],
    SG: [["AA service website in Singapore","https://www.singaporeaa.org/"],["NA Singapore fellowship and meeting information","https://nasingapore.org/"]],
    SI: [["AA service website in Slovenia","https://aa-slovenia.si/"],["NA Slovenia fellowship and meeting information","https://www.na-slovenija.org/"]],
    SK: [["AA service website in Slovakia","https://www.alkoholici-anonymni.sk/"],["NA Slovakia fellowship and meeting information","https://www.anonymninarkomani.sk/"]],
    SV: [["AA service website in El Salvador","https://aaelsalvador.org.sv/"],["NA El Salvador fellowship and meeting information","https://naelsalvador.org/reuniones/"]],
    TH: [["AA service website in Thailand","https://aathailand.org/"],["NA Thailand fellowship and meeting information","https://na-thailand.org/"]],
    TN: [["Tunis AA group (Continental European Region)","https://alcoholics-anonymous.eu/meetings/tunis-aa"]],
    TR: [["AA service website in Türkiye","https://www.adsizalkolikler.com/"],["NA Türkiye fellowship and meeting information","https://na-turkiye.org/en/"]],
    TT: [["AA Trinidad and Tobago meeting guide","https://aagsott.org/meeting-guide/"]],
    TW: [["AA in Taiwan (English)","https://www.aataiwan.org/english.html"]],
    UA: [["AA service website in Ukraine","https://aa.org.ua/"]],
    UG: [["NA Kampala group (African Zonal Forum)","https://naafrica.org/meetings/kampala-2/"]],
    US: [["NA USA meeting finder","https://usa-na.org/find-na/"]],
    UY: [["AA in-person meetings in Uruguay","https://aa.org.uy/reuniones/presenciales"],["NA Uruguay fellowship and meeting information","https://www.na.org.uy/reuniones_narcoticos_anonimos.php"]],
    UZ: [["AA Uzbekistan listings (AA Kazakhstan)","https://aakaz.kz/uzbekistan/"]],
    VE: [["AA Venezuela group directory","https://alcoholicos-anonimos.org.ve/index.php/grupos-de-a-a/"],["NA Venezuela fellowship and meeting information","https://www.navenezuela.org/servicios.html"]],
    VN: [["AA service website in Vietnam","https://aavietnam.org/"]],
    ZA: [["AA South Africa meeting directory","https://aasouthafrica.org.za/meetings-list/"],["NA South Africa fellowship and meeting information","https://na.org.za/meetings/"]],
    ZW: [["AA meetings listed for Zimbabwe (AA South Africa directory)","https://aasouthafrica.org.za/locations/zimbabwe/"]]
    // END AUDITED MEETINGS
  }));
  const directSupport = new Map(Object.entries({
    // BEGIN DIRECT SUPPORT
    AL: [["Addiction care at University Hospital Center Mother Teresa (Albania)","https://www.qsut.gov.al/pai-semundjeve-te-brendshme/sherbimi-i-adiktologjise-dhe-toksikologjise-klinike/"]],
    AU: [["National Alcohol and Other Drug Hotline (Australia)","https://www.health.gov.au/contacts/national-alcohol-and-other-drug-hotline"]],
    AW: [["Bureau of Addiction Care and Counselling (Government of Aruba)","https://www.gobierno.aw/en/bureau-of-addiction-care-and-counselling-bov"]],
    BD: [["Mukti treatment provider’s addiction support helpline (Bangladesh)","https://muktidrughelpline.com/24-hours-helpline-service"]],
    BR: [["CAPS public mental health and substance-use care (Brazil)","https://www.gov.br/saude/pt-br/composicao/saes/desmad/raps/caps"]],
    CA: [["Health Canada substance-use support","https://www.canada.ca/en/health-canada/services/substance-use/get-help-with-substance-use.html"]],
    CN: [["Lifeline China (English-language general support; not substance-specific)","https://www.lifelinechina.org/about-us/"],["Official psychological helpline information (China; general support)","https://www.beijing.gov.cn/ywdt/zybwdt/202412/t20241226_3973938.html"]],
    DE: [["Federal addiction counselling resources (Germany)","https://www.bundesdrogenbeauftragter.de/service/beratungsangebote/"]],
    GB: [["NHS drug addiction support (England)","https://www.nhs.uk/live-well/addiction-support/drug-addiction-getting-help/"]],
    IE: [["HSE Drugs and Alcohol Helpline (Ireland)","https://www.hse.ie/services/habit-addiction/drugs-and-alcohol-helpline/"]],
    IN: [["Government drug-demand reduction programme and helpline information (India)","https://socialjustice.gov.in/schemes/42"]],
    JP: [["Japan MAC addiction consultation","https://japanmac.or.jp/addiction/soudan.html"]],
    KE: [["NACADA: how to get assistance (Kenya)","https://www.nacada.go.ke/how-get-assistance"]],
    MX: [["Línea de la Vida (Government of Mexico)","https://www.gob.mx/lineadelavida"]],
    NO: [["RUSinfo drug information (Norway)","https://rusinfo.no/"]],
    NZ: [["Alcohol Drug Helpline (New Zealand)","https://alcoholdrughelp.org.nz/"]],
    US: [["FindTreatment.gov: U.S. treatment directory","https://findtreatment.gov/"],["SAMHSA National Helpline (United States)","https://www.samhsa.gov/find-help/helplines/national-helpline"]],
    ZA: [["Government alcohol and substance-use resources (South Africa)","https://www.gov.za/Alcoholandsubstanceabuse"]]
    // END DIRECT SUPPORT
  }));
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

  function countryResources(code, stateName){
    const meetingRows = [...(countryMeetings.get(code) || []), ...(auditedMeetings.get(code) || [])];
    if (code === 'US' && stateName === 'Utah') meetingRows.push(['USARA peer support and meetings in Utah','https://www.myusara.com/']);
    const unique = new Map(meetingRows.map(link => [link[1],link]));
    return {meetings:[...unique.values()],support:directSupport.get(code) || [],online,worldwide};
  }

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
    #ms-meeting-finder h4{font-size:1.03rem;margin:16px 0 0;}
    #ms-meeting-finder h5{font-size:.98rem;margin:12px 0 4px;}
    #ms-meeting-finder .ms-link{overflow-wrap:anywhere;padding:4px 12px;}
    #ms-meeting-finder .ms-link a{display:flex;align-items:center;min-height:44px;gap:4px;}
    #ms-meeting-finder input,#ms-meeting-finder select{width:100%;min-width:0;min-height:44px;box-sizing:border-box;}
    #ms-meeting-finder .ms-country-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 12px;margin:12px 0 0;}
    #ms-meeting-finder #ms-country-apply{min-height:44px;margin:4px 0 12px;white-space:normal;overflow-wrap:anywhere;}
    #ms-meeting-finder .ms-country-fields .field,#ms-meeting-finder #ms-state-wrap{margin:0 0 12px;}
    #ms-meeting-finder :is(a,button,input,select):focus-visible{outline:3px solid var(--charcoal);outline-offset:3px;}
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
  layout.append(style,onlineBox,local,global);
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
    const {meetings,support} = countryResources(code,state.value);
    results.replaceChildren();
    if (!code){
      status.textContent = 'Choose a country for local links where verified, or use the worldwide directories below without choosing.';
      return;
    }
    const name = nameMap.get(code);
    const hasResources = meetings.length || support.length;
    status.textContent = hasResources
      ? 'Showing verified directory links for ' + name + '.'
      : 'We haven’t verified a direct link for ' + name + ' yet. Check the worldwide directories below for local groups, or join online above.';
    if (!hasResources) return;
    results.append(make('h4',{},'Resources for '+name));
    if (meetings.length) {
      results.append(make('h5',{},'Peer meetings and fellowship websites'),
        para('Check the provider’s location, format, and current schedule before attending.'),list(meetings));
    } else {
      results.append(para('We haven’t verified a direct meeting link here yet. The worldwide meeting directories below can help you keep looking.'));
    }
    if (support.length) results.append(make('h5',{},'Support and treatment information (not meetings)'),
      para('Check the provider’s eligibility, hours, and languages. Some services serve specific ages or groups.'),list(support));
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
