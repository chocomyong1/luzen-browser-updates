// ==UserScript==
// @name         ItemMania Gem Tracker EASY v2 (8/9/10 Sell + Buy)
// @namespace    openai.itemmania.gemtracker.easy
// @version      2.8.10.1
// @updateURL    https://raw.githubusercontent.com/chocomyong1/luzen-browser-updates/main/GemTracker/ItemMania_Gem_Tracker_v2_8_10_0.user.js
// @downloadURL  https://raw.githubusercontent.com/chocomyong1/luzen-browser-updates/main/GemTracker/ItemMania_Gem_Tracker_v2_8_10_0.user.js
// @description  v2.8.9.9 9겁9작10개 레벨/수량 혼동 방지 · 묶음 오알림 대기 폐기 · 기존 기능 유지
// @match        https://www.itemmania.com/buy/*
// @match        https://www.itemmania.com/sell/*
// @match        https://itemmania.com/buy/*
// @match        https://itemmania.com/sell/*
// @run-at       document-idle
// @noframes
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_xmlhttpRequest
// @connect      api.telegram.org
// @connect      127.0.0.1
// ==/UserScript==

(() => {
  'use strict';
  // 보안/인증/마이룸/거래상세 등 다른 페이지에서는 아무 UI도 생성하지 않고 종료.
  // @match 제약이 있어도 런타임에서 한 번 더 검사한다.
  const p = location.pathname.toLowerCase().replace(/\/+$/, '');
  if (!/^\/(?:buy|sell)\/(?:list(?:[_-](?:search|result|item|goods|searchresult))?|search[_-](?:list|result)|goods[_-]list)\.(?:html?|asp|php)$/.test(p)) return;
  const VERSION = '2.8.10.1';
  const PREFIX = 'im_gem_easy2_';
  const LEVELS = [['8','8레벨 (겁화·작열)'], ['9','9레벨 (겁화·작열)'], ['10','10레벨 (겁화·작열)']];
  // 2026-11-21 전달받은 최신 등록번호 224개. 기존 목록은 병합하지 않는다.
  // 브라우저 로컬에만 저장되고 텔레그램에 번호 목록을 전송하지 않음.
  const BUNDLED_OWN_IDS = [
    '2026070610747387','2026070105169335','2026070508323283','2026070508106242','2026070508110873',
    '2026070508328210','2026070105178488','2026070610752230','2026070610757187','2026070105183020',
    '2026070508293789','2026070508115820','2026070508120390','2026070508298520','2026070105187449',
    '2026070610761889','2026070610766401','2026070508303342','2026070508125115','2026070105192012',
    '2026070508129560','2026070508308322','2026070105173869','2026070610771007','2026112100121776',
    '2026112100121898','2026112100125631','2026112100129423','2026112100122045','2026112100122241',
    '2026070105382611','2026070105160070','2026070105160663','2026082511481017','2026070105232527',
    '2026070610737830','2026070105342703','2026070105347450','2026070105159890','2026070105169518',
    '2026070105170034','2026070105174539','2026070105174032','2026070508313304','2026070105352553',
    '2026070105357589','2026070105178675','2026070105179145','2026070105183725','2026070508096931',
    '2026082511486098','2026070105362938','2026070105372860','2026070105187619','2026070105188090',
    '2026070105192696','2026070105192218','2026070105367949','2026070105164106','2026070508318359',
    '2026070105164707','2026070105164280','2026112100133440','2026112100137395','2026112100122423',
    '2026112100126259','2026112100141389','2026112100145423','2026112100126101','2026112100125947',
    '2026112100149337','2026112100153414','2026112100157530','2026112100125799','2026112100129587',
    '2026112100161479','2026112100165256','2026112100129741','2026112100129922','2026112100130084',
    '2026112100134137','2026112100133941','2026112100133757','2026112100133598','2026112100137566',
    '2026112100137733','2026112100137881','2026112100138046','2026112100142079','2026112100141918',
    '2026112100141747','2026112100141573','2026112100145548','2026112100122526','2026112100145715',
    '2026112100145873','2026112100146032','2026112100149961','2026112100149802','2026112100149474',
    '2026112100149622','2026112100153593','2026112100153773','2026112100153969','2026112100154130',
    '2026112100158237','2026112100158060','2026112100157900','2026112100157714','2026112100161594',
    '2026112100161731','2026112100161857','2026112100162017','2026112100165895','2026112100165735',
    '2026112100165584','2026112100165416','2026112100126409','2026112100130255','2026112100134298',
    '2026112100138211','2026112100142251','2026112100146228','2026112100150121','2026112100154314',
    '2026112100158400','2026112100162164','2026112100166069','2026112100122690','2026112100126561',
    '2026112100130429','2026112100134455','2026112100138366','2026112100142393','2026112100146387',
    '2026112100150312','2026112100154468','2026112100158567','2026112100162316','2026112100166233',
    '2026112100095906','2026112100096059','2026112100096233','2026112100096380','2026112100096534',
    '2026112100096690','2026112100096834','2026112100099794','2026112100099956','2026112100100098',
    '2026112100100258','2026112100100416','2026112100100568','2026112100100728','2026112100103714',
    '2026112100103874','2026112100104032','2026112100104197','2026112100104369','2026112100104548',
    '2026112100104690','2026112100107816','2026112100107986','2026112100108136','2026112100108319',
    '2026112100108474','2026112100108646','2026112100108810','2026112100111878','2026112100112031',
    '2026112100112206','2026112100112379','2026112100112560','2026112100112728','2026112100112891',
    '2026112100115871','2026112100116020','2026112100116168','2026112100116332','2026112100116480',
    '2026112100116645','2026112100116812','2026112100119822','2026112100119963','2026112100120147',
    '2026112100120310','2026112100120473','2026112100120643','2026112100120805','2026112100123850',
    '2026112100124014','2026112100124170','2026112100124331','2026112100124484','2026112100124635',
    '2026112100124804','2026112100128455','2026112100128615','2026112100127691','2026112100127839',
    '2026112100127995','2026112100128302','2026112100132403','2026112100132556','2026112100131568',
    '2026112100131741','2026112100131904','2026112100132229','2026112100136403','2026112100136554',
    '2026112100135670','2026112100135788','2026112100135939','2026112100136246','2026112100140326',
    '2026112100140491','2026112100139488','2026112100139642','2026112100139790','2026112100140132',
    '2026112100128150','2026112100132072','2026112100136112','2026112100139958'
  ];
  const INITIAL = {
    sellEnabled: true, buyEnabled: true, pollSec: 30,
    autoReloadEnabled: true, reloadSec: 60,
    minAlertQty: 8, // 구매글에 한함. 판매글 수량 제한 없음.
    unknownLevelAlerts: true, // 1~N 레벨 겁작 등 수량 혼입 의심 글은 별도 1회 알림
    excludedServers: ['니나브'], excludedTitleWords: [], groupSameTrader: true,
    watchedBuyerTitles: ['1분대기중','하트신속하트'], // 이전 버전의 제목 설정은 보존만 하며 감시에 사용하지 않음
    watchedBuyerBadges: ['1분대기중','신속','빠른확인','즉시거래'],
    excludeOwnBuys: true, myBuyTitles: [], // 제목 제외 비활성화. 등록번호로만 판정.
    autoBuyPriceByServer: false, // 선택 기능: 관측된 내 구매글 가격으로 서버별 기준가 갱신
    autoFallbackWhenMissingOwnPrice: false, // 자동 기준 미관측 시 일반 구매가 알림 보류(옵션으로 수동 대체 가능)
    staleOwnPriceHeadsUp: true, // 오래된 실제 내 가격과 신규 구매글 비교: 확정 알림 아닌 별도 주의 알림
    quietRestartAlerts: true, // 장시간 종료 뒤 오래된 발송 대기/초기 매물 알림 제거
    ownBuyUrl: '', // 선택: 내 등록 구매글이 잘 보이도록 설정한 별도 구매 검색 목록
    highOutlierPct: 20, // 현재 서버·레벨의 경쟁 구매가 중앙값보다 높은 비율
    highOutlierMinSamples: 5, // 제목·가격 또는 확인 계정 기준 중복을 줄인 유효 표본 최소 수
    generalPriceDropAlerts: true, // 일반 경쟁 구매글 동일 등록번호의 가격 하락 감시
    priceDigestEnabled: true, // 가격 알림을 60초간 묶어 하나의 텔레그램 메시지로 전송
    fastBuyAlertsEnabled: false, // 중요 구매글의 조기 전송: 기본 OFF, 기존 동작 유지
    fastBuyDelta: 5000, // 내 매입가보다 5,000원 이상 높은 경우 조기 전송
    myBuyIds: BUNDLED_OWN_IDS,
    sellUrl: '', buyUrl: '',
    // 레벨별로 겁화·작열 동일 적용. 0이면 해당 감시 알림 끔.
    sellMax: {'8':0,'9':0,'10':170000},
    buyMin: {'8':0,'9':0,'10':0},
    telegramEnabled: false, telegramToken:'', telegramChatId:'',
  };

  function get(key, fallback) {
    try { const value = GM_getValue(PREFIX + key, null); return value == null ? fallback : value; }
    catch { try {return JSON.parse(localStorage.getItem(PREFIX+key)) ?? fallback;} catch {return fallback;} }
  }
  function put(key, value) {
    try {GM_setValue(PREFIX + key, value);} catch {localStorage.setItem(PREFIX+key, JSON.stringify(value));}
  }
  const storedSettings = get('settings', {});
  const settings = Object.assign({}, INITIAL, storedSettings);
  // 기존 EASY v2의 8겁/8작, 9겁/9작, 10겁/10작 설정을 자동으로 3레벨 설정에 통합.
  // 기존 양쪽 기준가가 다르면 판매는 더 낮은 기준, 구매는 더 높은 기준을 적용해 알림 범위 확장을 방지.
  function migratePrices(source, defaults, mode) {
    const out = {};
    for (const level of ['8','9','10']) {
      if (source && Object.prototype.hasOwnProperty.call(source, level)) {
        out[level] = Math.max(0, Math.floor(Number(source[level]) || 0));
        continue;
      }
      const legacyKeys = [level+'_겁',level+'_작'];
      const hadLegacy = legacyKeys.some(key => source && Object.prototype.hasOwnProperty.call(source,key));
      const old = legacyKeys.map(key => source?.[key]).map(Number).filter(n => Number.isFinite(n) && n > 0);
      out[level] = old.length ? Math.floor(mode==='sell' ? Math.min(...old) : Math.max(...old)) : (hadLegacy ? 0 : defaults[level]);
    }
    return out;
  }
  settings.sellMax = migratePrices(storedSettings.sellMax, INITIAL.sellMax, 'sell');
  settings.buyMin = migratePrices(storedSettings.buyMin, INITIAL.buyMin, 'buy');
  // 새 필터 추가 시 구버전 설정을 보존하고 새 기본값만 보충한다.
  function csvList(value, fallback=[]) {
    const arr=Array.isArray(value)?value:typeof value==='string'?value.split(/[,\n]/):fallback;
    return [...new Set(arr.map(s=>String(s??'').replace(/\s+/g,' ').trim()).filter(Boolean))].slice(0,30);
  }
  // 내 구매글 제목은 쉼표가 포함될 수 있으므로 '줄 단위'로 저장한다.
  function ownTitleLines(value) {
    const arr=Array.isArray(value)?value:typeof value==='string'?value.split(/\r?\n/):[];
    return [...new Set(arr.map(s=>String(s??'').trim()).filter(Boolean))].slice(0,100);
  }
  // clean()은 아래에서 선언된 const이므로 마이그레이션 시 초기화 전 호출하지 않는다.
  settings.excludedServers=csvList(storedSettings.excludedServers,INITIAL.excludedServers);
  settings.excludedTitleWords=csvList(storedSettings.excludedTitleWords,INITIAL.excludedTitleWords);
  settings.groupSameTrader=storedSettings.groupSameTrader!==false;
  settings.watchedBuyerTitles=csvList(storedSettings.watchedBuyerTitles, INITIAL.watchedBuyerTitles).slice(0,40); // legacy only
  settings.watchedBuyerBadges=csvList(storedSettings.watchedBuyerBadges, INITIAL.watchedBuyerBadges).slice(0,40);
  // 기존 설치의 저장된 목록에는 '빠른확인'이 없으므로 한 번만 보충한다.
  // 사용자가 지정한 1분대기중/신속을 이미 사용 중인 경우에만 이 세 배지를 함께 묶는다.
  if(!get('v2882_three_badges_applied',false)){
    if(settings.watchedBuyerBadges.some(s=>['1분대기중','신속'].includes(s)) &&
       !settings.watchedBuyerBadges.includes('빠른확인')){
      settings.watchedBuyerBadges.push('빠른확인');
      put('settings',{...storedSettings,watchedBuyerBadges:settings.watchedBuyerBadges});
    }
    put('v2882_three_badges_applied',true);
  }
  settings.excludeOwnBuys=storedSettings.excludeOwnBuys!==false;
  settings.autoBuyPriceByServer=storedSettings.autoBuyPriceByServer===true;
  settings.autoFallbackWhenMissingOwnPrice=storedSettings.autoFallbackWhenMissingOwnPrice===true;
  settings.highOutlierPct=Math.max(5,Math.min(100,Number(storedSettings.highOutlierPct)||20));
  settings.highOutlierMinSamples=Math.max(3,Math.min(30,Math.floor(Number(storedSettings.highOutlierMinSamples)||5)));
  settings.generalPriceDropAlerts=storedSettings.generalPriceDropAlerts!==false;
  settings.unknownLevelAlerts=storedSettings.unknownLevelAlerts!==false;
  settings.priceDigestEnabled=storedSettings.priceDigestEnabled!==false;
  settings.fastBuyAlertsEnabled=storedSettings.fastBuyAlertsEnabled===true;
  settings.fastBuyDelta=Math.max(1000,Math.min(1000000,Math.floor(Number(storedSettings.fastBuyDelta)||5000)));
  settings.myBuyTitles=ownTitleLines(storedSettings.myBuyTitles); // 레거시 저장 (비활성화)
  // 처음 2.8.9.6을 실행할 때만 옛 저장 번호를 최신 224개로 전면 교체한다.
  // 다음 실행부터는 사용자가 설정 화면에서 변경한 번호 목록을 보존한다.
  const OWN_IDS_REPLACEMENT_MARKER='v2896_own_ids_replaced_20261121';
  if(!get(OWN_IDS_REPLACEMENT_MARKER,false)){
    settings.myBuyIds=normalizeRegIds(BUNDLED_OWN_IDS);
    put('settings',{...settings,myBuyIds:settings.myBuyIds});
    // 옛 등록번호를 기준으로 만들어진 임시 내 매입가 관측 자료만 무효화.
    // VANTA 연결, 일반 경쟁자 감시·알림 기록, 텔레그램 설정은 유지한다.
    put('observed_my_buy_prices_v273',{});
    put('observed_my_buy_group_snapshots_v2863',{});
    put('own_buy_price_drop_recheck_v2863',{});
    put(OWN_IDS_REPLACEMENT_MARKER,true);
  }else{
    settings.myBuyIds=normalizeRegIds(storedSettings.myBuyIds??BUNDLED_OWN_IDS);
  }
  if(!get('v281_poll30_applied',false)){
    settings.pollSec=30;
    put('settings',settings);
    put('v281_poll30_applied',true);
  }
  // 마이그레이션 후 저장되어 이후 변경이 원본 구버전 설정에 의해 되돌아가지 않도록 함.
  if (!storedSettings.sellMax || !['8','9','10'].every(level => Object.hasOwn(storedSettings.sellMax,level)) ||
      !storedSettings.buyMin || !['8','9','10'].every(level => Object.hasOwn(storedSettings.buyMin,level))) {
    put('settings', settings);
  }
  const BUY_RECENT_WINDOW_MS=60*60*1000; // 최종 등록시간 기준 최근 1시간
  const BUY_RECENT_PAGE_CEILING=10; // 시간 정보가 없거나 폭증 시 안전 상한
  const BUY_DEEP_RECHECK_MS=8*60*1000; // 내 글이 오래된 페이지에 있어도 15분 TTL 전에 다시 찾도록
  const BUY_DEEP_PAGE_CEILING=36; // 넓은 검사/내 매입가 재탐색. 페이지 끝까지 보장하지 않음
  const BUY_PAGE_PAUSE_MS=550; // 요청 과밀 방지
  const TRACKED_BUY_KEY='tracked_buy_listings_v282';
  const LAST_DEEP_KEY='last_deep_buy_scan_v282';
  const runtime = {own8Audit:null,ownProbes:[],pageScan:{buy:'검사 대기'},scanQuality:{buy:null,sell:null},scanErrors:0,market:{updatedAt:0,rows:[],eligiblePosts:0,ownPosts:0,status:'감시 목록 검사 대기'},sell:'설정 대기',buy:'설정 대기',telegramStatus:'봇 연결 전',lastItems:{sell:[],buy:[]},diagnostics:{sell:[],buy:[]},matches:{sell:0,buy:0},counts:{sell:{},buy:{}},groupStats:{sell:{},buy:{}},health:{sell:'검사 대기',buy:'검사 대기'}, watchedTitlesStatus:'배지 추적: 최초 관측 대기', busy:false, nextPollAt:0, nextReloadAt:0, reloadStatus:'준비 중', lastPollAt:0, lastReloadAt:readLastReload(), lastReloadTarget:readLastReloadTarget()};
  let timer = null;
  let reloadTimer = null;
  let cycleGeneration = 0;
  let overlay, pill, windowBox;

  function readLastReload() {
    try {return Number(sessionStorage.getItem('im_gem_easy2_last_auto_get')||0)||0;}
    catch {return 0;}
  }
  function readLastReloadTarget() {
    try {return sessionStorage.getItem('im_gem_easy2_last_get_url') || '';}catch{return '';}
  }
  const clean = (s='') => String(s).replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
  const won = (n) => Number.isFinite(n) ? n.toLocaleString('ko-KR') + '원' : '?';
  // 동일한 제목의 띄어쓰기 수가 바뀌어도 일치. 일반적인 한글/숫자/기호를 보존해
  // 서로 다른 제목을 지나치게 하나로 합치지 않는다. NFKC는 전각 문자도 정규화.
  // 제목과 페이지 내 등록시각/접속상태 표시를 혼동하지 않는다.
  // 실제 제목 앞뒤에 붙은 게임/서버/아이템, 상대시간만 제거한다.
  function titleOnly(raw) {
    let s=clean(raw);
    s=s.replace(/^로스트아크\s*(?:[|｜>│┃ㅣ]\s*)?[^|｜>│┃ㅣ\s]{2,25}\s*(?:[|｜>│┃ㅣ]\s*)?아이템\s*/u,'');
    s=s.replace(/^로스트아크\s*[|｜>│┃ㅣ]\s*[^|｜>│┃ㅣ]{2,25}\s*[|｜>│┃ㅣ]\s*아이템\s*/u,'');
    // v2.8.6.4: 목록의 '13분 전우수회원' / '14분 전우수회원'처럼
    // 시간과 회원 표시가 붙어 나와도 *한 제목*으로 인식한다.
    // 실제 제목의 '24시 빠른거래', '1분거래' 같은 문구는 제거하지 않는다.
    for(let i=0;i<8;i++){
      const prev=s;
      // 뒤에 붙은 상대시간과 상태표시를 *한 번에* 제거한다 (공백 유무 무관).
      s=s.replace(/(?:\s+|^)(?:방금(?:\s*전)?|\d{1,4}\s*(?:분|시간|일)\s*전)(?:\s*(?:접속중|오프라인|우수회원|접속중우수회원))*\s*$/u,'');
      // 상태만 단독으로 끝에 붙어 있는 목록도 처리한다.
      s=s.replace(/(?:\s+|^)(?:접속중|오프라인|우수회원|접속중우수회원)\s*$/u,'');
      // v2.8.7.2: 아이템매니아 '오프라인우수회원'은 상태+등급의 이어붙인 UI 텍스트다.
      // 이전 버전은 두 상태가 붙어 있을 때 제거하지 못해 '10겁작 삽니다'와
      // '10겁작 삽니다 오프라인우수회원'을 각각 별개 제목으로 알렸다.
      // 공백으로 제목과 분리된 상태, 또는 구매/판매 서술어 직후 붙은 상태만 제거한다.
      // 실제 제목의 '신속', '우수회원 구매합니다' 같은 다른 표현은 보존한다.
      s=s.replace(/(?:\s+|(?<=삽니다)|(?<=삽니다\.)|(?<=구합니다)|(?<=구매)|(?<=매입))(?:(?:오프라인|접속중|우수회원))+\s*$/u,'');
      s=clean(s);
      if(s===prev)break;
    }
    return clean(s);
  }
  function selectTitle(block,anchors,fullText) {
    // 실제 목록에는 상세 링크가 javascript: 일 수 있으므로 href 자체는 판정하지 않는다.
    const a=anchors.filter(el=>/(?:겁화|작열|겁작|보석|(?:8|9|10)\s*(?:렙|레벨|겁|작|lv\.?)|lv\.?\s*(?:8|9|10))/iu.test(clean(el.textContent||'')));
    a.sort((x,y)=>Number(/title|subject|goods|item-name|product-name/i.test(x.className||'')) - Number(/title|subject|goods|item-name|product-name/i.test(y.className||'')));
    const best=a.at(-1);
    if(best){const value=titleOnly(best.textContent||'');if(value && value.length<=200)return value;}
    const node=block.querySelector('[class*="title" i],[class*="subject" i],[class*="name" i]');
    if(node){
      const clone=node.cloneNode(true);
      for(const el of clone.querySelectorAll('time,[class*="time" i],[class*="date" i],[class*="status" i]'))el.remove();
      const v=titleOnly(clone.textContent||'');if(v&&v.length<=200)return v;
    }
    return titleOnly(fullText).slice(0,140);
  }
  function titlePattern(item) {
    // 서버명/표시시간을 제거한 제목 패턴으로만 묶는다. 동일인의 증거는 아니다.
    return titleOnly(item.title||'').normalize('NFKC')
      .replace(/[\p{White_Space}\u200B-\u200D\uFEFF]/gu,'')
      .replace(/[\p{P}\p{S}]/gu,'')
      .toLocaleLowerCase('ko-KR');
  }
  // 목록의 최종 등록시각만 읽는다. 제목의 "24시"나 매물 수량은 시간으로 오판하지 않는다.
  function timeFromListRow(block, now=Date.now()) {
    const candidates=[];
    for(const el of block.querySelectorAll('time[datetime],[data-regdate],[data-reg-date],[data-created-at],[class*="regtime" i],[class*="reg_time" i],[class*="reg-date" i],[class*="datetime" i],[data-timestamp],td:last-child')) {
      if(el.closest('[class*="title" i],[class*="subject" i]'))continue;
      const text=clean(el.getAttribute('datetime')||el.getAttribute('data-regdate')||el.getAttribute('data-reg-date')||el.getAttribute('data-created-at')||el.getAttribute('data-timestamp')||el.textContent||'');
      if(text.length<55 && text)candidates.push(text);
    }
    // 실제 아이템매니아에서는 시간만 마지막 열에 있을 수 있다.
    if(block.tagName==='TR'){
      const cells=block.querySelectorAll(':scope > td');
      if(cells.length>=3)candidates.unshift(clean(cells[cells.length-1]?.textContent||''));
    }
    for(const t of candidates){
      const explicit=t.match(/(20\d{2})[.\-/]\s*(\d{1,2})[.\-/]\s*(\d{1,2})(?:\s*[T ]\s*(\d{1,2}):(\d{2}))?/);
      if(explicit){
        const d=new Date(Number(explicit[1]),Number(explicit[2])-1,Number(explicit[3]),Number(explicit[4]||0),Number(explicit[5]||0));
        if(Number.isFinite(d.getTime())&&d.getTime()<=now+600000)return d.getTime();
      }
      // '18분 전'은 등록/갱신/접속 중 무엇의 상대시각인지 불확실해 시간 필터에 사용하지 않는다.
      if(/^(?:방금(?:\s*전)?|\d{1,4}\s*(?:분|시간|일)\s*전)$/.test(t))continue;
      const hm=t.match(/^(오전|오후)?\s*(\d{1,2}):(\d{2})(?::\d{2})?$/);
      if(hm){
        let hh=Number(hm[2]),mm=Number(hm[3]);
        if(mm>59||hh>23||(hm[1]&&hh>12))continue;
        if(hm[1])hh=(hh%12)+(hm[1]==='오후'?12:0);
        const d=new Date(now);d.setHours(hh,mm,0,0);
        if(d.getTime()>now+600000)d.setDate(d.getDate()-1);
        return d.getTime();
      }
    }
    return null;
  }
  function readTrackedBuy(url){
    const all=get(TRACKED_BUY_KEY,{})||{};
    return all[hash(urlKey(url))]||{posts:{},lastGoodAt:0};
  }
  function storeTrackedBuy(url,state){
    const all=get(TRACKED_BUY_KEY,{})||{};
    // 등록번호 없는 글도 별도 ID로 관리하되, 너무 오래된 정보는 저장하지 않는다.
    const now=Date.now();
    state.posts=Object.fromEntries(Object.entries(state.posts||{})
      .filter(([,x])=>x&&now-(x.lastSeen||0)<30*86400000)
      .sort((a,b)=>(b[1].lastSeen||0)-(a[1].lastSeen||0)).slice(0,4000));
    all[hash(urlKey(url))]=state;
    put(TRACKED_BUY_KEY,all);
  }
  function retainObservedBuy(url,items){
    const state=readTrackedBuy(url),now=Date.now(),changes=new Map();
    for(const x of items){
      if(!x.verified||!Number.isFinite(x.unitPrice))continue;
      const id=x.registrationNumber||x.id,prev=state.posts[id];
      // 가격 인상/인하는 동일 등록번호에 한해서만 확정한다.
      if(prev && prev.price!==x.unitPrice && !isOwnBuyPost(x)){
        const badge=watchBadgeKey(x.badge);
        if(badge){
          const group=watchGroupKey(x.key,badge,x.server);
          if(!changes.has(group))changes.set(group,[]);
          changes.get(group).push({x,badge,old:prev.price,newPrice:x.unitPrice});
        }
      }
      state.posts[id]={id,registrationNumber:x.registrationNumber||'',server:x.server||'',
        level:x.key,price:x.unitPrice,postedAt:x.postedAt||prev?.postedAt||null,
        title:x.title,badge:x.badge||'',sellerKey:x.sellerKey||prev?.sellerKey||'',lastSeen:now,firstSeen:prev?.firstSeen||now,
        own:isOwnBuyPost(x),qty:x.alertQty,verified:true};
    }
    state.lastGoodAt=now;
    storeTrackedBuy(url,state);
    return changes;
  }
  async function alertObservedBadgeChanges(changes){
    const suppress=new Set(),changed=[],combined=new Map();
    for(const rows of changes.values()) for(const row of rows){
      const {x,badge}=row;
      // 내 가격 인하 이전에 이미 쓰던 가격으로 돌아온 경우는 신규 경쟁가가 아니다.
      if(isProtectedOwnDropCompetitorPrice(x))continue;
      const merged=badge===MERGED_BADGE_ID;
      const k=merged ? watchGroupKey(x.key,badge,x.server)+'|'+Math.round(row.newPrice)+'|'+(row.newPrice<row.old?'down':'up') :
        x.key+'|'+Math.round(row.old)+'|'+Math.round(row.newPrice)+'|'+hash(titlePattern(x))+'|'+badgeCanonical(badge);
      if(!combined.has(k))combined.set(k,{level:x.key,badge,old:row.old,price:row.newPrice,oldPrices:[],items:[]});
      const group=combined.get(k);
      group.oldPrices.push(Math.round(row.old));
      group.items.push(x);
    }
    // 같은 제목·배지·가격변동을 서버마다 따로 전송하지 않는다.
    for(const group of combined.values()){
      if(group.price<group.old){
        // 서버마다 내 매입가가 다르므로 하락 알림은 서버 단위로 분리한다.
        const byServer=new Map();
        for(const x of group.items){
          const key=serverKey(x.server)+'|'+priceDropComparison(x);
          if(!byServer.has(key))byServer.set(key,[]);
          byServer.get(key).push(x);
        }
        for(const rows of byServer.values()){
          const x=rows[0],base=group.badge===MERGED_BADGE_ID ? mergedBadgeDropKey(x) :
            'badge:'+group.level+'|'+Math.round(group.old)+'|'+Math.round(group.price)+
            '|'+hash(titlePattern(x))+'|'+hash(badgeCanonical(group.badge))+'|'+hash(serverKey(x.server));
          const prior=[...new Set(group.oldPrices)].sort((a,b)=>a-b);
          const oldLabel=prior.length>1 ? won(prior[0])+'~'+won(prior[prior.length-1]) : won(group.old);
          const message=['📉 지정 경쟁자 · 구매가 하락',
            group.level+'레벨  |  '+oldLabel+' → '+won(group.price),
            x.server+' · '+group.badge+(rows.length>1?' · 글 '+rows.length+'건 통합':'')].join('\n');
          const validation={type:'competitor_price_drop',level:group.level,price:Math.round(group.price),
            oldPrice:Math.round(Math.max(...prior)),sourceLabel:'지정 배지',competitorDropKey:hash(base),
            posts:rows.map(p=>({server:p.server,registrationNumber:p.registrationNumber,qty:p.alertQty,
            observedBasis:buyThresholdFor(p).value}))};
          if(await routeCompetitorPriceDrop(message,base,validation,x)){
            changed.push({level:group.level,badge:group.badge,posts:rows.length});
            for(const p of rows)suppress.add(p.key+'|'+Math.round(group.price)+'|'+serverKey(p.server));
          }
        }
        continue;
      }
      const servers=[...new Set(group.items.map(x=>x.server).filter(Boolean))];
      const lines=[
        '🔄 '+group.level+'레벨 · 배지 '+group.badge+' 가격 변동',
        won(group.old)+' → '+won(group.price)+' ('+(group.price>group.old?'상승':'하락')+')',
        '서버 '+servers.length+'곳: '+servers.join(' · '),
        '유사 제목 '+group.items.length+'건',
        '제목: '+titleOnly(group.items[0]?.title||'미확인').slice(0,105)
      ];
      if(settings.telegramEnabled&&settings.telegramToken&&settings.telegramChatId){
        try{await queuePriceNotification(lines.join('\n'),'badge:'+group.level+'|'+group.old+'|'+group.price+'|'+hash(titlePattern(group.items[0]))+'|'+group.items.map(x=>x.registrationNumber||x.id).sort().join(','),
          {type:'watched_price_rise',level:group.level,price:group.price,
           posts:group.items.map(x=>({server:x.server,registrationNumber:x.registrationNumber,
             qty:x.alertQty,observedBasis:buyThresholdFor(x).value}))});changed.push({level:group.level,badge:group.badge,posts:group.items.length});
          for(const x of group.items)suppress.add(x.key+'|'+Math.round(group.price)+'|'+serverKey(x.server));}
        catch(e){console.warn('[IM EASY] 경쟁 배지 변동 알림 실패',e.message);}
      }
    }
    runtime.watchedTitlesStatus='배지 등록번호별 변동 감시 · 이번 검사 '+changed.length+'개 묶음';
    return {suppress,changed};
  }
  // 동일 data-tid에서 확인된 '일반 경쟁 구매글'의 가격 하락. 배지 추적 글은
  // 기존 배지 가격변경 경로에서 처리해 한 변동이 두 번 울리지 않도록 한다.
  async function alertGeneralBuyerPriceDrops(items,previous){
    const suppress=new Set(),groups=new Map();
    if(!settings.generalPriceDropAlerts)return {suppress,count:0};
    for(const x of items){
      if(!x.registrationNumber||!x.verified||!x.server||!eligibleQty(x,'buy')||isOwnBuyPost(x)||watchBadgeKey(x.badge)||
         isProtectedOwnDropCompetitorPrice(x))continue;
      const p=previous.posts?.[x.registrationNumber];
      if(!p||!Number.isFinite(p.price)||p.price<=x.unitPrice||p.level!==x.key||serverKey(p.server)!==serverKey(x.server))continue;
      const old=Math.round(p.price),price=Math.round(x.unitPrice);
      const key=x.key+'|'+old+'|'+price+'|'+hash(titlePattern(x));
      if(!groups.has(key))groups.set(key,{level:x.key,old,price,items:[]});
      groups.get(key).items.push(x);
    }
    let queued=0;
    for(const [key,g] of groups){
      const byServer=new Map();
      for(const x of g.items){
        const split=serverKey(x.server)+'|'+priceDropComparison(x);
        if(!byServer.has(split))byServer.set(split,[]);
        byServer.get(split).push(x);
      }
      for(const rows of byServer.values()){
        const x=rows[0],servers=[x.server];
        const message=['📉 일반 경쟁자 · 구매가 하락',
          g.level+'레벨  |  '+won(g.old)+' → '+won(g.price),
          x.server+' · −'+won(g.old-g.price)+(rows.length>1?' · 글 '+rows.length+'건':'')].join('\n');
        // 제목·등록번호·이전 가격이 달라도 같은 서버/레벨에서 동일 가격으로
        // 내려온 일반 경쟁가 하락은 사용자에게 이미 보여 준 사건이다.
        const receiptKey=generalDropReceiptKey(x.server,g.level,g.price);
        const base='drop:once:'+receiptKey;
        const event=base+':'+rows.map(p=>p.registrationNumber).sort().join(',');
        const validation={type:'competitor_price_drop',level:g.level,price:g.price,oldPrice:g.old,
          sourceLabel:'일반 경쟁자',competitorDropKey:hash(base),generalDropReceiptKey:receiptKey,
          posts:rows.map(p=>({server:p.server,registrationNumber:p.registrationNumber,qty:p.alertQty,
             observedBasis:buyThresholdFor(p).value}))};
        if(await routeCompetitorPriceDrop(message,event,validation,x)){
          queued++;
          appendEvidence({type:'general_competitor_drop',level:g.level,old:g.old,newPrice:g.price,servers,posts:rows.length});
          for(const p of rows)suppress.add(p.key+'|'+g.price+'|'+serverKey(p.server));
        }
      }
    }
    return {suppress,count:queued};
  }

  function freshTrackedBuyItems(url,observed,ttlMs=15*60*1000){
    // 오래된 관측값을 현재 시세에 영원히 합산하지 않는다.
    const ids=new Set(observed.map(x=>x.registrationNumber||x.id));
    const state=readTrackedBuy(url);let fresh=0,stale=0;
    const posts=[];
    const now=Date.now();
    for(const p of Object.values(state.posts||{})){
      if(ids.has(p.id)||p.own)continue;
      if(now-p.lastSeen>ttlMs){stale++;continue;}
      fresh++;
      posts.push({id:p.id,registrationNumber:p.registrationNumber,key:p.level,server:p.server,
        unitPrice:p.price,title:p.title,badge:p.badge,alertQty:p.qty,verified:p.verified,source:'보존 매물 / 최근 재확인'});
    }
    return {items:[...observed,...posts],fresh,stale,tracked:Object.keys(state.posts||{}).length};
  }
  function ownTitleKey(title) {
    return String(title??'').normalize('NFKC')
      .replace(/[\p{White_Space}\u200B-\u200D\uFEFF]/gu,'')
      .toLocaleLowerCase('ko-KR');
  }
  // HTML의 data-tid 값(실제 구매목록 진단에서 42/42, 51/51건 확인)을 우선한다.
  // 제목이 동일한 다른 판매자의 글을 제외하는 실수를 없애기 위해 제목 비교는 하지 않는다.
  function normalizeRegIds(value) {
    const raw=Array.isArray(value)?value.join('\n'):String(value??'');
    return [...new Set(raw.match(/(?<!\d)20\d{14}(?!\d)/g)||[])].slice(0,10000);
  }
  function isRegisteredOwnPost(item) {
    return !!(item?.registrationNumber && settings.myBuyIds.includes(item.registrationNumber));
  }
  function isOwnBuyPost(item) { return !!(settings.excludeOwnBuys && isRegisteredOwnPost(item)); }
  // v2.8.6.4: 내 가격 기준은 서버·레벨별 "가장 최근의 한 번의 실제 목록 검사"를 사용한다.
  // 이전 검사에서 관측한 다른 ID의 높은 가격을 이번 검사 가격과 섞으면
  // 모든 글을 가격 인하해도 과거 높은 가격이 15분 동안 남는 결함이 발생한다.
  // 목록 검색이 커버하지 못한 글은 현재가를 알 수 없으므로 별도 미관측 기록만 남긴다.
  const OWN_REFERENCE_TTL=15*60*1000;
  const OWN_GROUP_SNAPSHOT_KEY='observed_my_buy_group_snapshots_v2863';
  const OWN_PRICE_DROP_RECHECK_KEY='own_buy_price_drop_recheck_v2863';
  const OWN_PRICE_DROP_RECHECK_TTL=15*60*1000;
  // 내 매입가가 내려갔다고 이전에 이미 관측한 경쟁자의 '예전 가격'을
  // 다시 신규 경쟁가로 알리지 않는다. 등록번호 변경 후에도 배지/계정으로 추적.
  const OWN_DROP_COMPETITOR_KEY='own_drop_competitor_old_prices_v2880';
  const LA_SERVERS=['아브렐슈드','카제로스','루페온','실리안','카마인','카단','니나브','아만'];
  function canonicalServer(name){
    const raw=clean(String(name||'')).replace(/[｜│┃ㅣ]/gu,'|');
    const direct=raw.replace(/^서버(?:명)?\s*[:：]\s*/u,'').replace(/^로스트아크\s*[|]?\s*/u,'').replace(/\s*[|]?\s*아이템\s*$/u,'').trim();
    const exact=LA_SERVERS.find(x=>direct===x);
    if(exact)return exact;
    // 화면의 '로스트아크 루페온 아이템'처럼 카테고리 문구까지 서버칸에 붙어 있을 때만 복구.
    if(/로스트아크|아이템|[|]/u.test(raw)) {
      const matched=LA_SERVERS.filter(x=>new RegExp('(?:^|[\\s|])'+x+'(?=$|[\\s|])','u').test(raw));
      if(matched.length===1)return matched[0];
    }
    return clean(direct||raw);
  }
  function serverKey(name) { return canonicalServer(name).replace(/[\s\u200B-\u200D\uFEFF]/gu,'').toLocaleLowerCase('ko-KR'); }
  function ownCacheKey() { return 'observed_my_buy_prices_v273'; }
  function readOwnCache() {
    const saved=get(ownCacheKey(),{});
    return saved && typeof saved==='object' && !Array.isArray(saved) ? saved : {};
  }
  function readOwnGroupSnapshots(){
    const saved=get(OWN_GROUP_SNAPSHOT_KEY,{});
    if(!saved || typeof saved!=='object' || Array.isArray(saved))return {};
    // 옛 버전은 서버를 '로스트아크 루페온 아이템'으로 저장했을 수 있다.
    // 최신 유효 관측을 우선하고 원본 ID/가격을 보존한다.
    const normalized={};let changed=false;
    for(const [oldKey,v] of Object.entries(saved)){
      if(!v || !['8','9','10'].includes(String(v.level))){normalized[oldKey]=v;continue;}
      const key=serverKey(v.server||v.serverKey||oldKey.split('|')[0])+'|'+v.level;
      if(key!==oldKey)changed=true;
      if(!normalized[key] || Number(v.scannedAt)>Number(normalized[key].scannedAt))
        normalized[key]={...v,server:canonicalServer(v.server||v.serverKey||''),serverKey:key.split('|')[0]};
    }
    if(changed)put(OWN_GROUP_SNAPSHOT_KEY,normalized);
    return normalized;
  }
  function ownReferenceFor(server,level) {
    if(!server || !['8','9','10'].includes(String(level)))return null;
    const group=readOwnGroupSnapshots()[serverKey(server)+'|'+level];
    const now=Date.now();
    // 과거 캐시는 진단용으로만 보관한다. 그룹을 실제로 재관측하기 전에는
    // 오래된 최고가를 현행 기준가로 추정하지 않고 알림을 보류한다.
    if(!group || !Number.isFinite(group.price) || group.price<=0 ||
       now-(Number(group.scannedAt)||0)>OWN_REFERENCE_TTL ||
       Number(group.scannedAt)>now+60000)return null;
    return {price:group.price,posts:group.posts,seenAt:group.scannedAt,
      unobserved:group.unobserved||0,partial:!!group.partial};
  }
  function ownDropCompetitorIdentity(item) {
    // 사용자가 지정한 동일 배지는 동일 경쟁자로 취급. 제목 변경은 무시한다.
    const badge=watchBadgeKey(item?.badge);
    if(badge)return 'badge:'+hash(badge);
    if(item?.sellerKey)return 'account:'+hash(String(item.sellerKey));
    // 배지·계정 모두 확인되지 않은 글만 기존 제목 중복 차단과 동일한 방식으로 묶는다.
    const title=normalizedBuyTitle(item?.title||'');
    return title.length>=3?'title:'+titleSignature(item.title):'';
  }
  function ownDropGemKinds(item) {
    // 같은 배지라도 겁화와 작열의 기존 가격은 별개로 취급.
    // '겁화 작열'처럼 두 종류를 모두 사는 글은 양쪽에 해당한다.
    const title=normalizedBuyTitle(item?.title||'');
    const kinds=[];
    if(/겁/u.test(title))kinds.push('g');
    if(/작/u.test(title))kinds.push('j');
    return kinds.length?kinds:['unknown'];
  }
  function readOwnDropCompetitorPrices() {
    const saved=get(OWN_DROP_COMPETITOR_KEY,{});
    const state=saved?.version===1 && saved.groups && typeof saved.groups==='object' &&
      !Array.isArray(saved.groups) ? saved : {version:1,groups:{}};
    // 업그레이드 전에 3개 배지 이름별로 보존했던 '내 인하 전 상대 구가격'을 합친다.
    // 이전 이력을 버리면 같은 가격을 다시 등록할 때 신규 경쟁가로 오탐한다.
    let migrated=false;
    for(const group of Object.values(state.groups)){
      const identities=group?.identities;
      if(!identities || typeof identities!=='object')continue;
      const mergedKey='badge:'+hash(MERGED_BADGE_ID);
      for(const badge of MERGED_BADGES){
        const oldKey='badge:'+hash(badge);
        if(!identities[oldKey]||oldKey===mergedKey)continue;
        const prior=identities[oldKey],current=identities[mergedKey]||{prices:{},lastSeen:0};
        current.prices={...(current.prices||{}),...(prior.prices||{})};
        current.lastSeen=Math.max(Number(current.lastSeen)||0,Number(prior.lastSeen)||0);
        identities[mergedKey]=current;
        delete identities[oldKey];migrated=true;
      }
    }
    if(migrated)put(OWN_DROP_COMPETITOR_KEY,state);
    return state;
  }
  function rememberOwnDropCompetitorPrices(changes,tracked) {
    if(!settings.autoBuyPriceByServer || !changes?.some(c=>c.lowered))return 0;
    const state=readOwnDropCompetitorPrices(),now=Date.now();
    const posts=Object.values(tracked?.posts||{}),cutoff=now-30*86400000;
    let added=0;
    for(const change of changes.filter(c=>c.lowered)) {
      const groupKey=serverKey(change.server)+'|'+String(change.level);
      const group=state.groups[groupKey]||{identities:{},updatedAt:now};
      if(!group.identities || typeof group.identities!=='object')group.identities={};
      for(const post of posts) {
        if(!post || post.own || isRegisteredOwnPost(post) || !post.verified ||
           String(post.level)!==String(change.level) ||
           serverKey(post.server)!==serverKey(change.server) ||
           !Number.isFinite(Number(post.lastSeen)) || Number(post.lastSeen)<cutoff ||
           Number(post.lastSeen)>now+60000 ||
           Number(post.qty)<Math.max(1,Number(settings.minAlertQty)||8))continue;
        const price=Math.round(Number(post.price));
        // 이전에 이미 쓰던 금액이면 옛 내 기준보다 높았던 가격도 함께 보호.
        if(!Number.isFinite(price) || price<change.newPrice)continue;
        const identity=ownDropCompetitorIdentity(post);
        if(!identity)continue;
        const record=group.identities[identity]||{prices:{},lastSeen:0};
        if(!record.prices || typeof record.prices!=='object')record.prices={};
        for(const kind of ownDropGemKinds(post)) {
          const kindPrice=kind+'|'+price;
          if(!Object.prototype.hasOwnProperty.call(record.prices,kindPrice))added++;
          record.prices[kindPrice]=now;
        }
        record.lastSeen=now;
        group.identities[identity]=record;
      }
      // 등록번호가 바뀌어도 구별 가능한 경쟁자의 옛 가격을 유지한다.
      group.identities=Object.fromEntries(Object.entries(group.identities)
        .sort((a,b)=>(Number(b[1]?.lastSeen)||0)-(Number(a[1]?.lastSeen)||0))
        .slice(0,500).map(([id,v])=>[id,{lastSeen:v.lastSeen,
          prices:Object.fromEntries(Object.entries(v.prices||{}).sort((a,b)=>Number(b[1])-Number(a[1])).slice(0,60))}]));
      group.updatedAt=now;
      state.groups[groupKey]=group;
      journalAlert('내 가격 인하 전 경쟁가 보호','own-drop-protect:'+groupKey,
        {server:change.server,level:change.level,price:change.newPrice,
          reason:won(change.oldPrice)+' → '+won(change.newPrice)+
            ' / 이전 관측 경쟁자 가격 '+Object.keys(group.identities).length+'개 식별자 보호'});
    }
    state.groups=Object.fromEntries(Object.entries(state.groups)
      .sort((a,b)=>(Number(b[1]?.updatedAt)||0)-(Number(a[1]?.updatedAt)||0)).slice(0,40));
    put(OWN_DROP_COMPETITOR_KEY,state);
    return added;
  }
  function isProtectedOwnDropCompetitorPrice(item) {
    if(!settings.autoBuyPriceByServer || !item?.server || !item?.key ||
       !Number.isFinite(Number(item.unitPrice)))return false;
    const identity=ownDropCompetitorIdentity(item);
    if(!identity)return false;
    const group=readOwnDropCompetitorPrices().groups[serverKey(item.server)+'|'+item.key];
    const prices=group?.identities?.[identity]?.prices;
    return ownDropGemKinds(item).some(kind=>
      !!prices?.[kind+'|'+Math.round(Number(item.unitPrice))]);
  }
  function observeOwnBuyPrices(items,coverage={}) {
    if(!settings.autoBuyPriceByServer)return {drops:new Set(),changes:[]};
    const now=Date.now(),posts=readOwnCache(),snapshots=readOwnGroupSnapshots();
    const rechecks=get(OWN_PRICE_DROP_RECHECK_KEY,{})||{};
    const observedGroups=new Map(),previous=new Map();
    for(const x of items) {
      if(!isRegisteredOwnPost(x) || !x.verified || !x.server || !['8','9','10'].includes(x.key) ||
         !Number.isFinite(x.unitPrice) || x.unitPrice<=0)continue;
      const k=serverKey(x.server)+'|'+x.key;
      if(!observedGroups.has(k))observedGroups.set(k,{server:x.server,level:x.key,rows:new Map()});
      const row=observedGroups.get(k);
      row.rows.set(x.registrationNumber,Math.round(x.unitPrice));
      if(!previous.has(k))previous.set(k,ownReferenceFor(x.server,x.key));
      // ID별 이력은 계속 남기되, 자동 기준 계산에는 최신 검사 그룹만 사용한다.
      posts[x.registrationNumber]={server:x.server,serverKey:serverKey(x.server),
        level:x.key,price:Math.round(x.unitPrice),seenAt:now};
    }
    const drops=new Set(),changes=[];
    for(const [k,g] of observedGroups){
      const values=[...g.rows.values()];
      const price=Math.max(...values);
      const old=previous.get(k);
      const oldSnapshot=snapshots[k];
      // 지난 검사에서만 확인된 다른 글의 매입가는 계산에서 제외한다.
      const unobserved=Object.entries(posts).filter(([id,p])=>
        !g.rows.has(id) && settings.myBuyIds.includes(id) && p?.serverKey===serverKey(g.server) &&
        p?.level===g.level && now-(Number(p.seenAt)||0)<=OWN_REFERENCE_TTL).length;
      // 다른 탭의 더 늦은 관측을 과거 검사로 덮어쓰지 않는다.
      if((Number(snapshots[k]?.scannedAt)||0)>now)continue;
      snapshots[k]={server:g.server,serverKey:serverKey(g.server),level:g.level,
        price,posts:values.length,scannedAt:now,unobserved,
        partial:coverage.complete===false,
        ids:[...g.rows.keys()].slice(0,100)};
      if(old && old.price!==price){
        const lowered=price<old.price;
        if(lowered){
          drops.add(k);
          const earlier=rechecks[k];
          rechecks[k]={from:Math.max(old.price,
            Number(earlier?.to)===old.price&&now-(Number(earlier?.at)||0)<OWN_PRICE_DROP_RECHECK_TTL
              ?Number(earlier.from)||0:0),to:price,at:now};
        }else delete rechecks[k];
        changes.push({server:g.server,level:g.level,oldPrice:old.price,newPrice:price,
          lowered,observed:values.length,unobserved});
        journalAlert(lowered?'내 매입가 인하 감지':'내 매입가 인상 감지',
          'own-basis:'+k,{level:g.level,price,server:g.server,
            reason:won(old.price)+' → '+won(price)+' / 이번 검사 내 글 '+values.length+
              '건, 과거에만 확인한 글 '+unobserved+'건 (현재가 미확인)'});
      }else if(!old && Number(oldSnapshot?.price)>price &&
          now-Number(oldSnapshot.scannedAt)>OWN_REFERENCE_TTL &&
          now-Number(oldSnapshot.scannedAt)<=30*86400000 &&
          Number(oldSnapshot.scannedAt)<=now) {
        // 재시작 뒤 15분 TTL이 지났다면 과거 가격은 새 매입 기준으로 사용하지 않는다.
        // 단, 옛 금액에 계속 재등록하는 경쟁자를 반복 알리지 않도록 차단 이력에만 활용.
        changes.push({server:g.server,level:g.level,oldPrice:Number(oldSnapshot.price),
          newPrice:price,lowered:true,staleHistory:true,observed:values.length,unobserved});
        journalAlert('지난 내 가격 대비 인하 · 기존 경쟁가 보호','own-basis-history:'+k,
          {server:g.server,level:g.level,price,
            reason:'지난 관측 '+won(Number(oldSnapshot.price))+' → 현재 확인 '+won(price)+
              ' / 만료된 이전 가격을 현재 기준으로 추정하지 않음'});
      }
    }
    // 지난 서버의 관측값은 짧게 보관하되 15분 경과 시 기준가로 사용하지 않는다.
    for(const [id,p] of Object.entries(posts))
      if(!p || !settings.myBuyIds.includes(id) || now-(Number(p.seenAt)||0)>30*86400000)delete posts[id];
    for(const [k,p] of Object.entries(snapshots))
      if(!p || now-(Number(p.scannedAt)||0)>30*86400000)delete snapshots[k];
    for(const [k,p] of Object.entries(rechecks))
      if(!p || now-(Number(p.at)||0)>OWN_PRICE_DROP_RECHECK_TTL)delete rechecks[k];
    put(ownCacheKey(),posts);
    put(OWN_GROUP_SNAPSHOT_KEY,snapshots);
    put(OWN_PRICE_DROP_RECHECK_KEY,rechecks);
    updateOwnReferenceStatus();
    return {drops,changes};
  }
  function buyThresholdFor(item) {
    const manual=Number(settings.buyMin?.[item.key])||0;
    if(settings.autoBuyPriceByServer) {
      const own=ownReferenceFor(item.server,item.key);
      if(own)return {value:own.price,source:'자동 · 내 구매글',ownPosts:own.posts,server:item.server};
      // 기존 결함: 내 매입가를 관측하지 못한 조합이 9,100원 등 낮은 수동값으로
      // 전환되어 경쟁글을 오알림했다. 자동 모드에서는 확인 전까지 신규 가격 알림을 보류.
      if(!settings.autoFallbackWhenMissingOwnPrice)
        return {value:0,source:'내 매입가 미관측 · 신규 구매 알림 보류',ownPosts:0,server:item.server||'서버 미확인',unverified:true};
    }
    return {value:manual,source:settings.autoBuyPriceByServer?'선택된 수동 대체':'수동',ownPosts:0,server:item.server||'서버 미확인'};
  }
  function updateOwnReferenceStatus() {
    if(!overlay)return;
    const el=overlay.getElementById('own-buy-reference-status');
    const tableBody=overlay.getElementById('own-price-table-body');
    const tableWrap=overlay.getElementById('own-price-table-wrap');
    const meta=overlay.getElementById('own-price-meta');
    if(!el)return;
    const scanProof=overlay.getElementById('own-price-scan-proof');
    const probes=Array.isArray(runtime.ownProbes)?runtime.ownProbes:[];
    if(scanProof){
      const byLevel=['8','9','10'].map(level=>{
        const p=probes.filter(x=>x.level===level);
        const ok=p.filter(x=>x.status==='가격 확인').length;
        const failed=p.filter(x=>x.status!=='가격 확인');
        const notes=[...new Set(failed.map(x=>x.status))].slice(0,2).join(', ');
        return level+'레벨: 목록에서 내 번호 '+p.length+'건 / 가격 확인 '+ok+'건'+(failed.length?' / 미확인 '+failed.length+'건 ('+notes+')':'');
      });
      const a=runtime.own8Audit;
      const eightDiag=a ? '  |  8레벨 원본 검사: 목록 번호 '+a.all+'건 중 8레벨 '+a.eight+'건 · 내 번호 '+a.ownEight+'건 · 레벨 불확실 '+a.unknown+'건' : '';
      const unknown=probes.filter(x=>!['8','9','10'].includes(String(x.level))).length;
      scanProof.textContent='최근 실제 목록 검사 · '+byLevel.join('  |  ')+eightDiag+(unknown?'  |  레벨 분류 실패 '+unknown+'건':'')+(probes.length?'':'  · 아직 구매목록의 내 번호 관측 없음');
    }
    if(!settings.autoBuyPriceByServer){
      el.textContent='수동 기준 사용 중 · 자동 비교를 켜면 최근 관측된 내 등록번호 매입가를 서버별로 적용합니다.';
      if(tableWrap)tableWrap.hidden=true;
      if(meta)meta.textContent='';
      return;
    }
    const snapshots=readOwnGroupSnapshots(),now=Date.now(),groups=new Map(),staleGroups=new Map();
    for(const [k,p] of Object.entries(snapshots)) {
      if(!p?.serverKey||!['8','9','10'].includes(p.level))continue;
      if(now-(Number(p.scannedAt)||0)<=OWN_REFERENCE_TTL){
        groups.set(k,{...p,seenAt:p.scannedAt});
      }else{
        staleGroups.set(k,{...p,seenAt:p.scannedAt});
      }
    }
    const rows=new Map();
    let newest=0;
    for(const p of groups.values()) {
      if(!rows.has(p.serverKey))rows.set(p.serverKey,{name:p.server,levels:{}});
      rows.get(p.serverKey).levels[p.level]=p.price;
      newest=Math.max(newest,Number(p.seenAt)||0);
    }
    for(const p of staleGroups.values())if(!rows.has(p.serverKey))rows.set(p.serverKey,{name:p.server,levels:{}});
    el.textContent=groups.size
      ?'자동 기준: 각 서버·레벨의 마지막 실제 관측 검사 '+new Set([...groups.values()].map(p=>p.serverKey)).size+'개 서버 · '+groups.size+'개 조합 (미관측 과거값은 최고가에 합산하지 않음)'
      :'최근 15분 안에 내 구매가를 확인하지 못함 · '+(settings.autoFallbackWhenMissingOwnPrice?'수동 대체':settings.staleOwnPriceHeadsUp?'확정 알림 보류 / 신규 매물 잠정 안내':'신규 구매 알림 보류');
    if(meta) meta.textContent=groups.size
      ?'최근 확인 '+new Date(newest).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'})+' · 동일 서버/레벨에서 이번 검사에 실제 보인 내 글 중 최고가 · 안 보인 다른 글의 현재가는 확인 불가 · 15분 경과 시 보류'
      :'내 글이 조회 범위 밖이거나, 등록번호·서버·레벨·개당 가격 판독에 실패했을 수 있습니다. 아래 진단을 확인하세요.';
    if(meta && settings.ownBuyUrl){const s=get('own_buy_scan_status_v2879',{});meta.textContent+=' · 내 구매 검색 별도 조회: '+(s.status||'다음 검사 대기');}
    if(tableWrap)tableWrap.hidden=!rows.size;
    if(!tableBody)return;
    const signature=[...rows.entries()].sort(([a],[b])=>a.localeCompare(b,'ko')).map(([k,r])=>[k,r.name,...['8','9','10'].map(level=>r.levels[level]||('stale:'+String(staleGroups.get(k+'|'+level)?.price||0)))].join('|')).join(';')+'|'+settings.autoFallbackWhenMissingOwnPrice;
    if(tableBody.dataset.signature===signature)return;
    tableBody.dataset.signature=signature;
    tableBody.replaceChildren();
    for(const [,r] of [...rows.entries()].sort((a,b)=>a[1].name.localeCompare(b[1].name,'ko'))) {
      const tr=document.createElement('tr');
      const name=document.createElement('td');name.textContent=r.name;tr.appendChild(name);
      for(const lev of ['8','9','10']){
        const td=document.createElement('td');const price=r.levels[lev];
        const old=staleGroups.get(r.name?serverKey(r.name)+'|'+lev:'');
        td.textContent=Number.isFinite(price)?Number(price).toLocaleString('ko-KR'):
          old?'지난 '+Number(old.price).toLocaleString('ko-KR')+' ('+Math.max(1,Math.floor((now-Number(old.scannedAt))/60000))+'분 전)':'미확인';
        if(price){td.className='observed-price';const snapshot=groups.get(serverKey(r.name)+'|'+lev);td.title='마지막 실제 조회에서 내 글 '+(snapshot?.posts||0)+'건 중 최고가'+(snapshot?.unobserved?' / 다른 과거 관측 글 '+snapshot.unobserved+'건은 이번 조회에 없어 제외':'')+(snapshot?.partial?' / 조회 일부만 완료':'');}
        else {td.className='empty-price';td.title=old?'이전 관측 가격 · 최신 기준 미사용 · '+new Date(old.scannedAt).toLocaleString('ko-KR')+' 마지막 확인':'내 구매가 미확인 · 자동 모드에서 신규 구매 알림 보류';}
        tr.appendChild(td);
      }
      tableBody.appendChild(tr);
    }
  }

  function registrationNumberOf(block) {
    // 하나의 카드/행 안에서 16자리 data-tid 값을 하나만 확인한 경우에만 식별한다.
    const values=new Set();
    const nodes=[block,...block.querySelectorAll('[data-tid]')];
    for(const el of nodes) {
      const value=String(el.getAttribute('data-tid')||'').trim();
      if(/^20\d{14}$/.test(value)) values.add(value);
    }
    return values.size===1 ? [...values][0] : '';
  }

  // 8레벨이 0건으로 보이는 원인을 단계별로 진단한다.
  // 가격 파서가 실패해도 원본 data-tid와 제목 레벨 여부는 독립적으로 보고한다.
  function auditOwn8Data(doc) {
    const rows = new Map();
    if (!doc?.querySelectorAll) return {all:0,eight:0,ownEight:0,missingFromSaved:0,unknown:0,samples:[]};
    for (const el of doc.querySelectorAll('[data-tid]')) {
      const id=String(el.getAttribute('data-tid')||'').trim();
      if (!/^20\d{14}$/.test(id) || rows.has(id))continue;
      let node=el, best='', bestTitle='';
      for(let i=0;node && i<9;i++,node=node.parentElement){
        // 여러 매물 번호를 포함한 상위 영역으로 올라가지 않음
        const ids=new Set([node,...node.querySelectorAll('[data-tid]')].map(x=>x.getAttribute?.('data-tid')).filter(x=>/^20\d{14}$/.test(x||'')));
        if(ids.size>1)break;
        const t=clean(node.textContent||'');
        if(t.length>=5 && t.length<=1000){
          const anchors=[...node.querySelectorAll('a')];
          const title=selectTitle(node,anchors,t);
          if(!best || (identifyGem(title,t) && !identifyGem(bestTitle,best))){best=t;bestTitle=title;}
        }
      }
      const level=identifyGem(bestTitle,best);
      const looksEight=!level && /(?:^|\D)8\s*(?:레벨|렙|겁|작)/.test(bestTitle||best);
      rows.set(id,{id,level:level||'',looksEight,owned:settings.myBuyIds.includes(id),inBundle:BUNDLED_OWN_IDS.includes(id),title:String(bestTitle||best).slice(0,90)});
    }
    const all=[...rows.values()];
    const eight=all.filter(x=>x.level==='8');
    const unsure=all.filter(x=>x.looksEight);
    return {all:all.length,eight:eight.length,ownEight:eight.filter(x=>x.owned).length,
      missingFromSaved:eight.filter(x=>x.inBundle&&!x.owned).length,unknown:unsure.length,
      samples:[...eight.filter(x=>x.owned),...eight.filter(x=>!x.owned),...unsure].slice(0,8)};
  }
  function combineOwn8Audit(reads) {
    const samples=new Map();let all=0,eight=0,ownEight=0,missingFromSaved=0,unknown=0;
    for(const item of reads){if(!item)continue;all+=item.all||0;eight+=item.eight||0;ownEight+=item.ownEight||0;
      missingFromSaved+=item.missingFromSaved||0;unknown+=item.unknown||0;
      for(const x of item.samples||[])samples.set(x.id,x);
    }
    return {all,eight,ownEight,missingFromSaved,unknown,samples:[...samples.values()].slice(0,10)};
  }

  function mergeSamePageAudit(a,b) {
    const union=combineOwn8Audit([a,b]);
    // 하나의 1페이지에 대해 서버 응답과 화면을 동시에 읽으므로 이중으로 세지 않음.
    for(const field of ['all','eight','ownEight','missingFromSaved','unknown'])
      union[field]=Math.max(Number(a?.[field])||0,Number(b?.[field])||0);
    return union;
  }

  // v2.8.4.3: 현재 목록이 실제로 보여주는 data-tid를 직접 읽는다.
  // 기존 candidateRows()가 글 행을 놓쳐도 내 등록번호의 매입가 수집은 독립적으로 시도한다.
  function directOwnIdRows(doc, listUrl) {
    const items=[], probes=[], seen=new Set();
    if(!doc?.querySelectorAll || inferSide(listUrl)!=='buy') return {items,probes};
    const ownSet=new Set(settings.myBuyIds);
    for(const tag of doc.querySelectorAll('[data-tid]')) {
      const id=String(tag.getAttribute('data-tid')||'').trim();
      if(!/^20\d{14}$/.test(id) || !ownSet.has(id) || seen.has(id))continue;
      seen.add(id);
      let best=null, bestScore=-1, node=tag;
      // 하나의 data-tid에 속한 카드/행만 사용. 여러 글을 감싼 상위 컨테이너는 금지한다.
      for(let depth=0;node && depth<9;depth++,node=node.parentElement) {
        const tids=new Set([node,...node.querySelectorAll('[data-tid]')]
          .map(x=>String(x.getAttribute?.('data-tid')||'').trim()).filter(x=>/^20\d{14}$/.test(x)));
        if(tids.size>1)break;
        const text=clean(node.textContent||'');
        if(text.length<5 || text.length>1300)continue;
        const hasGem=/(?:8|9|10)\s*(?:렙|레벨|겁|작)|겁화|작열/.test(text);
        if(!hasGem)continue;
        const hasPrice=/\d[\d,]*\s*원/.test(text);
        const hasServer=!!serverOf(node,text);
        const score=(hasPrice?3:0)+(hasServer?2:0)+(node.matches?.('tr,li,article')?1:0);
        if(score>bestScore || (score===bestScore && best && text.length<clean(best.textContent).length)) {
          best=node;bestScore=score;
        }
      }
      if(!best) {probes.push({id,server:'',level:'미확인',status:'data-tid 발견 · 매물 행 경계 미확인'});continue;}
      const text=clean(best.textContent||'');
      const anchors=[...best.querySelectorAll('a')];
      const title=selectTitle(best,anchors,text);
      const server=serverOf(best,text);
      const level=identifyGem(title,text)||identifyGem('',text);
      const probe={id,server,level:level||'레벨 판독 실패',status:'data-tid 직접 발견'};
      probes.push(probe);
      if(!level || !server) {probe.status=(!level?'레벨':'서버')+' 판독 실패 · 직접 조회';continue;}
      if(excludeReason(server,title,text)){probe.status='제외 서버 또는 문구';continue;}
      const qty=quantityOf(title,text,level,best);
      const alertQty=alertQuantityOf(title,text,best,qty);
      const money=priceOf(best,qty);
      // 단위가 명시된 경우만 가격 확정. 총액/수량 애매한 글의 숫자를 억지로 나누지 않는다.
      if(!money.verified || !Number.isFinite(money.unitPrice) || money.unitPrice<=0){
        probe.status='번호 인식 · 가격 미확인 ('+money.source+')';continue;
      }
      probe.status='가격 확인 · data-tid 직접 조회';
      items.push({id:hash(listUrl)+'|tid:'+id,registrationNumber:id,postedAt:timeFromListRow(best),
        key:level,title,badge:badgeOf(best),server,sellerKey:'',sellerName:'미확인',qty,
        alertQty:alertQty?.n??null,alertQtyKind:alertQty?.kind??null,
        unitPrice:money.unitPrice,totalPrice:money.totalPrice,url:listUrl,
        source:'data-tid 직접 조회 · '+money.source,verified:true});
    }
    return {items,probes};
  }

  // 서버 응답과 실제 열린 구매목록의 관측을 합친다. 같은 등록번호는 한 번만 남긴다.
  function mergeBuyPageRead(fetched,live) {
    const joined=new Map();
    const key=x=>x.registrationNumber?'tid:'+x.registrationNumber:x.id;
    for(const x of live.items||[])joined.set(key(x),x);
    for(const x of fetched.items||[]){
      const prev=joined.get(key(x));
      // 서버 응답이 정상 가격을 읽었다면 최근 응답을 우선. 파싱에 실패한 경우에는 현재 화면의 검증값을 사용.
      if(!prev || x.verified || !prev.verified)joined.set(key(x),x);
    }
    const probes=new Map();
    for(const p of [...(live.ownProbes||[]),...(fetched.ownProbes||[])]){
      const prev=probes.get(p.id);
      if(!prev || /가격 확인/.test(p.status||'') || !/가격 확인/.test(prev.status||''))probes.set(p.id,p);
    }
    const uncertain=new Map();
    for(const x of [...(live.uncertain||[]),...(fetched.uncertain||[])]){
      const key=x.registrationNumber?'tid:'+x.registrationNumber:x.id;
      if(!joined.has(key))uncertain.set(key,x);
    }
    return {items:[...joined.values()],uncertain:[...uncertain.values()],ownProbes:[...probes.values()],
      own8Audit:mergeSamePageAudit(fetched.own8Audit,live.own8Audit),
      candidates:Math.max(fetched.candidates||0,live.candidates||0),
      skipped:[...(fetched.skipped||[]),...(live.skipped||[])].slice(0,250),
      auditSkipped:[...(fetched.auditSkipped||[]),...(live.auditSkipped||[])]};
  }
  const hash = (s) => {let h=2166136261; for (let i=0;i<s.length;i++) h=Math.imul(h ^ s.charCodeAt(i), 16777619);return (h>>>0).toString(36);};
  const isAllowedUrl = (str) => {
    try {const u = new URL(str); return u.protocol === 'https:' && ['www.itemmania.com','itemmania.com'].includes(u.hostname);}
    catch {return false;}
  };
  function urlKey(url) {const u = new URL(url);u.hash='';return u.href;}
  // 구매/판매 구분은 매물 문구를 추측하지 않고 저장한 두 목록 URL의 종류를 따른다.
  function inferSide(url) {
    try {
      const u=new URL(url), path=u.pathname.toLowerCase();
      if(/(?:^|\/)(?:sell|selling|sales)(?:\/|\.|$)/.test(path)) return 'sell';
      if(/(?:^|\/)(?:buy|buying|purchase)(?:\/|\.|$)/.test(path)) return 'buy';
      for(const [k,v] of u.searchParams) {
        if(!/(?:type|mode|category|trade|sellbuy|tab|section)/i.test(k)) continue;
        if(/^(?:sell|sale|selling|s|1)$/i.test(v)) return 'sell';
        if(/^(?:buy|buying|purchase|b|2)$/i.test(v)) return 'buy';
      }
    } catch {}
    return null;
  }
  function saveSettingsVerified() {
    try {
      put('settings',settings);
      const saved=get('settings',null);
      if(!saved || saved.sellUrl!==settings.sellUrl || saved.buyUrl!==settings.buyUrl) throw new Error('저장값 확인 불가');
      return true;
    } catch(e) {console.error('[IM EASY] 설정 저장 실패',e);return false;}
  }
  function updateUi() {
    if (!overlay) return;
    const shortClock = ms => ms ? new Date(ms).toLocaleTimeString('ko-KR',{hour12:false,hour:'2-digit',minute:'2-digit',second:'2-digit'}) : '—';
    const left = runtime.nextReloadAt ? Math.max(0,Math.ceil((runtime.nextReloadAt-Date.now())/1000))+'초' : runtime.reloadStatus;
    const observed=lastObservedScan(settings.buyEnabled&&settings.buyUrl?'buy':'sell');
    const observedAt=Number(observed?.at)||0;
    const observedAge=observedAt?Date.now()-observedAt:Infinity;
    const readClock=observedAt?shortClock(observedAt)+(observed.complete?'':' (부분)')+
      (observedAge>180000?' ⚠️':''):'—';
    pill.textContent = '💎 검사 '+readClock+' · ↻ '+left;
    for (const side of ['sell','buy']) {
      const label = overlay.getElementById('im-easy-status-'+side);
      if (label) label.textContent = runtime[side];
    }
    const tg=overlay.getElementById('im-easy-telegram-status');
    if(tg) tg.textContent=runtime.telegramStatus;
    const digest=overlay.getElementById('tg-digest-state');
    if(digest)digest.textContent='일반 대기 '+digestPending()+'건 · 동일가 하락 1시간 대기 '+equalDropPending()+'건'+
      (equalDropNextDue()?' (발송 예정 '+new Date(equalDropNextDue()).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'})+')':'');
    updateOwnReferenceStatus();
    renderMarket();
    const watched=overlay.getElementById('im-easy-watched-status');
    if(watched) watched.textContent=runtime.watchedTitlesStatus||'배지 추적: 최초 관측 대기';
    for(const side of ['sell','buy']) { const h=overlay.getElementById('im-easy-health-'+side); if(h) h.textContent=runtime.health[side]; }
    const status=overlay.getElementById('im-easy-auto-status');
    const due=(when)=>when?Math.max(0,Math.ceil((when-Date.now())/1000))+'초':'—';
    if(status) status.textContent='백그라운드 검사: '+(runtime.busy?'진행 중':due(runtime.nextPollAt)+' 후')+' · 현재 목록 새로고침: '+(runtime.nextReloadAt?due(runtime.nextReloadAt)+' 후'+(runtime.reloadStatus.includes('연기')?' ('+runtime.reloadStatus+')':''):runtime.reloadStatus)+' · 마지막 GET 화면 갱신: '+shortClock(runtime.lastReloadAt);
    const setText=(id,value)=>{const node=overlay.getElementById(id);if(node)node.textContent=value;};
    setText('ui-last-poll',readClock);
    setText('ui-next-poll',runtime.busy?'검사 중':due(runtime.nextPollAt));
    setText('ui-next-reload',runtime.nextReloadAt?due(runtime.nextReloadAt):(settings.autoReloadEnabled?runtime.reloadStatus:'꺼짐'));
    setText('ui-tg-state',!settings.telegramEnabled?'꺼짐':isRestartQuiet()?
      '재시작 초기 알림 보호 · 전날 알림 제외':(settings.telegramToken&&settings.telegramChatId?'설정됨':'연결 확인 필요'));
    setText('ui-watch-label',runtime.busy?'검사 중':(settings.sellEnabled||settings.buyEnabled?'감시 대기 / 진행':'감시 꺼짐'));
    const statusChip=overlay.getElementById('ui-watch-state');if(statusChip)statusChip.dataset.state=runtime.busy?'checking':((settings.sellEnabled||settings.buyEnabled)?'enabled':'off');
  }

  function parseMoney(t, allowBare=false) {
    const s = clean(t); const all = [];
    for(const m of s.matchAll(/(\d+(?:\.\d+)?)\s*만\s*원?/g)) all.push(Math.round(Number(m[1])*10000));
    for(const m of s.matchAll(/(\d{1,3}(?:,\d{3})+|\d{4,9})\s*원/g)) all.push(Number(m[1].replace(/,/g,'')));
    if(allowBare && !all.length) for(const m of s.matchAll(/(?:^|[^\d])(\d{1,3}(?:,\d{3})+|\d{4,9})(?=$|[^\d])/g)) all.push(Number(m[1].replace(/,/g,'')));
    return [...new Set(all)].filter(n=>Number.isFinite(n)&&n>=1000&&n<=100000000);
  }
  // 겁화·작열은 구분하지 않고 같은 레벨에 동일한 가격 기준 적용.
  // 다른 레벨이 섞인 묶음 판매는 가격 계산이 불명확하므로 제외.
  function identifyGem(title, rowText) {
    const s = clean(title || rowText).replace(/(?<!\d)(8|9|10)\s*[+＋]\s*(?=(?:렙|레벨|겁|작|lv\.?))/giu,'$1 ');
    // 겁작은 같은 레벨의 겁화·작열 통합 구매글. 레벨이 둘 이상이면 보수적으로 제외.
    // "8~10레벨"은 10레벨 단일 품목이 아닌 혼합 구매글이므로 확정하지 않는다.
    if (/(?:^|\D)(8|9|10)\s*[~～\-–]\s*(8|9|10)\s*(?:렙|레벨|겁|작)/u.test(s))return null;
    if (!/(?:보석|겁화|작열|겁작|(?:겁|작)\s*\d{1,2}\s*(?:개|알)?|\d\s*겁|\d\s*작|\blv\b)/i.test(s)) return null;
    const levels = new Set();
    for (const m of s.matchAll(/(?:^|\D)(8|9|10)\s*(?:렙|레벨|겁(?:화)?|작(?:열)?|lv\.?)/gi)) levels.add(m[1]);
    for (const m of s.matchAll(/(?:겁화|작열|겁작|lv\.?)\s*(8|9|10)\s*(?:렙|레벨)?/gi)) levels.add(m[1]);
    return levels.size===1 ? [...levels][0] : null;
  }
  // 판매글의 '겁3작4', '겁화 3개 작열 4개', '3겁4작'은 보석 7개 묶음일 수 있다.
  // 제목에 나타나는 개수는 사이트의 '거래수량 1개(1묶음)'와 별개로 보관한다.
  // 다른 레벨이 섞인 글은 identifyGem에서 이미 제외한다.
  // v2.8.9.9: 제목의 '9겁 9작 10개'는 9레벨 겁화/작열을 의미한다.
  // 이전 정규식은 숫자 경계를 확인하지 않아 '겁9작10' 부분만 잘라 19개로 오인했다.
  // 레벨 접두 표기와 보석 구성 수량을 혼동하지 않는다.
  function sellGemBundleParts(title,level){
    const lev=String(level);
    if(!['8','9','10'].includes(lev))return null;
    const raw=titleOnly(title).normalize('NFKC')
      .replace(/겁화/gu,'겁').replace(/작열/gu,'작');
    // '9겁', '9작'처럼 확인된 레벨과 동일한 숫자가 종류 앞에 있으면
    // 그 숫자는 보석 개수의 증거가 아니다. 겁3작4 같은 분명한 구성과 구별.
    // 접두 레벨과 구성 수량이 섞인 글도 오탐보다 보류를 우선한다.
    const numberedLevelKinds=[...raw.matchAll(/(?<!\d)(8|9|10)\s*(?:겁|작)/gu)];
    if(numberedLevelKinds.some(m=>m[1]===lev))return null;
    const compact=raw.replace(/\s|[,+＋·ㆍ/&]|(?:그리고|및|와|과)|\b(?:and)\b/giu,'');
    // (겁3작4 / 겁3개작4개 / 3겁4작) 네 가지 순서만 인정한다.
    // 문자열 중간에서 겹쳐 읽지 않도록 숫자 경계 검사 필수.
    if((compact.match(/겁/gu)||[]).length!==1 ||
       (compact.match(/작/gu)||[]).length!==1)return null;
    const formats=[
      {re:/(?<!\d)겁(\d{1,2})(?:개|알)?작(\d{1,2})(?:개|알)?(?!\d)/u,order:'gj'},
      {re:/(?<!\d)작(\d{1,2})(?:개|알)?겁(\d{1,2})(?:개|알)?(?!\d)/u,order:'jg'},
      {re:/(?<!\d)(\d{1,2})겁(?:개|알)?(\d{1,2})작(?:개|알)?(?!\d)/u,order:'gj'},
      {re:/(?<!\d)(\d{1,2})작(?:개|알)?(\d{1,2})겁(?:개|알)?(?!\d)/u,order:'jg'}
    ];
    let gup=0,jak=0,matched=false;
    for(const {re,order} of formats){
      const m=compact.match(re);
      if(!m)continue;
      const one=Number(m[1]),two=Number(m[2]);
      gup=order==='gj'?one:two;
      jak=order==='gj'?two:one;
      matched=true;break;
    }
    if(!matched || !Number.isInteger(gup) || !Number.isInteger(jak) ||
       gup<1 || jak<1 || gup>30 || jak>30 || gup+jak>60)return null;
    return {gup,jak,total:gup+jak};
  }
  function sellRowShowsOneBundle(block){
    if(!block)return false;
    for(const attr of ['data-quantity','data-qty','data-trade-quantity','data-count'])
      if(String(block.getAttribute?.(attr)||'')==='1')return true;
    for(const node of block.querySelectorAll('*')){
      if(node.children?.length || node.closest?.('a,[class*="title" i],[class*="subject" i]'))continue;
      if(/^1\s*개$/u.test(clean(node.textContent||'')))return true;
    }
    return false;
  }
  // 2.8.9.8: '[수량:1]'은 아이템매니아 게시글의 거래 단위/판매자 설명일 뿐,
  // '겁1작1' 보석 2개의 *합계금액*이라는 증거가 아니다.
  // 묶음 총액으로 실제 가격을 나누기 전, 구성·금액이 묶음 판매와 일관되는지 검사.
  // '겁3작4' 700,000원 같은 고액 3개 이상 묶음은 기존 추정 감지를 보존한다.
  function sellBundleEstimateIsPlausible(title,parts,listedPrice,limit){
    const t=titleOnly(title).normalize('NFKC');
    if(!parts || !Number.isFinite(listedPrice) || listedPrice<=0 || !Number.isFinite(limit) || limit<=0)return false;
    const explicit=/(?:일괄|묶음|통째|통판매|전부\s*판매|전체\s*판매|모두\s*판매|한\s*세트|세트\s*(?:판매|구성|거래))/u.test(t);
    // 판매자가 작성한 '[수량:1]'은 사이트가 검증한 '한 묶음' 표기가 아니다.
    const titleHasQtyLabel=/\[\s*(?:거래\s*)?수량\s*[:：]\s*\d{1,4}\s*(?:개)?\s*\]/u.test(t);
    if(titleHasQtyLabel && !explicit)return false;
    if(explicit)return true;
    // 묶음이라고 쓰지 않은 제목의 소량(2개)은 단품 재고 표기와 구분 불가.
    // 큰 묶음만 '추정'으로 허용하되, 화면의 단가 수준 가격은 절대 나누지 않는다.
    return parts.total>=3 && listedPrice>=Math.max(limit*2,300000);
  }
  function estimateSellBundlePrice(title,level,qty,money,alertQty=null,rowText=''){
    const parts=sellGemBundleParts(title,level);
    const listedPrice=Number(money?.unitPrice),limit=Number(settings.sellMax?.[level])||0;
    if(!parts || qty!==1 || money?.verified!==true ||
       !Number.isFinite(listedPrice)||listedPrice<=0||limit<=0)return null;
    // '1개~40개 / 130,000원(1개당)'은 한 세트 40개가 아니라
    // 보석을 1~40개 선택해 각 130,000원에 사는 글이다. 제목 개수로 나누면 안 된다.
    // 목록 파서가 범위를 못 읽어도 원문에서 직접 다시 차단한다.
    if(alertQty?.kind==='maximum' ||
       /\d[\d,]*\s*개\s*[~～\-–]\s*\d[\d,]*\s*개/u.test(clean(rowText)))return null;
    // 명시적인 개당 가격은 이미 단가다. 제목의 '겁화20개 작열20개'는
    // 보유 재고일 수 있으며 거래 단위 40개 묶음의 근거가 아니다.
    if(/개\s*당|단가/u.test(String(money.source||'')) ||
       /(?:1\s*개\s*당|개\s*당|단가)/u.test(clean(rowText)))return null;
    // 거래 단위가 실제 1개임이 증명되고, 해당 금액을 총액으로 확인했을 때만 환산.
    if(alertQty?.kind!=='actual' || Number(alertQty.n)!==1 ||
       money.source!=='총액 ÷ 거래수량 1')return null;
    if(!sellBundleEstimateIsPlausible(title,parts,listedPrice,limit))return null;
    const unitPrice=Math.round(listedPrice/parts.total);
    // 이미 단품 기준 이하로 표시된 매물을 다시 나누면 가짜 급매가 된다.
    // 표시 금액은 기준가보다 높지만 묶음 단가가 기준 이하로 내려올 때만 환산한다.
    // 기준가 대비 비정상적으로 싼 환산값은 단품 판매 오인 가능성이 높아 제외.
    if(listedPrice<=limit || unitPrice<Math.max(1000,limit*0.45) || unitPrice>limit ||
       !Number.isSafeInteger(unitPrice))return null;
    return {...parts,listedPrice:Math.round(listedPrice),unitPrice,
      note:'제목 기반 묶음 추정 · 판매 상세에서 구성 확인 필요'};
  }
  // v2.8.7.5: "1 ~ 50 레벨 겁작"의 숫자는 보석 레벨이 아니라 거래수량이
  // 제목에 섞인 것으로 *의심*한다. 실제 화면의 1개~50개 표시가 일치할 때만 대상.
  // 8~10레벨처럼 실제 혼합 레벨 구매글은 복구하지 않는다.
  function anomalousGemQtyTitle(title,rowText,alertQty){
    const t=titleOnly(title).normalize('NFKC');
    const m=t.match(/(?:^|[^\d])1\s*[~～\-–]\s*(\d{1,4})\s*(?:레벨|렙)\s*(?:겁화|작열|겁작|보석)/u);
    if(!m || alertQty?.kind!=='maximum')return null;
    const max=Number(m[1]);
    if(!Number.isSafeInteger(max)||max<8||max>9999||Number(alertQty.n)!==max)return null;
    // 목록에서 실제 "1개 ~ N개" 거래가능 수량을 확인한 경우에만 의미있는 이상 제목.
    const qtyExpression=new RegExp('(?:^|[^\\d])1\\s*개\\s*[~～\\-–]\\s*'+max+'\\s*개','u');
    if(!qtyExpression.test(clean(rowText)))return null;
    // 제목 안의 다른 명시적 8/9/10레벨이 있으면 임의 레벨 추정 금지.
    if(/(?:^|\D)(?:8|9|10)\s*(?:겁|작|레벨|렙|lv\.?)/iu.test(t))return null;
    return {max,reason:'제목 1~'+max+'레벨과 실제 거래수량 1~'+max+'개가 일치'};
  }
  function explicitGemLevelFromAttributes(block){
    const found=new Set();
    const nodes=[block,...block.querySelectorAll('[data-gem-level],[data-item-level],[class*="gem-level" i],[class*="item-level" i]')];
    for(const el of nodes){
      const attr=el.getAttribute?.('data-gem-level')||el.getAttribute?.('data-item-level')||'';
      if(/^(8|9|10)$/.test(clean(attr)))found.add(clean(attr));
      if(el!==block && /gem-level|item-level/i.test(String(el.className||''))){
        const t=clean(el.textContent||'');
        const m=t.match(/^(?:보석\s*)?(?:레벨\s*[:：]?\s*)?(8|9|10)\s*(?:레벨|렙)?$/u);
        if(m)found.add(m[1]);
      }
    }
    return found.size===1?[...found][0]:null;
  }
  function restoreAnomalousGemLevel(block,regId,server,url){
    // 근거 1: 해당 매물의 독립된 보석 레벨 속성.
    const structured=explicitGemLevelFromAttributes(block);
    if(structured)return {level:structured,proof:'품목 레벨 구조화 필드'};
    // 근거 2: 동일 등록번호를 과거 정상적으로 읽었고 서버까지 일치한 경우.
    if(!/^20\d{14}$/.test(regId||''))return null;
    const old=readTrackedBuy(url).posts?.[regId];
    if(old?.verified && ['8','9','10'].includes(String(old.level)) &&
       server && serverKey(old.server)===serverKey(server))
      return {level:String(old.level),proof:'동일 등록번호의 과거 확정 판독'};
    return null;
  }
  function estimateAnomalousGemLevel(item){
    // 시세 추정은 별도 알림에만 표기. 확정 레벨이나 시장 통계에 넣지 않음.
    if(!item?.server || !Number.isFinite(item.unitPrice)||item.unitPrice<=0)return null;
    const refs=[];
    const rows=runtime.market?.rows||[];
    const marketFresh=Date.now()-(runtime.market?.updatedAt||0)<3*60000;
    for(const level of ['8','9','10']){
      const market=marketFresh?rows.find(x=>serverKey(x.server)===serverKey(item.server)&&x.level===level):null;
      const own=ownReferenceFor(item.server,level);
      const value=market && Number(market.distinct)>=3 && Number(market.median)>0
        ?Number(market.median):own?.price;
      if(Number.isFinite(value)&&value>0)refs.push({level,value});
    }
    if(refs.length<2)return null;
    const ranked=refs.map(x=>({...x,diff:Math.abs(Math.log(item.unitPrice/x.value))}))
      .sort((a,b)=>a.diff-b.diff);
    // 가장 가까운 시세와 30% 이내, 차선 후보는 약 1.7배 이상 멀어야 추정 표시.
    if(ranked[0].diff>Math.log(1.3) || ranked[1].diff-ranked[0].diff<Math.log(1.7))return null;
    return {level:ranked[0].level,reference:ranked[0].value};
  }

  function quantityOf(title, blockText, level, block=null) {
    const titleText = clean(title);
    const rowText = clean(blockText);
    const valid = (n) => Number.isInteger(n) && n>=1 && n<=9995 ? n : null;

    // [수량: 2]는 아이템매니아의 실거래 수량으로 취급.
    // 예) [수량: 2] 10레벨 겁화 4개, 작열 4개 → 실제 거래 2개.
    const labelled = titleText.match(/\[\s*(?:거래\s*)?수량\s*[:：]\s*(\d{1,4})\s*(?:개)?\s*\]/i)
      || rowText.match(/\[\s*(?:거래\s*)?수량\s*[:：]\s*(\d{1,4})\s*(?:개)?\s*\]/i);
    if (labelled) return valid(Number(labelled[1]));

    // 실제 목록의 '2 개'처럼 제목과 분리된 거래 수량 영역을 우선한다.
    if (block) {
      for (const attr of ['data-quantity','data-qty','data-trade-quantity','data-count']) {
        const v=block.getAttribute(attr);
        if (/^\d{1,4}$/.test(v||'')) return valid(Number(v));
      }
      const nodes=block.querySelectorAll('[class*="quantity" i],[class*="qty" i],[class*="trade_count" i],[class*="item_count" i],[data-quantity],[data-qty]');
      for(const node of nodes) {
        if(node.closest('[class*="title" i],[class*="subject" i]')) continue;
        const t=clean(node.textContent);
        const m=t.match(/^(\d{1,4})\s*개(?:\s*[~～-]\s*[\d,]+\s*개?)?$/);
        if(m) return valid(Number(m[1]));
        const v=node.getAttribute('data-quantity')||node.getAttribute('data-qty');
        if(/^\d{1,4}$/.test(v||'')) return valid(Number(v));
      }
    }
    // 제목 전체가 아닌, 실제 거래 수량이라는 라벨이 붙은 별도 영역을 찾는다.
    const rowLabel=rowText.match(/(?:^|\s)(?:거래수량|판매수량|구매수량)\s*[:：]\s*(\d{1,4})\s*(?:개)?(?=\s|$)/i);
    if(rowLabel) return valid(Number(rowLabel[1]));

    // 혼합 제목에 등장하는 '겁화 4개, 작열 4개'는 상품 설명/보유량일 수 있다.
    // 실거래 수량을 검증하지 못하면 잘못된 급매 알림 대신 제외한다.
    const mixed=/(?:겁화|(?:^|\D)\d+\s*겁)/.test(titleText) && /(?:작열|(?:^|\D)\d+\s*작)/.test(titleText);
    if (mixed) return null;

    // 단일 종류 제목도 여러 개일 때에는 실제 거래 수량이 확실하지 않으므로 제외.
    // 명시적으로 1개인 단일 보석 글만 이전 동작을 유지.
    const single=new RegExp('(?:^|\\D)'+level+'\\s*(?:렙|레벨)?\\s*(?:겁(?:화)?|작(?:열)?)\\s*1\\s*개','i');
    if(single.test(titleText)) return 1;
    return null;
  }
  // 수량 기준 필터는 제목에 써놓은 보유량이 아니라 거래 가능한 수량으로 판정.
  // 실제 주문/거래 수량이 명시되면 최우선(예: [수량: 2] → 2개).
  // "1개 ~ 100개" 범위는 거래가능 *최대* 수량 100개를 쓴다.
  // 둘 다 없으면 기존 파서가 판독한 확정 거래수량을 사용한다.
  function alertQuantityOf(title, rowText, block, parsedQty) {
    const tt=clean(title),rt=clean(rowText);
    const valid=n=>Number.isInteger(n)&&n>=1&&n<=999999 ? n:null;
    const exact=tt.match(/\[\s*(?:거래\s*)?수량\s*[:：]\s*([\d,]+)\s*(?:개)?\s*\]/i)
      ||rt.match(/\[\s*(?:거래\s*)?수량\s*[:：]\s*([\d,]+)\s*(?:개)?\s*\]/i)
      ||rt.match(/(?:^|\s)(?:거래수량|판매수량|구매수량)\s*[:：]\s*([\d,]+)\s*(?:개)?(?=\s|$)/i);
    if(exact){const n=valid(Number(exact[1].replace(/,/g,'')));if(n)return {n,kind:'actual'};}
    if(block){
      for(const attr of ['data-trade-quantity','data-quantity','data-qty']) {
        const value=block.getAttribute(attr);
        if(value && /^[\d,]+$/.test(value)){
          const n=valid(Number(value.replace(/,/g,'')));if(n)return {n,kind:'actual'};
        }
      }
    }
    // 목록의 "1개 ~ 100개" 같은 거래 가능 범위는 제목의 8겁·8작 설명보다 신뢰도가 높음.
    const range=/([\d,]+)\s*(?:개)?\s*[~～\-–]\s*([\d,]+)\s*개/g;
    let ranges=[];
    if(block){
      for(const node of block.querySelectorAll('[class*="quantity" i],[class*="qty" i],[class*="count" i],[class*="amount" i]')) {
        if(node.closest('[class*="title" i],[class*="subject" i]'))continue;
        for(const m of clean(node.textContent).matchAll(range)) {
          const lo=valid(Number(m[1].replace(/,/g,''))),hi=valid(Number(m[2].replace(/,/g,'')));
          if(lo && hi && hi>=lo)ranges.push(hi);
        }
      }
    }
    if(!ranges.length)for(const m of rt.matchAll(range)){
      const lo=valid(Number(m[1].replace(/,/g,''))),hi=valid(Number(m[2].replace(/,/g,'')));
      if(lo&&hi&&hi>=lo)ranges.push(hi);
    }
    if(ranges.length)return {n:Math.max(...ranges),kind:'maximum'};
    const n=valid(Number(parsedQty));
    return n?{n,kind:'title'}:null;
  }
  function eligibleQty(item, side){
    // 판매글은 수량 제한 없음. 구매글만 최소 수량을 검사.
    if(side==='sell') return true;
    const n=Number(item?.alertQty);
    if(item?.alertQtyKind==='title') return false; // 제목 수량은 구매 가능 수량으로 미확인
    return item?.alertQty != null && Number.isFinite(n) && n >= Math.max(1,Math.floor(Number(settings.minAlertQty)||8));
  }
  function showQty(item){
    if(item?.sellBundle)return '보석 '+item.sellBundle.total+'개 묶음 (겁화 '+item.sellBundle.gup+
      '개 + 작열 '+item.sellBundle.jak+'개) · 판매 단위 1세트';
    const n=Number(item?.alertQty);
    return Number.isFinite(n)?(item.alertQtyKind==='maximum'?'거래가능 최대 ':item.alertQtyKind==='title'?'제목 참고 수량 ':'거래수량 ')+n+'개':'수량 미확인';
  }
  function titleExplicitUnitPrices(title) {
    // 제목의 '개당 110,000원'은 4개 거래라도 110,000원/개다.
    // 별도 판매 가격 칸으로 검증하기 전에는 제목 숫자를 총액으로 나누지 않는다.
    const text=clean(title).normalize('NFKC');
    const money='(\\d{1,3}(?:,\\d{3})+|\\d{4,9})';
    const rules=[
      new RegExp('(?:1\\s*)?개\\s*당\\s*[:：=]?\\s*'+money+'\\s*원','gu'),
      new RegExp('단가\\s*[:：=]?\\s*'+money+'\\s*원','gu'),
      new RegExp(money+'\\s*원\\s*(?:[(/·|\\[]\\s*)?(?:1\\s*)?개\\s*당','gu'),
      new RegExp(money+'\\s*원\\s*(?:[(/·|\\[]\\s*)?단가','gu')
    ];
    const values=new Set();
    for(const rule of rules)for(const m of text.matchAll(rule)){
      const n=Number(m[1].replace(/,/g,''));
      if(Number.isFinite(n)&&n>=1000&&n<=100000000)values.add(n);
    }
    return [...values];
  }
  function independentPriceText(el) {
    // 제목 링크와 제목 래퍼를 제거한 실제 목록의 가격 칸만 확인한다.
    // 부모 td에 제목+금액이 함께 있어도 제목의 금액을 가격 칸으로 오인하지 않는다.
    if(el.closest?.('[class*="title" i],[class*="subject" i]'))return '';
    const clone=el.cloneNode?.(true);
    if(!clone)return '';
    for(const node of clone.querySelectorAll('a,[class*="title" i],[class*="subject" i]'))node.remove();
    return clean(clone.textContent||'');
  }
  function priceOf(row, qty, title='') {
    // v2.8.4.6: 가격란에 여러 값(개당 가격/최소금액/총액)이 같이 있을 때
    // '개당' 주변의 정확한 금액만 선택한다. 행 전체의 가격 후보를 최대값 등으로 추측하지 않는다.
    const selectors='[class*="price" i], [id*="price" i], [class*="money" i], [class*="pay" i], [class*="cost" i]';
    const priceNodes=[...row.querySelectorAll(selectors)];
    const relevant=[...priceNodes];
    for(const el of row.querySelectorAll('td, th, span, strong, em')) {
      const t=clean(el.textContent);
      if(t.length<160 && /(?:가격|거래금액|구매금액|판매금액|단가|개당|1\s*개\s*당|금액)/.test(t)) relevant.push(el);
    }

    const titleUnits=titleExplicitUnitPrices(title);
    if(titleUnits.length>1)return {unitPrice:null,totalPrice:null,
      source:'제목의 개당 가격이 여러 개로 충돌',verified:false};
    const titleUnit=titleUnits[0]||null;
    const validUnit=(n)=>Number.isFinite(n) && n>=1000 && n<=100000000;
    const explicitUnitValues=new Set();
    // 9,600원 (1개당), 9,600원/개당, 개당 9,600원, 단가: 9,600원
    // 가격 뒤에 '(1개당)'이 붙는 실제 목록 형태를 가장 신뢰한다.
    function markExplicit(t) {
      const money='(\\d{1,3}(?:,\\d{3})+|\\d{4,9})';
      const rules=[
        new RegExp(money+'\\s*원\\s*[(/·|\\[]?\\s*(?:1\\s*개\\s*당|개당|단가)\\s*[)\\]]?','g'),
        new RegExp('(?:1\\s*개\\s*당|개당|단가)\\s*[:：=]?\\s*'+money+'\\s*원','g')
      ];
      for(const re of rules)for(const m of t.matchAll(re)){
        const n=Number(m[1].replace(/,/g,''));
        if(validUnit(n)) explicitUnitValues.add(n);
      }
    }
    const explicitNodes=[...new Set([...relevant,...row.querySelectorAll('td,th,[class*="unit" i],[class*="amount" i]')])];
    for(const el of explicitNodes) {
      const t=independentPriceText(el);
      if(t && t.length<=360)markExplicit(t);
    }
    // 컨테이너 내부에 값만 있고 자식 가격 태그가 없는 작은 카드도 처리.
    if(!explicitUnitValues.size && clean(row.textContent).length<=240) {
      const clone=row.cloneNode?.(true);
      if(clone){
        for(const el of clone.querySelectorAll('a,[class*="title" i],[class*="subject" i]'))el.remove();
        markExplicit(clean(clone.textContent));
      }
    }
    if(explicitUnitValues.size===1) {
      const unitPrice=[...explicitUnitValues][0];
      if(titleUnit && titleUnit!==unitPrice)return {unitPrice:null,totalPrice:null,
        source:'제목 개당가와 화면 단가 불일치',verified:false};
      return {unitPrice,totalPrice:Number.isInteger(qty)&&qty>0?unitPrice*qty:null,
        source:'개당 가격 직접 표기',verified:true};
    }
    if(explicitUnitValues.size>1) {
      return {unitPrice:null,totalPrice:null,
        source:'개당 가격 서로 다름: '+[...explicitUnitValues].slice(0,5).join(',')};
    }

    if(titleUnit) {
      const candidates=new Set();
      for(const el of [...new Set([...priceNodes,...row.querySelectorAll('td,th')])]){
        const t=independentPriceText(el);
        if(t && t.length<=200)for(const n of parseMoney(t,true))candidates.add(n);
      }
      const independent=[...candidates];
      if(independent.length===1 && (independent[0]===titleUnit ||
        (Number.isInteger(qty)&&qty>0&&independent[0]===titleUnit*qty)))
        return {unitPrice:titleUnit,totalPrice:Number.isInteger(qty)&&qty>0?titleUnit*qty:null,
          source:'제목 개당가와 화면 가격 교차 확인',verified:true};
      if(independent.length)return {unitPrice:null,totalPrice:null,
        source:'제목 개당가와 화면 가격 불일치·복수 가격',verified:false};
      return {unitPrice:titleUnit,totalPrice:null,
        source:'제목 개당가만 확인 · 화면 가격 검증 필요',verified:false};
    }

    // 개당 표기가 없는 매물은 기존처럼 보수적으로 검증한다.
    let unitCandidates=[];let totalCandidates=[];
    for(const el of relevant){
      const text=independentPriceText(el);
      if(text.length>130)continue;
      const matches=parseMoney(text,true);
      if(/(?:개당|1\s*개\s*당|단가)/.test(text))unitCandidates.push(...matches);
      else totalCandidates.push(...matches);
    }
    unitCandidates=[...new Set(unitCandidates)];
    if(unitCandidates.length===1)return {unitPrice:unitCandidates[0],totalPrice:Number.isInteger(qty)&&qty>0?unitCandidates[0]*qty:null,source:'개당 표기 검증',verified:true};
    if(unitCandidates.length>1)return {unitPrice:null,totalPrice:null,source:'단가 후보 다수: '+unitCandidates.slice(0,5).join(',')};
    if(!totalCandidates.length)totalCandidates=parseMoney(independentPriceText(row));
    totalCandidates=[...new Set(totalCandidates)].filter(n=>n>=1000&&n<=100000000);
    if(totalCandidates.length===1 && Number.isInteger(qty)&&qty>0)return {unitPrice:Math.round(totalCandidates[0]/qty),totalPrice:totalCandidates[0],source:'총액 ÷ 거래수량 '+qty,verified:true};
    if(totalCandidates.length===1)return {unitPrice:null,totalPrice:null,source:'총액인데 거래 수량 미확인'};
    if(totalCandidates.length>1)return {unitPrice:null,totalPrice:null,source:'가격 후보 다수: '+totalCandidates.slice(0,5).join(',')};
    return {unitPrice:null,totalPrice:null,source:'가격 인식 실패'};
  }
  function candidateRows(doc) {
    const rows=[],seen=new Set();
    const add=el=>{if(el&&!seen.has(el)){rows.push(el);seen.add(el);}};
    const hasGem=t=>/(?:겁화|작열|겁작|보석|(?:8|9|10)\s*(?:렙|레벨|겁|작|lv\.?)|lv\.?\s*(?:8|9|10))/i.test(t);
    const hasMoney=t=>/\d[\d,]*\s*원/.test(t);
    // 테이블은 행 기준. 한 카드의 제목/가격/수량을 서로 다른 글에서 섞지 않는다.
    for(const tr of doc.querySelectorAll('tr')) {
      if(tr.querySelectorAll('td').length>=2 && clean(tr.textContent).length<=1300 && hasGem(clean(tr.textContent)))add(tr);
    }
    // v2.8.7.6: 화면에 data-tid가 있어도 제목 링크의 가장 가까운 [class*=item]
    // 요소가 '제목만' 포함한 작은 박스일 수 있다. 반드시 하나의 등록번호를 가진
    // 행/카드에서 가격과 제목을 함께 확인한 뒤 선택한다.
    for(const tag of doc.querySelectorAll('[data-tid]')){
      const tid=String(tag.getAttribute('data-tid')||'').trim();
      if(!/^20\d{14}$/.test(tid))continue;
      let node=tag,best=null,bestScore=-1;
      for(let depth=0;node&&depth<10;node=node.parentElement,depth++){
        if(node===doc.body || node===doc.documentElement)break;
        const txt=clean(node.textContent||'');
        if(txt.length>1500)break;
        const tids=new Set([node,...node.querySelectorAll('[data-tid]')]
          .map(x=>String(x.getAttribute?.('data-tid')||'').trim()).filter(v=>/^20\d{14}$/.test(v)));
        if(tids.size>1)break;
        if(!hasGem(txt)||!hasMoney(txt))continue;
        // 서버/수량을 함께 포함한 카드를 우선한다. 단, 배지는 제목/가격보다
        // 바깥쪽에 표시될 수 있으므로 현재 요소에 배지가 없다고 탐색을 끝내지 않는다.
        const server=serverOf(node,txt);
        const hasQty=/\d[\d,]*\s*개\s*[~～\-–]/.test(txt)||/\[\s*수량\s*[:：]/.test(txt);
        const badge=badgeOf(node);
        const score=(server?8:0)+(hasQty?4:0)+(badge?12:0)+
          (node.matches?.('tr,li,article,[class*="list_row" i],[class*="goods" i]')?2:0)-Math.min(3,txt.length/450);
        if(score>bestScore){best=node;bestScore=score;}
        // 해당 매물의 배지까지 확보했을 때만 확정한다. 여러 등록번호의 부모는 위에서 차단.
        if(server&&hasQty&&badge)break;
      }
      if(best && !best.closest('tr'))add(best);
    }
    // data-tid가 없는 카드도 처리. 제목/가격을 같은 행에서 확인할 수 있는 부모만 선택.
    for(const a of doc.querySelectorAll('a')){
      const text=clean(a.textContent||'');
      if(!hasGem(text))continue;
      let node=a,block=null;
      for(let depth=0;node&&depth<8;node=node.parentElement,depth++){
        if(node===doc.body||node===doc.documentElement||node.closest('tr'))break;
        const t=clean(node.textContent||'');
        if(t.length>1500)break;
        const ids=new Set([node,...node.querySelectorAll('[data-tid]')]
          .map(x=>String(x.getAttribute?.('data-tid')||'').trim()).filter(v=>/^20\d{14}$/.test(v)));
        if(ids.size>1)break;
        if(hasMoney(t)&&hasGem(t) && (serverOf(node,t)||/\d+\s*개/.test(t))) {block=node;break;}
      }
      if(block&&!block.closest('tr'))add(block);
    }
    return rows;
  }
  // 거래자명/ID가 실제로 명시된 요소에서만 동일인 묶기를 수행한다.
  // 표시되지 않은 계정은 익명으로 개별 취급한다(서버명·거래글 제목으로 추측 금지).
  function sellerOf(block) {
    const idAttrs=['data-seller-id','data-buyer-id','data-member-id','data-user-id','data-seller-no','data-buyer-no'];
    const nodes=[block,...block.querySelectorAll('[data-seller-id],[data-buyer-id],[data-member-id],[data-user-id],[data-seller-no],[data-buyer-no]')];
    for(const node of nodes)for(const attr of idAttrs){
      const val=clean(node.getAttribute(attr)||'');
      if(val && val.length<=80 && !/^0+$/.test(val))return {key:'id:'+hash(attr+':'+val),name:'확인된 계정 ID',verified:true};
    }
    const sellerSelector='[class*="seller-id" i],[class*="buyer-id" i],[class*="user-id" i],[class*="nickname" i],[class*="nick_name" i],[class*="seller_name" i],[class*="buyer_name" i],[class*="member_name" i],[data-role="seller"],[data-role="buyer"],[data-role="member"]';
    for(const el of block.querySelectorAll(sellerSelector)){
      if(el.closest('[class*="title" i],[class*="subject" i],[class*="price" i]'))continue;
      const label=clean(el.textContent).replace(/^(?:판매자|구매자|거래자|아이디|닉네임)\s*[:：]\s*/,'');
      // 회원 마크 아래 배지 문구는 거래자 계정명으로 취급하지 않는다.
      if(badgeCanonical(label))continue;
      if(!label || label.length>40 || /^(?:판매자|구매자|판매|구매|우수회원|접속중|미확인|익명)$/.test(label) || /\d[\d,]*\s*원/.test(label))continue;
      return {key:'name:'+hash(label.toLowerCase()),name:label,verified:true};
    }
    // 프로필/상점 이동 링크는 본인 식별자 역할을 할 수 있음.
    for(const el of block.querySelectorAll('a[href]')){
      const href=el.getAttribute('href')||'';
      if(!/(?:member|profile|seller|buyer|shop|user)(?:\/|=)/i.test(href) || /^javascript:/i.test(href))continue;
      try {
        const u=new URL(href,location.origin);
        if(!['itemmania.com','www.itemmania.com'].includes(u.hostname))continue;
        const name=clean(el.textContent).slice(0,40);
        return {key:'profile:'+hash(u.pathname+u.search),name:name||'프로필 확인',verified:true};
      } catch {}
    }
    return {key:'',name:'미확인',verified:false};
  }
  // 아이템매니아 목록의 왼쪽 회원 마크 아래 작은 배지를 읽는다.
  // 매물 제목(우측 '10레벨 ... 삽니다')에서 검색하지 않는다.
  // 배지는 동일 계정의 증거가 아니라, 사용자가 지정한 경쟁글 표시 그룹이다.
  function badgeCanonical(raw) {
    const v=clean(raw).replace(/[💗💖💝💕💞❤️♥❤✅☑️✔️❣️✨💓🩷⚡\uFE0F\u200D\u00A0]/gu,'')
      .replace(/\s+/g,'').toLocaleLowerCase('ko-KR')
      .replace(/(?:접속중|오프라인|우수회원)+$/gu,'');
    if(v==='1분대기중')return '1분대기중';
    if(v==='신속')return '신속';
    if(v==='빠른확인')return '빠른확인';
    if(v==='즉시거래')return '즉시거래';
    if(v==='통합경쟁자')return '통합경쟁자';
    return '';
  }
  function badgeOf(block) {
    // 배지는 카드 좌측 회원마크 아래의 글자/이미지/접근성 라벨 등 다양한 형태.
    // 제목 안의 '신속' 단어를 배지로 오인하지 않도록 정확히 일치하는 배지 문자열만 사용한다.
    const selector='[class*="badge" i],[class*="label" i],[class*="tag" i],[class*="mark" i],[class*="emblem" i],[class*="nick" i],[data-badge],[data-label],[data-tag],[aria-label],[data-tooltip],[data-original-title],[title],[alt],img,svg,span,em,small,strong,b';
    let nodes=[];
    try{nodes=[...block.querySelectorAll(selector)];}catch{return '';}
    for(const el of nodes) {
      try {
        if(el.closest('[class*="title" i],[class*="subject" i],[class*="price" i],[class*="server" i]'))continue;
        if(el.children?.length) {
          // 일부 배지는 이모지+텍스트를 span 둘로 나눈다. 허용된 작고 짧은 부모만 확인.
          if(el.children.length>3 || clean(el.textContent).length>25)continue;
        }
        const attrs=['data-badge','data-label','data-tag','aria-label','data-tooltip','data-original-title','title','alt']
          .map(attr=>el.getAttribute?.(attr));
        for(const raw of [...attrs,el.textContent]) {
          if(typeof raw!=='string'||clean(raw).length>25)continue;
          const b=badgeCanonical(raw);
          if(b)return b;
        }
      } catch{}
    }
    return '';
  }
  function serverOf(block,text){
    const nodes=block.querySelectorAll('[class*="server" i],[data-server],[data-server-name]');
    for(const el of nodes){
      const val=clean(el.getAttribute('data-server')||el.getAttribute('data-server-name')||el.textContent);
      if(val && val.length<=45 && !val.includes('원'))return canonicalServer(val);
    }
    // 같은 화면이라도 사이트 템플릿에 따라 구분자가 | / ｜ / ㅣ / │ 로 바뀐다.
    // 서버가 누락되면 구매글은 가격 비교 전에 조용히 제외되므로 구분자를 통일한다.
    const breadcrumb=clean(text).replace(/[｜│┃ㅣ]/g,'|');
    const m=breadcrumb.match(/로스트아크\s*\|\s*([^|]{1,22})\s*\|\s*아이템/)
      ||breadcrumb.match(/(?:서버|서버명)\s*[:：]\s*([^|\s,]{2,22})/)
      ||breadcrumb.match(/로스트아크\s+(루페온|카마인|카단|니나브|아브렐슈드|실리안|아만|카제로스)\s+아이템/);
    return m?canonicalServer(m[1]):'';
  }
  function excludeReason(server,title,text){
    const excluded=csvList(settings.excludedServers,INITIAL.excludedServers);
    for(const item of excluded){
      // 기존 v2.6.7 니나브 감지 동작도 유지한다. 서버명이 명확할 때는 해당 값으로만 판정.
      if((server && server.includes(item))||(!server && text.includes(item)))return '서버 제외('+item+')';
    }
    for(const item of csvList(settings.excludedTitleWords,[])){
      if(title.toLowerCase().includes(item.toLowerCase()))return '제외 문구('+item+')';
    }
    return '';
  }
  // 레벨+가격별로 같은 거래자의 글을 하나로 묶는다.
  // 거래자 미확인은 임의로 같은 사람이라 보지 않고 글별로 따로 센다.
  // 사용자가 '1분대기중✅', '💗신속💗', '⚡빠른확인⚡'을 같은 사람으로 지정함.
  // 이 세 배지에서는 제목/등록번호/확인된 계정이 서로 달라도 한 경쟁자다.
  const MERGED_BADGE_ID='통합경쟁자';
  const MERGED_BADGES=['1분대기중','신속','빠른확인'];
  function watchBadgeKey(badge) {
    const b=badgeCanonical(badge);
    const watched=(settings.watchedBuyerBadges||[]).map(badgeCanonical);
    if(MERGED_BADGES.includes(b))return watched.some(word=>MERGED_BADGES.includes(word))?MERGED_BADGE_ID:'';
    return watched.includes(b)&&b ? b : '';
  }
  // '배지 없음'은 일반인 확정이 아니다. 아이템매니아 카드의 마크가
  // 판독되지 않은 경우도 있으므로 텔레그램에서는 미확인이라고 표시한다.
  function addPostBadgeStatus(summary,post){
    const badge=badgeCanonical(post?.badge||'');
    const watched=String(post?.watchedGroup||'') || watchBadgeKey(badge);
    if(watched)summary.hasWatched=true;
    else if(badge)summary.hasOtherBadge=true;
    else summary.hasUnknownBadge=true;
    if(badge){
      if(!Array.isArray(summary.badgeNames))summary.badgeNames=[];
      if(!summary.badgeNames.includes(badge))summary.badgeNames.push(badge);
    }
    return summary;
  }
  function mergeBuyBadgeStatus(target,source){
    target.hasWatched ||= !!source?.hasWatched;
    target.hasOtherBadge ||= !!source?.hasOtherBadge;
    target.hasUnknownBadge ||= !!source?.hasUnknownBadge;
    for(const badge of source?.badgeNames||[]){
      if(!Array.isArray(target.badgeNames))target.badgeNames=[];
      if(!target.badgeNames.includes(badge))target.badgeNames.push(badge);
    }
    return target;
  }
  function buyBadgeStatusLabel(summary){
    const labels=[...new Set(summary?.badgeNames||[])].slice(0,3);
    const badgePart=labels.length?' ('+labels.join('·')+')':'';
    if(summary?.hasWatched)
      return '🚨 지정 경쟁자'+badgePart+(summary.hasOtherBadge||summary.hasUnknownBadge?' 포함':'');
    if(summary?.hasOtherBadge)
      return '👤 비지정 배지'+badgePart+(summary.hasUnknownBadge?' + 미확인':'');
    return '⚪ 일반/배지 미확인';
  }
  function mergedBadgeDropKey(item){
    return 'merged-badge-drop:'+item.key+'|'+hash(serverKey(item.server))+'|'+Math.round(item.unitPrice);
  }
  function watchGroupKey(level, badge, server) {return level+'|'+hash(badge)+'|'+hash(serverKey(server));}
  function trackedSummary(items) {
    const out=new Map();
    for(const x of items) {
      const badge=watchBadgeKey(x.badge);
      if(!badge || !eligibleQty(x,'buy'))continue;
      const key=watchGroupKey(x.key,badge,x.server||'서버 미확인');
      if(!out.has(key))out.set(key,{badge,server:x.server||'서버 미확인',level:x.key,prices:new Set(),items:[]});
      const g=out.get(key);g.prices.add(Math.round(x.unitPrice));g.items.push(x);
    }
    return out;
  }
  // 제목 기반의 이전 추적 데이터를 물려받으면 잘못된 가격변경으로 해석되므로 별도 저장.
  function watchStateKey(url) {return 'tracked_buy_badges_v273_'+hash(urlKey(url));}
  function watchNotice(g,oldPrices,newPrices,sample) {
    const oldHigh=Math.max(...oldPrices),newHigh=Math.max(...newPrices);
    const diff=newHigh-oldHigh;
    const symbol=diff>0?'📈':diff<0?'📉':'🔄';
    const fmt=p=>p.map(won).join(' / ');
    return [
      symbol+' '+g.level+'레벨 · '+(sample.server||'서버 미확인')+' · 배지 '+g.badge,
      '이전: '+fmt(oldPrices),
      '현재: '+fmt(newPrices),
      '최고가 차이: '+(diff>0?'+':'')+won(diff),
      '관측 글 '+g.items.length+'건 · '+showQty(sample),
      '제목: '+sample.title.slice(0,95)
    ].join('\n');
  }
  // 최초 관측은 조용히 저장. 다음 정상 관측에서 같은 배지·레벨 그룹 가격 목록이
  // 바뀌면 상승/하락 모두 알린다. 빈 목록은 하락으로 오판하지 않는다.
  async function processTrackedBuyBadges(url, items) {
    const storageKey=watchStateKey(url);
    const run=()=>{
      const now=Date.now(),current=trackedSummary(items);
      let state=get(storageKey,null);
      if(!state || state.version!==2 || !state.groups)state={version:2,groups:{},pending:{}};
      if(!state.pending || typeof state.pending!=='object')state.pending={};
      const changed=[],suppress=new Set();
      for(const [key,g] of current){
        const prices=[...g.prices].sort((a,b)=>b-a),old=state.groups[key];
        const changedSet=old && JSON.stringify(old.prices)!==JSON.stringify(prices);
        const sample=g.items.find(x=>x.unitPrice===prices[0])||g.items[0];
        if(changedSet && settings.telegramEnabled && settings.telegramToken && settings.telegramChatId){
          const eventKey=hash(key+'|'+(old.prices||[]).join(',')+'>'+prices.join(',')+'|'+now);
          state.pending[eventKey]={text:watchNotice(g,old.prices,prices,sample),nextRetryAt:now,createdAt:now,tries:0};
          changed.push({level:g.level,badge:g.badge,from:old.prices,to:prices});
          // 동일 검사에서 일반 레벨+가격 알림과 겹치지 않게 한다.
          for(const price of prices)suppress.add(g.level+'|'+price+'|'+serverKey(g.server));
        }
        state.groups[key]={badge:g.badge,level:g.level,prices,lastSeen:now,posts:g.items.length,lastTitle:sample.title};
      }
      const queued=[];
      for(const [id,p] of Object.entries(state.pending)){
        if(now-p.createdAt>86400000){delete state.pending[id];continue;}
        if(p.nextRetryAt<=now){p.nextRetryAt=now+120000;p.tries=(p.tries||0)+1;queued.push({id,text:p.text});}
      }
      state.pending=Object.fromEntries(Object.entries(state.pending).sort((a,b)=>(b[1].createdAt||0)-(a[1].createdAt||0)).slice(0,80));
      put(storageKey,state);
      runtime.watchedTitlesStatus='추적 배지 '+(settings.watchedBuyerBadges||[]).length+'개 · 실제 발견 '+current.size+'그룹 · 가격 변동 '+changed.length+'건';
      return {queued,suppress,changed};
    };
    const result=navigator.locks && typeof navigator.locks.request==='function'
      ?await navigator.locks.request('im_gem_competitor_badges_'+hash(urlKey(url)),run):run();
    for(const job of result.queued){
      // 직접 sendMessage를 부르는 구형 경로를 차단해 1분 묶음 전송만 사용한다.
      queuePriceNotification(job.text,'badgelegacy:'+job.id,{type:'badge_legacy'})
        .then(ok=>{
          if(ok){const state=get(storageKey,null);
            if(state?.pending?.[job.id]){delete state.pending[job.id];put(storageKey,state);}}
        }).catch(e=>{runtime.telegramStatus='❌ 경쟁 배지 알림 대기 실패: '+e.message;updateUi();});
    }
    return result;
  }
  function traderGroups(items){
    const groups=new Map();
    for(const x of items){
      const who=x.sellerKey?'known:'+x.sellerKey:'unknown:'+x.id;
      const key=x.key+'|'+Math.round(x.unitPrice)+'|'+who;
      if(!groups.has(key)) groups.set(key,{level:x.key,price:x.unitPrice,name:x.sellerName||'미확인',sellerVerified:!!x.sellerKey,count:0,items:[]});
      const g=groups.get(key);g.count++;g.items.push(x);
    }
    return [...groups.values()];
  }
  function traderSummary(items){
    const group=traderGroups(items);
    return {posts:items.length,groups:group.length,verified:group.filter(g=>g.sellerVerified).length,unknown:group.filter(g=>!g.sellerVerified).length};
  }
  function parseListings(doc, url) {
    const good=[], uncertain=[], skipped=[],ownProbes=[],auditSkipped=[];
    const rows=candidateRows(doc);
    for(const block of rows) {
      const text=clean(block.textContent);
      const anchors=[...block.querySelectorAll('a')];
      const title=selectTitle(block,anchors,text);
      const server=serverOf(block,text),reason=excludeReason(server,title,text);
      const preliminaryId=registrationNumberOf(block);
      const probe=settings.myBuyIds.includes(preliminaryId) ? {id:preliminaryId,server,level:'미확인',status:'검사 중'} : null;
      if(probe)ownProbes.push(probe);
      if(reason) {if(probe)probe.status=reason;skipped.push(reason+': '+title.slice(0,65));
        auditSkipped.push({id:preliminaryId,reason,title});continue;}
      let key=identifyGem(title,text);
      let anomaly=null,restored=null;
      if(!key && inferSide(url)==='buy'){
        const suspectQty=quantityOf(title,text,'',block);
        const suspectAlertQty=alertQuantityOf(title,text,block,suspectQty);
        anomaly=anomalousGemQtyTitle(title,text,suspectAlertQty);
        if(anomaly){
          restored=restoreAnomalousGemLevel(block,preliminaryId,server,url);
          if(restored)key=restored.level;
        }
      }
      if(probe)probe.level=key||'레벨 판독 실패';
      if(!key){
        if(anomaly){
          const qty=quantityOf(title,text,'',block);
          const alertQty=alertQuantityOf(title,text,block,qty);
          const money=priceOf(block,qty,title);
          // 레벨까지 불명확한 글은 총액÷수량 역산을 금지한다. (1개당) 단가만 허용.
          if(server && money.verified===true && /개당 가격|개당 표기/.test(money.source) &&
             Number.isFinite(money.unitPrice) && money.unitPrice>0 &&
             alertQty?.kind==='maximum' && alertQty.n>=Math.max(1,Number(settings.minAlertQty)||8)){
            uncertain.push({registrationNumber:preliminaryId,id:preliminaryId||hash(server+'|'+title+'|'+money.unitPrice),
              key:'?',title,server,unitPrice:money.unitPrice,alertQty:alertQty.n,alertQtyKind:'maximum',
              postedAt:timeFromListRow(block),reason:anomaly.reason,verified:true});
            if(probe)probe.status='레벨 미확인 · 가격·수량 확인 · 별도 검토 알림';
            continue;
          }
          const why=!server?'서버 미확인':!money.verified?'개당 가격 검증 실패':
            !alertQty?'거래 가능 수량 미확인':'거래수량 최소 '+settings.minAlertQty+'개 미달';
          skipped.push('레벨 비정상 제목 · '+why+': '+title.slice(0,70));
          auditSkipped.push({id:preliminaryId,reason:'레벨 비정상 제목 / '+why,title});
          if(probe)probe.status='레벨 비정상 제목 · '+why;
          continue;
        }
        if(probe)probe.status='레벨 판독 실패';
        skipped.push('레벨 불명 또는 다른 레벨 혼합: '+title.slice(0,70));
        auditSkipped.push({id:preliminaryId,reason:'보석 레벨 또는 종류 판독 실패',title});continue;
      }
      const sellBundleCandidate=inferSide(url)==='sell'?sellGemBundleParts(title,key):null;
      const oneBundleOnPage=!!sellBundleCandidate && sellRowShowsOneBundle(block);
      let qty=quantityOf(title,text,key,block);
      if(qty==null && oneBundleOnPage)qty=1;
      let alertQty=alertQuantityOf(title,text,block,qty);
      if(oneBundleOnPage && qty===1 && alertQty?.kind==='title')alertQty={n:1,kind:'actual'};
      // 수량 미확인이라도 판매글의 개당 가격을 정확히 읽었다면 감시는 가능함.
      // 수량 제한은 구매글 알림 판정에서만 적용하며 판매글은 필터링하지 않는다.
      const money=priceOf(block,qty,title);
      const sellBundle= sellBundleCandidate && (oneBundleOnPage||qty===1) ?
        estimateSellBundlePrice(title,key,qty,money,alertQty,text):null;
      if(sellBundle){
        money.unitPrice=sellBundle.unitPrice;
        money.totalPrice=sellBundle.listedPrice;
        money.source+=' · 겁화 '+sellBundle.gup+'개 + 작열 '+sellBundle.jak+'개 묶음 환산 (제목 기준 추정)';
      }
      // 총액으로만 표기된 글은 별도의 확인 가능한 수량 없이는 나누지 않는다.
      // 제목의 겁화/작열 수량은 실제 거래 수량이 아닐 수 있음.
      if(money.source.startsWith('총액 ÷') && alertQty?.kind==='title') {
        if(probe)probe.status='실거래 수량 판독 실패';skipped.push(key+' / 제목 수량만으로 총액 나눗셈 보류 / '+title.slice(0,70));
        auditSkipped.push({id:preliminaryId,reason:'총액 ÷ 확정 실거래 수량 불가',title});continue;
      }
      if(!money.unitPrice) {if(probe)probe.status=money.source;skipped.push(key+' / '+money.source+' / '+title.slice(0,70));
        auditSkipped.push({id:preliminaryId,reason:money.source,title});continue;}
      if(inferSide(url)==='sell' && money.verified!==true){
        skipped.push(key+' / 판매가격 검증 보류 / '+money.source+' / '+title.slice(0,70));
        auditSkipped.push({id:preliminaryId,reason:'판매가격 미검증: '+money.source,title});continue;
      }
      if(probe)probe.status=money.verified?'가격 확인':'가격 미검증';
      const registrationNumber=registrationNumberOf(block);
      let href=''; let rawId=registrationNumber ? 'tid:'+registrationNumber : '';
      for(const a of [...anchors].sort((a,b)=>Number(/(?:겁화|작열|겁작|보석|(?:8|9|10)\s*(?:겁|작|렙|레벨|lv\.?))/i.test(b.textContent))-Number(/(?:겁화|작열|겁작|보석|(?:8|9|10)\s*(?:겁|작|렙|레벨|lv\.?))/i.test(a.textContent)))){
        const val=a.getAttribute('href') || '';
        if(/^https?:|^\//i.test(val)) {try {href=new URL(val,url).href;break;} catch {}}
      }
      if(!rawId) for(const attr of ['data-id','data-idx','data-no','data-trade-no','data-goods-no']){
        if(block.getAttribute(attr)) {rawId=attr+':'+block.getAttribute(attr);break;}
      }
      if(!rawId) for(const a of anchors){
        const click=a.getAttribute('onclick')||'';
        if(click && /\d{5,}/.test(click)){rawId='onclick:'+click.slice(0,100);break;}
      }
      if(!rawId && href) rawId='href:'+href;
      if(!rawId) rawId='text:'+hash(title+'|'+text.replace(/(?:\d[\d,]*)\s*원/g,''));
      const id=hash(url)+'|'+rawId;
      const seller=sellerOf(block),badge=badgeOf(block),postedAt=timeFromListRow(block);
      good.push({id,registrationNumber,postedAt,key,title,badge,server,sellerKey:seller.key,sellerName:seller.name,qty,alertQty:alertQty?.n??null,alertQtyKind:alertQty?.kind??null,unitPrice:money.unitPrice,totalPrice:money.totalPrice,
        sellBundle,url:href||url,source:money.source+(restored?' · '+restored.proof:''),verified:money.verified===true});
    }
    // candidateRows가 인식하지 못한 내 글도 data-tid에서 직접 확인한다.
    const direct=directOwnIdRows(doc,url);
    const registered=new Set(good.map(x=>x.registrationNumber).filter(Boolean));
    for(const x of direct.items)if(!registered.has(x.registrationNumber)){
      good.push(x);registered.add(x.registrationNumber);
    }
    const proof=new Map(ownProbes.map(p=>[p.id,p]));
    for(const p of direct.probes){
      const prev=proof.get(p.id);
      if(!prev || (/가격 확인/.test(p.status||'') && !/가격 확인/.test(prev.status||''))){proof.set(p.id,p);}
    }
    // 같은 글이 여러 위치에 표시되어도 한 번만 감지.
    const resolved=new Set(good.map(x=>x.registrationNumber).filter(Boolean));
    return {items:[...new Map(good.map(x=>[x.registrationNumber?'tid:'+x.registrationNumber:x.id,x])).values()],
      uncertain:[...new Map(uncertain.filter(x=>!resolved.has(x.registrationNumber))
        .map(x=>[x.registrationNumber?'tid:'+x.registrationNumber:x.id,x])).values()],
      skipped,auditSkipped,ownProbes:[...proof.values()],own8Audit:auditOwn8Data(doc),
      candidates:Math.max(rows.length,direct.probes.length)};
  }
  // v2.8.7: 등록번호별 최근 관측/알림 판단 근거. 전송 비밀정보는 기록하지 않는다.
  const POST_AUDIT_KEY='post_audit_v287';
  function readPostAudit(){const v=get(POST_AUDIT_KEY,{});return v&&typeof v==='object'&&v.posts?v:{at:0,posts:{}};}
  function recordPostAudits(items,skipped,coverage={},uncertain=[]){
    const state=readPostAudit(),now=Date.now();
    for(const item of skipped||[]){
      if(!/^20\d{14}$/.test(item.id||''))continue;
      state.posts[item.id]={at:now,seenAt:now,stage:'파싱 또는 제외 필터',reason:String(item.reason||'').slice(0,180),title:String(item.title||'').slice(0,100)};
    }
    const digest=readDigest(),sent=readBuyTitleSent().items;
    for(const x of items||[]){
      const id=x.registrationNumber;if(!/^20\d{14}$/.test(id||''))continue;
      const basis=buyThresholdFor(x),titleKey=buyBundleId(x);
      let stage='검사 통과',reason='전송 절차 확인 필요';
      if(isOwnBuyPost(x)){stage='내 글 제외';reason='등록번호가 내 글 목록과 일치';}
      else if(!x.verified){stage='가격 검증 실패';reason=x.source||'개당 가격 판독 실패';}
      else if(!x.server){stage='서버 판독 실패';reason='서버 미확인';}
      else if(!eligibleQty(x,'buy')){stage='수량 필터';reason=showQty(x)+' / 최소 '+settings.minAlertQty+'개';}
      else if(basis.unverified){stage='자동 기준 미관측';reason=basis.source;}
      else if(basis.value<=0){stage='가격 기준 꺼짐';reason='비교 기준 0원';}
      else if(x.unitPrice<=basis.value){stage='가격 기준 미달';reason='개당 '+won(x.unitPrice)+' / 적용 기준 '+won(basis.value);}
      else if(sent[titleKey]||digest.sent?.['newtitle:'+titleKey]){stage='이미 발송되어 차단';reason='동일 제목·레벨·가격 성공 기록';}
      else if(digest.items?.['newtitle:'+titleKey]){stage='텔레그램 대기함';reason='대기 또는 재시도 중';}
      else if(Number.isFinite(x.postedAt)&&Number.isFinite(coverage.cutoff)&&x.postedAt<coverage.cutoff &&
              !coverage.previouslyTrackedIds?.has(x.registrationNumber||x.id)){
        stage='최근 1시간 밖';reason='등록시간 범위 밖 · 이전 추적 여부 확인 필요';
      }else if(!Number.isFinite(x.postedAt)){
        stage='등록시간 미확인';reason='등록시간 미판독 · 새 글 여부는 확정 불가. 전송 판단은 알림 진단 기록 참조';
      }else {stage='가격 조건 통과';reason='발송 판단/가격변동 통합 여부는 알림 진단 기록도 확인';}
      const titleBlocked=!!(sent[titleKey]||digest.sent?.['newtitle:'+titleKey]);
      if(titleBlocked && stage!=='이미 발송되어 차단')
        reason+=' / 별도 발견: 같은 제목·레벨·가격의 과거 발송 기록 있음';
      state.posts[id]={at:now,seenAt:now,stage,reason,server:x.server||'',level:x.key||'',price:x.unitPrice,
        qty:x.alertQty,title:String(x.title||'').slice(0,110),titleKey,
        badge:x.badge||'',badgeGroup:watchBadgeKey(x.badge)||''};
    }
    for(const x of uncertain||[]){
      if(!/^20\d{14}$/.test(x.registrationNumber||''))continue;
      state.posts[x.registrationNumber]={at:now,seenAt:now,stage:'레벨 미확인 · 별도 알림',
        reason:x.reason+' / 정상 시세에서 제외 · 개당 '+won(x.unitPrice),
        server:x.server,level:'?',price:x.unitPrice,qty:x.alertQty,title:String(x.title).slice(0,110)};
    }
    state.at=now;state.complete=!!coverage.complete;state.scope=coverage.reason||'';
    const keep=Object.entries(state.posts).filter(([,r])=>now-(Number(r.seenAt)||0)<48*3600000)
      .sort((a,b)=>(b[1].seenAt||0)-(a[1].seenAt||0)).slice(0,2500);
    state.posts=Object.fromEntries(keep);put(POST_AUDIT_KEY,state);
  }
  function explainPostAudit(input){
    const id=String(input||'').trim();
    if(!/^20\d{14}$/.test(id))return '등록번호는 20으로 시작하는 16자리 숫자여야 합니다.';
    const state=readPostAudit(),p=state.posts[id];
    const lines=['💎 등록번호 '+id+' 알림 판정 · v'+VERSION,
      '최근 검사 '+(state.at?new Date(state.at).toLocaleString('ko-KR'):'기록 없음')+' / '+(state.complete?'검사 범위 완료':'일부 검사 또는 미확인')];
    if(!p){lines.push('관측 기록 없음: 검사 범위 밖·사이트 목록 미노출·파싱 실패 중 무엇인지는 확정할 수 없습니다.');return lines.join('\n');}
    lines.push('마지막 관측 '+new Date(p.seenAt).toLocaleString('ko-KR'),
      p.seenAt!==state.at?'주의: 가장 최근 검사에서는 미관측 (삭제·거래완료라는 뜻 아님)':'이번 검사 관측',
      '상태: '+p.stage,'사유: '+p.reason,
      '제목: '+(p.title||'미확인'),
      '회원마크 배지: '+(p.badge||'미판독')+' / 동일인 그룹: '+(p.badgeGroup||'없음'),
      '서버: '+(p.server||'미확인')+' / 레벨: '+(p.level||'미확인')+' / 개당 가격: '+(Number.isFinite(p.price)?won(p.price):'미확인')+' / 수량: '+(p.qty??'미확인'));
    if(p.titleKey){
      const dig=readDigest(),sent=readBuyTitleSent().items;
      lines.push('텔레그램 현재 상태: '+(sent[p.titleKey]||dig.sent?.['newtitle:'+p.titleKey]?'전송 성공 기록':dig.items?.['newtitle:'+p.titleKey]?'발송 대기/재시도':'해당 제목·가격의 발송 기록 없음'));
    }
    lines.push('※ 조회 범위 밖 매물의 상태는 확정할 수 없습니다. 기존 알림 진단 결과도 함께 확인하세요.');
    return lines.join('\n');
  }

  // v2.8.7.6: 실시간 화면과 저장한 구매 검색 조건을 직접 비교해 누락 이유를 알려준다.
  // 알림 전송이나 기록 초기화 없이 읽기만 수행. 비밀정보(텔레그램 토큰/URL) 미포함.
  function visibleBuyAuditReport(){
    const current=listPageSide(location.href);
    const target=settings.buyUrl||'';
    const same=!!target && sameListContext(target,location.href);
    const report=[
      '💎 현재 화면 알림 누락 진단 · v'+VERSION,
      '현재 화면: '+(current==='buy'?'구매':current==='sell'?'판매':'감시 목록 아님')+
        ' / 저장한 구매 검색 조건과 일치: '+(same?'예':'아니오'),
      '구매 감시: '+(settings.buyEnabled?'ON':'OFF')+
        ' / 텔레그램: '+(settings.telegramEnabled?'ON':'OFF')+
        ' / 자동 기준: '+(settings.autoBuyPriceByServer?'ON':'OFF')+
        ' / 최소 수량: '+settings.minAlertQty+'개',
      '검사 주기: '+settings.pollSec+'초 / 최근 정상 검사: '+(runtime.lastPollAt?new Date(runtime.lastPollAt).toLocaleTimeString('ko-KR'):'없음'),
      '구매 검사 상태: '+String(runtime.pageScan.buy||'대기'),
      ''
    ];
    if(current!=='buy')report.push('⚠️ 현재 화면이 구매 목록이 아님. 구매 목록에서 이 버튼을 눌러야 직접 매물을 검사할 수 있음.');
    if(!same)report.push('⚠️ 현재 화면과 저장한 구매 검색 조건이 일치하지 않음. 백그라운드 검사가 지금 보이는 검색 결과를 수집한다고 보장할 수 없음.');
    if(current!=='buy')return report.join('\n');
    let parsed;
    try{parsed=parseListings(document,target||location.href);}
    catch(e){return report.concat(['현재 화면 파싱 오류: '+safeError(e.message)]).join('\n');}
    const data=parsed.items||[],uncertain=parsed.uncertain||[];
    const foundBadge=data.filter(x=>watchBadgeKey(x.badge));
    const mergedBadge=foundBadge.filter(x=>watchBadgeKey(x.badge)===MERGED_BADGE_ID);
    report.push('현재 화면 후보 '+parsed.candidates+'개 / 정상 판독 '+data.length+'개 / 레벨 미확인 '+uncertain.length+'개 / 파싱 제외 '+parsed.skipped.length+'개');
    report.push('회원마크 배지 판독 '+foundBadge.length+'건 / 지정 3배지 동일인 그룹 '+mergedBadge.length+'건 · 동일인 키 '+MERGED_BADGE_ID);
    if(!data.length && !uncertain.length)
      report.push('⚠️ 눈에 보이는 구매글은 있는데 인식 0건이라면 HTML 카드 구조·저장 URL·로그인 응답 불일치를 점검해야 함.');
    const sent=readBuyTitleSent().items,queue=readDigest();
    for(const x of data.slice(0,80)){
      const basis=buyThresholdFor(x),titleKey=buyBundleId(x);
      let decision='가격 조건 충족 · 실제 신규성/발송 결과는 알림 진단과 비교';
      if(isOwnBuyPost(x))decision='🚫 내 등록번호로 제외';
      else if(!x.verified)decision='⚠️ 단가 검증 실패';
      else if(!x.server)decision='⚠️ 서버 판독 실패';
      else if(!eligibleQty(x,'buy'))decision='⚠️ 거래 수량 '+(x.alertQty??'미확인')+'개 / 최소 '+settings.minAlertQty+'개';
      else if(basis.unverified)decision='⏸️ 서버별 내 매입가를 아직 관측하지 못해 보류'+(sent[titleKey]||queue.sent?.['newtitle:'+titleKey]?' / 동일 제목·가격의 과거 전송 기록도 존재':'');
      else if(basis.value<=0)decision='⏸️ 구매 기준가 0원 → 알림 꺼짐';
      else if(x.unitPrice<=basis.value)decision='➖ 가격 조건 미달 · 현재 '+won(x.unitPrice)+' / 내 기준 '+won(basis.value);
      else if(sent[titleKey]||queue.sent?.['newtitle:'+titleKey])decision='✅ 동일 제목·가격 이전 전송 성공';
      else if(queue.items?.['newtitle:'+titleKey])decision='⏳ 텔레그램 대기/재시도 중';
      else if(Number.isFinite(x.postedAt)&&Date.now()-x.postedAt>BUY_RECENT_WINDOW_MS)decision='⏳ 1시간 이전 글 · 추적 기록 없으면 신규 알림 제외 가능';
      report.push('• '+(x.registrationNumber||'번호미확인')+' / '+x.key+'레벨 / '+(x.server||'서버미확인')+
        ' / '+won(x.unitPrice)+' / 배지 '+(x.badge||'미판독')+' / 그룹 '+(watchBadgeKey(x.badge)||'없음')+
        ' / '+showQty(x)+' / 적용 기준 '+(basis.unverified?'미관측':won(basis.value))+
        ' ('+basis.source+') / '+decision+' / 제목: '+titleOnly(x.title).slice(0,85));
    }
    for(const x of uncertain.slice(0,10))report.push('• 레벨 미확인 / '+x.server+' / '+won(x.unitPrice)+' / '+x.title);
    for(const x of parsed.skipped.slice(0,30))report.push('• 파싱 제외: '+String(x).slice(0,155));
    return report.join('\n');
  }

  // 모든 외부 전송은 Telegram 공식 API로만 전송. 토큰은 UI/로그/진단에 출력하지 않음.
  function telegramApi(method, data={}, token=settings.telegramToken) {
    return new Promise((resolve,reject)=>{
      if(typeof GM_xmlhttpRequest!=='function') return reject(new Error('Tampermonkey 외부 연결 권한이 없습니다. 새 스크립트를 설치하세요.'));
      if(!/^\d+:[A-Za-z0-9_-]{30,}$/.test(token||'')) return reject(new Error('봇 토큰 형식을 확인하세요.'));
      const request={
        method:method==='getUpdates'?'GET':'POST',
        url:'https://api.telegram.org/bot'+token+'/'+method,
        timeout:15000,
        onload:r=>{
          let body;try{body=JSON.parse(r.responseText||'{}');}catch{return reject(new Error('텔레그램 응답을 읽지 못했습니다.'));}
          if(r.status<200||r.status>=300||!body.ok) return reject(new Error('텔레그램 '+(body.error_code||r.status)+': '+(body.description||'요청 실패')));
          resolve(body.result);
        },
        onerror:()=>reject(new Error('텔레그램 네트워크 오류 — 인터넷 연결과 Tampermonkey 권한을 확인하세요.')),
        ontimeout:()=>reject(new Error('텔레그램 요청 시간 초과')),
      };
      if(method==='getUpdates') {
        const offset=Number(data?.offset);
        request.url+='?timeout=0&limit=100&allowed_updates=%5B%22message%22%2C%22callback_query%22%5D'+
          (Number.isSafeInteger(offset)&&offset>0?'&offset='+offset:'');
      }
      else {request.headers={'Content-Type':'application/json'};request.data=JSON.stringify(data);}
      GM_xmlhttpRequest(request);
    });
  }
  async function telegramSend(text, options={}) {
    if(!settings.telegramToken || !settings.telegramChatId) throw new Error('봇 토큰이나 채팅 ID가 비어 있습니다.');
    const payload={chat_id:settings.telegramChatId,
      text:String(text).slice(0,4000),disable_web_page_preview:true};
    if(options.reply_markup)payload.reply_markup=options.reply_markup;
    // 특정 알림에서만 안전하게 이스케이프한 HTML 사용. 다른 기존 전송에는 영향 없음.
    if(options.parse_mode==='HTML')payload.parse_mode='HTML';
    const response=await telegramApi('sendMessage',payload);
    // HTTP 200 및 ok=true만으로 끝내지 않고 실제 Telegram 메시지 ID까지 확인한다.
    if(!response || !Number.isSafeInteger(Number(response.message_id)) || Number(response.message_id)<=0)
      throw new Error('텔레그램 응답에 메시지 번호가 없어 전송 성공을 확정할 수 없습니다.');
    return response;
  }

  // 텔레그램에 한 번 만들어 두고 고정할 수 있는 가격표 전용 조회 버튼.
  function ownPriceCardButtons(){
    return {inline_keyboard:[[{text:'📊 내 가격 현황 새로 보기',callback_data:'imgemprice:show'}]]};
  }
  function buildOwnPriceCardData(snapshots=readOwnGroupSnapshots(),now=Date.now()){
    const preferred=['루페온','실리안','아만','아브렐슈드','카단','카마인','카제로스'];
    const byGroup=new Map();
    const excluded=new Set((settings.excludedServers||[]).map(serverKey));
    for(const value of Object.values(snapshots||{})){
      const level=String(value?.level||''),server=canonicalServer(value?.server||value?.serverKey||'');
      const time=Number(value?.scannedAt)||0,price=Number(value?.price);
      if(!['8','9','10'].includes(level)||!server||excluded.has(serverKey(server))||
         !Number.isFinite(price)||price<=0||time<=0||time>now+60000)continue;
      const id=serverKey(server)+'|'+level;
      if(!byGroup.has(id)||time>byGroup.get(id).scannedAt)
        byGroup.set(id,{server,level,price:Math.round(price),scannedAt:time,partial:!!value.partial});
    }
    const foundServers=[...new Set([...byGroup.values()].map(v=>v.server))];
    const names=[...new Set([...preferred,...foundServers])]
      .filter(name=>!excluded.has(serverKey(name)));
    const rows=names.map(server=>{
      const prices={};
      for(const level of ['8','9','10']){
        const entry=byGroup.get(serverKey(server)+'|'+level);
        const age=entry?Math.max(0,now-entry.scannedAt):0;
        prices[level]=entry?{...entry,age,stale:age>OWN_REFERENCE_TTL}:null;
      }
      return {server,prices};
    });
    const observed=[...byGroup.values()];
    return {rows,observed:observed.length,
      fresh:observed.filter(p=>now-p.scannedAt<=OWN_REFERENCE_TTL).length,
      newestAt:observed.reduce((max,p)=>Math.max(max,p.scannedAt),0),
      generatedAt:now,autoEnabled:settings.autoBuyPriceByServer};
  }
  function ownPriceCardTime(timestamp){
    return timestamp?new Date(timestamp).toLocaleString('ko-KR',{
      timeZone:'Asia/Seoul',month:'2-digit',day:'2-digit',
      hour:'2-digit',minute:'2-digit',hour12:false}):'기록 없음';
  }
  function ownPriceCardAge(ms){
    const minutes=Math.max(1,Math.floor(ms/60000));
    return minutes<60?minutes+'분 전':minutes<1440?Math.floor(minutes/60)+'시간 전':
      Math.floor(minutes/1440)+'일 전';
  }
  function drawOwnPriceCard(report){
    const W=1180,rowHeight=74,headerY=183,dataY=239,H=dataY+report.rows.length*rowHeight+104;
    const canvas=document.createElement('canvas');
    canvas.width=W;canvas.height=H;
    const ctx=canvas.getContext('2d');
    if(!ctx)throw new Error('브라우저의 이미지 생성 기능을 사용할 수 없습니다.');
    ctx.fillStyle='#f6f8fc';ctx.fillRect(0,0,W,H);
    ctx.fillStyle='#ffffff';ctx.fillRect(22,20,W-44,H-40);
    const font='"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';
    ctx.textAlign='left';ctx.textBaseline='middle';
    ctx.fillStyle='#102237';ctx.font='700 37px '+font;
    ctx.fillText('내 보석 구매가 현황',58,77);
    ctx.font='21px '+font;ctx.fillStyle='#64748b';
    ctx.fillText('마지막 가격 관측  '+ownPriceCardTime(report.newestAt),60,119);
    ctx.textAlign='right';
    ctx.fillStyle=report.fresh===report.observed?'#007e75':'#a16207';
    ctx.font='700 19px '+font;
    ctx.fillText(report.fresh+' / '+report.observed+'개 조합 최근 15분 확인',W-58,116);
    ctx.textAlign='left';
    ctx.fillStyle='#eef3f8';ctx.fillRect(44,headerY,W-88,56);
    ctx.fillStyle='#526277';ctx.font='700 22px '+font;
    ctx.fillText('서버',67,headerY+28);
    const xByLevel={'8':535,'9':825,'10':1100};
    ctx.textAlign='right';
    for(const level of ['8','9','10'])ctx.fillText(level+'레벨',xByLevel[level],headerY+28);
    ctx.textAlign='left';
    report.rows.forEach((row,index)=>{
      const top=dataY+index*rowHeight;
      ctx.fillStyle=index%2===0?'#ffffff':'#f8fafc';
      ctx.fillRect(44,top,W-88,rowHeight);
      ctx.strokeStyle='#e3eaf2';ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(44,top+rowHeight-.5);ctx.lineTo(W-44,top+rowHeight-.5);ctx.stroke();
      ctx.fillStyle='#1d334d';ctx.font='700 23px '+font;
      ctx.fillText(row.server,67,top+rowHeight/2);
      for(const level of ['8','9','10']){
        const item=row.prices[level];
        ctx.textAlign='right';
        ctx.font='700 26px '+font;
        ctx.fillStyle=!item?'#9aabbc':item.stale?'#8995a4':'#00877e';
        ctx.fillText(item?item.price.toLocaleString('ko-KR'):'—',xByLevel[level],top+(item&&(item.stale||item.partial)?29:37));
        if(item&&(item.stale||item.partial)){
          ctx.fillStyle=item.stale?'#a16207':'#64748b';
          ctx.font='17px '+font;
          ctx.fillText(item.stale?'지난 가격 · '+ownPriceCardAge(item.age):
            '일부 조회',xByLevel[level],top+57);
        }
        ctx.textAlign='left';
      }
    });
    const footerY=dataY+report.rows.length*rowHeight+39;
    ctx.font='20px '+font;ctx.fillStyle='#64748b';
    ctx.fillText('청록: 15분 이내 내 등록글에서 확인  ·  회색: 지난 가격  ·  —: 미확인',60,footerY);
    ctx.font='18px '+font;
    ctx.fillText('생성 '+ownPriceCardTime(report.generatedAt)+
      (report.autoEnabled?' · 자동 가격 기준 사용':' · 자동 가격 기준 꺼짐'),60,footerY+35);
    return canvas;
  }
  function ownPriceCardPng(report){
    const canvas=drawOwnPriceCard(report);
    return new Promise((resolve,reject)=>{
      canvas.toBlob(blob=>blob?.size?resolve(blob):reject(new Error('PNG 이미지를 만들지 못했습니다.')),'image/png');
    });
  }
  async function telegramSendOwnPricePhoto(blob,report){
    if(!settings.telegramToken||!settings.telegramChatId)throw new Error('텔레그램 연결 정보가 없습니다.');
    const form=new FormData();
    form.append('chat_id',String(settings.telegramChatId));
    form.append('photo',blob,'my_gem_buy_prices.png');
    form.append('caption','📊 내 보석 구매가 현황\n마지막 관측 '+ownPriceCardTime(report.newestAt)+
      ' · 최근 15분 확인 '+report.fresh+'/'+report.observed+'개\n지난 가격은 이미지에 별도 표시됩니다.');
    form.append('reply_markup',JSON.stringify(ownPriceCardButtons()));
    return new Promise((resolve,reject)=>{
      GM_xmlhttpRequest({
        method:'POST',url:'https://api.telegram.org/bot'+settings.telegramToken+'/sendPhoto',
        data:form,timeout:25000,
        onload:r=>{
          let body;try{body=JSON.parse(r.responseText||'{}');}
          catch{return reject(new Error('텔레그램 사진 응답을 해석하지 못했습니다.'));}
          if(r.status<200||r.status>=300||!body.ok)
            return reject(new Error('텔레그램 사진 업로드 실패: '+(body.description||r.status)));
          if(!Number.isSafeInteger(Number(body.result?.message_id))||Number(body.result.message_id)<=0||
             !Array.isArray(body.result?.photo)||!body.result.photo.length)
            return reject(new Error('텔레그램에서 사진 전송을 확인하지 못했습니다.'));
          resolve(body.result);
        },
        onerror:()=>reject(new Error('텔레그램 사진 전송 네트워크 오류')),
        ontimeout:()=>reject(new Error('텔레그램 사진 전송 시간 초과')),
      });
    });
  }
  async function respondOwnPriceCard(){
    const report=buildOwnPriceCardData();
    if(!report.observed)throw new Error('내 등록글 가격 관측값이 없습니다. 구매 목록을 먼저 검사해 주세요.');
    const blob=await ownPriceCardPng(report);
    return await telegramSendOwnPricePhoto(blob,report);
  }
  const TG_PRICE_MENU_KEY='telegram_own_price_menu_v2885';
  async function publishOwnPriceMenu(){
    const text='📊 내 보석 구매가 현황\n아래 버튼을 누르면 서버별 8·9·10레벨 내 가격을 사진으로 보내드립니다.\n' +
      '감시 프로그램이 열린 PC에서만 작동합니다. 이 메시지를 고정해 두면 편리합니다.';
    const identity=hash(settings.telegramToken+'|'+settings.telegramChatId);
    const prior=get(TG_PRICE_MENU_KEY,{});
    if(prior?.identity===identity && Number(prior.messageId)>0){
      try{
        await telegramApi('editMessageText',{
          chat_id:settings.telegramChatId,message_id:prior.messageId,
          text,reply_markup:ownPriceCardButtons()});
        return {message_id:prior.messageId,reused:true};
      }catch(e){
        if(/message is not modified/i.test(String(e.message||'')))
          return {message_id:prior.messageId,reused:true};
        // 메시지가 삭제되었거나 접근할 수 없으면 새 메뉴를 만든다.
      }
    }
    const response=await telegramSend(text,{reply_markup:ownPriceCardButtons()});
    put(TG_PRICE_MENU_KEY,{identity,messageId:response.message_id,at:Date.now()});
    return {...response,reused:false};
  }

  // v2.8.6 — 제목(공백 무시) + 레벨 + 가격을 알림 단위로 사용한다.
  // 제목이 같으면 서버가 여러 개여도 알림은 1회, 제목이 다르면 가격이 같아도 알림한다.
  // 제목이 불확실할 때는 등록번호별로 분리하여 서로 다른 구매자를 과도하게 합치지 않는다.
  const BUY_TITLE_SENT_KEY='buy_sent_title_level_price_v286';
  const BUY_ACK_KEY='buy_user_ack_title_level_price_v286';
  const BUY_TITLE_LABEL_KEY='buy_known_title_labels_v286';
  const TG_ACK_POLL_KEY='telegram_ack_poll_v285';
  // 제목이 사이트 표기에 따라 달라지더라도 같은 등록번호·레벨·가격의 재알림을 막는다.
  const BUY_POST_SENT_KEY='buy_post_level_price_receipts_v2871';
  const UNKNOWN_LEVEL_SENT_KEY='unknown_level_sent_v2875';
  function readUnknownLevelSent(){const v=get(UNKNOWN_LEVEL_SENT_KEY,{});return v&&typeof v==='object'&&!Array.isArray(v)?v:{};}
  function buyPostReceiptKey(post,level,price){
    const reg=String(post?.registrationNumber||'');
    if(!/^20\d{14}$/.test(reg))return '';
    return reg+'|'+String(level)+'|'+Math.round(Number(price));
  }
  function readBuyPostReceipts(){
    const x=get(BUY_POST_SENT_KEY,{});
    return x&&typeof x==='object'&&!Array.isArray(x)?x:{};
  }
  function alreadyDeliveredPosts(meta){
    if(meta?.type!=='buy_bundle')return false;
    const all=(meta.posts||[]).map(p=>buyPostReceiptKey(p,meta.level,meta.price));
    if(!all.length || all.some(k=>!k))return false; // 등록번호가 불확실하면 기존 제목 규칙 우선
    const saved=readBuyPostReceipts(),unknown=readUnknownLevelSent();
    return all.every(k=>Boolean(saved[k])||Boolean(unknown[k.split('|')[0]+'|'+Math.round(Number(meta.price))]));
  }
  function rememberDeliveredPosts(rows,at){
    const stored=readBuyPostReceipts();
    for(const row of rows){
      const m=row?.validation;
      if(m?.type!=='buy_bundle')continue;
      for(const post of (m.posts|| (m.post?[m.post]:[]))){
        const key=buyPostReceiptKey(post,m.level,m.price);
        if(key)stored[key]=at;
      }
    }
    const keep=Object.entries(stored).filter(([,t])=>at-Number(t)<90*86400000)
      .sort((a,b)=>Number(b[1])-Number(a[1])).slice(0,20000);
    put(BUY_POST_SENT_KEY,Object.fromEntries(keep));
  }
  function rememberDeliveredUnknownLevels(rows,at){
    const stored=readUnknownLevelSent();
    for(const row of rows){
      const m=row?.validation;
      if(m?.type!=='level_unknown')continue;
      const reg=String(m.post?.registrationNumber||'');
      if(/^20\d{14}$/.test(reg))stored[reg+'|'+Math.round(Number(m.price))]=at;
    }
    const kept=Object.entries(stored).filter(([,t])=>at-Number(t)<90*86400000)
      .sort((a,b)=>Number(b[1])-Number(a[1])).slice(0,12000);
    put(UNKNOWN_LEVEL_SENT_KEY,Object.fromEntries(kept));
  }
  // 구버전 수신 완료 가격/서버 기록은 제목을 확인할 수 없어 새 중복키로 이관하지 않는다.
  // 서로 다른 제목의 새 경쟁글을 놓치는 것보다 최초 1회 재평가하는 것이 안전하다.
  function buyPriceIdentity(level,price){return String(level)+'|'+Math.round(Number(price));}
  // v2.8.7.1 동일 상품의 레벨 표기 차이로 같은 제목·가격이 재알림되는 문제 방지.
  // '10겁', '10작', '10겁작'은 서로 구별하고, 나머지 제목 문구는 보존한다.
  function normalizedBuyTitle(title){
    let s=titleOnly(title||'').normalize('NFKC')
      .toLocaleLowerCase('ko-KR')
      .replace(/[\p{White_Space}\u200B-\u200D\uFEFF]/gu,'')
      .replace(/[\p{P}\p{S}]/gu,'');
    // 아이템매니아 회원 상태가 시간 바로 뒤에 붙은 경우를 제거.
    s=s.replace(/(?:방금|\d{1,4}(?:분|시간|일))전(?:접속중|오프라인|우수회원)+$/u,'');
    // 복수 유형의 동의어는 단일 종류보다 먼저 정규화한다.
    s=s.replace(/(8|9|10)(?:렙|레벨|lv)?(?:겁화작열|겁화와작열|겁화및작열|겁작)/gu,'$1겁작');
    // '레벨'이 쓰인 같은 겁/작 구매글도 표기만 다르다는 이유로 재알림하지 않음.
    s=s.replace(/(8|9|10)(?:렙|레벨|lv)(?=겁(?:화)?|작(?:열)?)/gu,'$1');
    s=s.replace(/(8|9|10)겁화/gu,'$1겁').replace(/(8|9|10)작열/gu,'$1작');
    return s;
  }
  function titleSignature(title,fallbackId=''){
    const raw=normalizedBuyTitle(title);
    if(!raw || raw==='미확인' || raw.length<3)return 'unverified-'+hash(String(fallbackId||title||'미확인'));
    // 서로 다른 제목을 충돌로 합칠 확률을 줄이기 위해 양방향 해시를 함께 사용한다.
    return hash(raw)+'-'+hash([...raw].reverse().join(''));
  }
  function buyTitleIdentity(level,price,title,fallbackId=''){
    return buyPriceIdentity(level,price)+'|'+titleSignature(title,fallbackId);
  }
  function rememberTitleLabel(key,title){
    const found=get(BUY_TITLE_LABEL_KEY,{})||{};
    found[key]=titleOnly(title||'미확인').slice(0,120);
    const keys=Object.keys(found);
    if(keys.length>2500)for(const k of keys.slice(0,keys.length-2500))delete found[k];
    put(BUY_TITLE_LABEL_KEY,found);
  }
  function readBuyTitleSent(){
    const x=get(BUY_TITLE_SENT_KEY,null);
    const store=x?.version===1&&x.items?x:{version:1,items:{}};
    let changed=false;
    for(const [id,time] of Object.entries(readDigest().sent||{})){
      if(!id.startsWith('newtitle:'))continue;
      const key=id.slice('newtitle:'.length);
      if(!store.items[key]){store.items[key]=Number(time)||Date.now();changed=true;}
    }
    if(changed)put(BUY_TITLE_SENT_KEY,store);
    return store;
  }
  // v2.8.8.7: 텔레그램에 실제 표시되는 서버·레벨·개당 가격을 신규 구매가 알림 단위로 삼는다.
  // 제목·계정·등록번호가 달라도 동일 서버/레벨/가격은 다시 보내지 않는다.
  // 다른 서버 또는 실제로 다른 단가는 각각 새로운 기회로 인정한다.
  const BUY_SERVER_PRICE_SENT_KEY='buy_sent_server_level_price_v2887';
  function buyServerPriceReceiptKey(server,level,price){
    const s=serverKey(server),l=String(level),p=Number(price);
    return s && ['8','9','10'].includes(l) && Number.isFinite(p) && p>0
      ? s+'|'+l+'|'+Math.round(p) : '';
  }
  function readBuyServerPriceSent(){
    const x=get(BUY_SERVER_PRICE_SENT_KEY,{});
    return x && typeof x==='object' && !Array.isArray(x)?x:{};
  }
  function unsentBuyServerSummaries(meta,summaries,sent=readBuyServerPriceSent(),reserved=new Set()){
    if(meta?.type!=='buy_bundle')return summaries||[];
    return (summaries||[]).filter(s=>{
      const key=buyServerPriceReceiptKey(s.server,meta.level,meta.price);
      return key && !sent[key] && !reserved.has(key);
    });
  }
  function rememberDeliveredBuyServers(rows,at){
    const saved=readBuyServerPriceSent();let changed=false;
    for(const row of rows){
      const meta=row?.validation;
      if(meta?.type!=='buy_bundle')continue;
      for(const s of row.serverSummaries||[]){
        const key=buyServerPriceReceiptKey(s.server,meta.level,meta.price);
        if(key){saved[key]=at;changed=true;}
      }
    }
    if(changed){
      // 서버·가격별 1회 기록은 시간 만료로 초기화하지 않는다.
      const kept=Object.entries(saved).sort((a,b)=>Number(b[1])-Number(a[1])).slice(0,20000);
      put(BUY_SERVER_PRICE_SENT_KEY,Object.fromEntries(kept));
    }
  }
  function migrateOldBuyServerReceipts(){
    const marker='v2887_server_price_sent_migrated';
    if(get(marker,false))return;
    const saved=readBuyServerPriceSent();let changed=false;
    // 설치 직후 106,000원처럼 이미 수신했던 알림이 재전송되지 않도록
    // 지난 텔레그램 성공 진단 기록(레벨·가격·첫 서버가 포함됨)에서 복구한다.
    for(const entry of readAlertJournal()){
      if(entry?.stage!=='텔레그램 성공' || !String(entry.id||'').startsWith('newtitle:'))continue;
      const key=buyServerPriceReceiptKey(entry.server,entry.level,entry.price);
      if(key && !saved[key]){saved[key]=Number(entry.time)||Date.now();changed=true;}
    }
    if(changed)put(BUY_SERVER_PRICE_SENT_KEY,saved);
    put(marker,true);
  }
  // 가격 하락은 등록번호/제목/이전 가격이 아닌 서버·레벨·새 가격으로 1회만 알린다.
  // 신규 구매가의 영수증과는 분리해 두 알림 종류가 서로를 차단하지 않게 한다.
  const GENERAL_DROP_SENT_KEY='general_drop_sent_server_level_price_v2889';
  function generalDropReceiptKey(server,level,price){
    return buyServerPriceReceiptKey(server,level,price);
  }
  function readGeneralDropSent(){
    const saved=get(GENERAL_DROP_SENT_KEY,{});
    return saved && typeof saved==='object' && !Array.isArray(saved)?saved:{};
  }
  function rememberDeliveredGeneralDrops(rows,at){
    const saved=readGeneralDropSent();let changed=false;
    for(const row of rows){
      const m=row?.validation;
      if(m?.type!=='competitor_price_drop'||m?.sourceLabel!=='일반 경쟁자')continue;
      const key=m.generalDropReceiptKey||generalDropReceiptKey(m.posts?.[0]?.server,m.level,m.price);
      if(key){saved[key]=at;changed=true;}
    }
    if(changed){
      const kept=Object.entries(saved).sort((a,b)=>Number(b[1])-Number(a[1])).slice(0,20000);
      put(GENERAL_DROP_SENT_KEY,Object.fromEntries(kept));
    }
  }
  function migrateOldGeneralDropReceipts(){
    const marker='v2889_general_drop_sent_migrated';
    if(get(marker,false))return;
    const saved=readGeneralDropSent();let changed=false;
    // 이전 버전에서 이미 보낸 알림을 재전송하지 않도록 성공 진단 기록을 가져온다.
    for(const entry of readAlertJournal()){
      if(entry?.stage!=='텔레그램 성공'||!String(entry.id||'').startsWith('drop:'))continue;
      const key=generalDropReceiptKey(entry.server,entry.level,entry.price);
      if(key&&!saved[key]){saved[key]=Number(entry.time)||Date.now();changed=true;}
    }
    if(changed)put(GENERAL_DROP_SENT_KEY,saved);
    put(marker,true);
  }
  function sentForTitle(key){return !!readBuyTitleSent().items[key];}
  function readUserAcks(){
    const x=get(BUY_ACK_KEY,null);
    return x?.version===2&&x.prices?x:{version:2,prices:{}};
  }
  // 확인 버튼 기능을 제거하더라도 과거 확인한 글은 '이미 발송한 글'로 1회 이관한다.
  // 기록을 초기화하면 업데이트 직후 동일 제목·가격 재등록이 다시 울릴 수 있다.
  function preserveLegacyAckReceipts(){
    if(get('v2886_legacy_ack_receipts_applied',false))return;
    const sent=readBuyTitleSent(),legacy=readUserAcks().prices;
    let changed=false;
    for(const [key,record] of Object.entries(legacy)){
      if(!/^(8|9|10)\|\d{1,10}\|[a-z0-9-]{3,35}(?:--owner-[a-z0-9-]+)?$/.test(key))continue;
      if(sent.items[key])continue;
      sent.items[key]=Math.max(1,Number(record?.at)||Date.now());
      changed=true;
    }
    if(changed)put(BUY_TITLE_SENT_KEY,sent);
    put('v2886_legacy_ack_receipts_applied',true);
  }
  // v2.8.6.4: 이전 버전은 제목 뒤의 '13분 전우수회원'을 실제 제목으로 취급하여
  // 이미 전송한 13/14/15분 글도 각각 다른 키로 기록했다. 단순히 파서만 고치면
  // 업데이트 직후 동일 매물이 또 알릴 수 있으므로 발송 성공·사용자 확인 기록과
  // 발송 대기함을 새로운 안정된 제목 키로 병합한다. 전체 가격 기록을 초기화하지 않는다.
  function migrateTimeSuffixTitleHistory(){
    const labels=get(BUY_TITLE_LABEL_KEY,{})||{},sent=readBuyTitleSent();
    const acks=readUserAcks(),digest=readDigest(),semantic=readSemanticSent();
    const remap=new Map();
    for(const [oldKey,label] of Object.entries(labels)){
      if(String(oldKey).includes('--owner-'))continue;
      const match=String(oldKey).match(/^(8|9|10)\|(\d+)\|([a-z0-9-]+)$/);
      if(!match||!label)continue;
      const current=buyTitleIdentity(match[1],Number(match[2]),label);
      if(current!==oldKey)remap.set(oldKey,current);
    }
    // 이전 저장된 확인 기록 또는 대기함에만 제목이 남아 있는 경우도 복구.
    for(const [oldKey,entry] of Object.entries(acks.prices||{})){
      if(String(oldKey).includes('--owner-'))continue;
      const match=String(oldKey).match(/^(8|9|10)\|(\d+)\|([a-z0-9-]+)$/);
      if(match&&entry?.title){
        const current=buyTitleIdentity(match[1],Number(match[2]),entry.title);
        if(current!==oldKey)remap.set(oldKey,current);
      }
    }
    for(const row of Object.values(digest.items||{})){
      const m=row?.validation;
      if(m?.type==='buy_bundle'&&m.titleKey&&m.title&&!String(m.titleKey).includes('--owner-')){
        const current=buyTitleIdentity(m.level,m.price,m.title);
        if(current!==m.titleKey)remap.set(m.titleKey,current);
      }
    }
    let updated=0,merged=0;
    for(const [oldKey,newKey] of remap){
      const title=labels[oldKey]||acks.prices?.[oldKey]?.title||'미확인';
      if(!labels[newKey]&&title!=='미확인')labels[newKey]=titleOnly(title).slice(0,120);
      if(sent.items[oldKey]){
        sent.items[newKey]=Math.max(Number(sent.items[newKey])||0,Number(sent.items[oldKey])||0);
        updated++;
      }
      if(acks.prices?.[oldKey]){
        const prior=acks.prices[oldKey];
        if(!acks.prices[newKey]||Number(prior.at)>Number(acks.prices[newKey].at))
          acks.prices[newKey]={...prior,title:titleOnly(prior.title||title)};
        updated++;
      }
      if(digest.sent?.['newtitle:'+oldKey]){
        digest.sent['newtitle:'+newKey]=Math.max(Number(digest.sent['newtitle:'+newKey])||0,Number(digest.sent['newtitle:'+oldKey])||0);
        updated++;
      }
      if(semantic['buy:'+oldKey]){
        semantic['buy:'+newKey]=Math.max(Number(semantic['buy:'+newKey])||0,Number(semantic['buy:'+oldKey])||0);
        updated++;
      }
      const oldId='newtitle:'+oldKey,newId='newtitle:'+newKey;
      if(digest.items?.[oldId]){
        const oldRow=digest.items[oldId];
        const currentRow=digest.items[newId];
        if(currentRow){
          const posts=[...(currentRow.validation?.posts||[]),...(oldRow.validation?.posts||[])];
          const seen=new Set();
          currentRow.validation.posts=posts.filter(x=>{
            const key=String(x.registrationNumber||'')+'|'+serverKey(x.server||'');
            if(seen.has(key))return false;seen.add(key);return true;
          }).slice(0,300);
        }else{
          oldRow.validation.titleKey=newKey;
          oldRow.validation.title=titleOnly(oldRow.validation.title||title);
          digest.items[newId]=oldRow;
        }
        delete digest.items[oldId];merged++;
      }
    }
    // 이미 확인/발송된 제목의 예전 대기 건은 이관과 동시에 취소한다.
    for(const [id,row] of Object.entries(digest.items||{})){
      const m=row?.validation;
      if(m?.type!=='buy_bundle'||!m.titleKey)continue;
      const current=String(m.titleKey).includes('--owner-') ? m.titleKey :
        buyTitleIdentity(m.level,m.price,m.title||labels[m.titleKey]||'',m.posts?.[0]?.registrationNumber||'');
      if(m.title&&current!==m.titleKey){
        const replacement='newtitle:'+current;
        if(id!==replacement){
          if(!digest.items[replacement])digest.items[replacement]=row;
          delete digest.items[id];merged++;
        }
        m.titleKey=current;m.title=titleOnly(m.title);
      }
      if(sent.items[m.titleKey]||acks.prices[m.titleKey]){
        delete digest.items['newtitle:'+m.titleKey];merged++;
      }
    }
    put(BUY_TITLE_SENT_KEY,sent);
    put(BUY_ACK_KEY,acks);
    put(BUY_TITLE_LABEL_KEY,labels);
    put(SEMANTIC_SENT_KEY,semantic);
    if(merged||updated){
      digest.nextDue=Object.keys(digest.items).length?Math.min(Number(digest.nextDue)||Date.now()+5000,Date.now()+5000):0;
      put(PRICE_DIGEST_KEY,digest);
      journalAlert('이전 제목 기록 통합','title_migration',{reason:'기존 성공/확인 '+updated+'건, 대기함 정리 '+merged+'건'});
    }
  }
  function rememberDeliveredTitles(rows,at){
    const store=readBuyTitleSent();let changed=false;
    for(const row of rows){
      const m=row?.validation;
      if(m?.type!=='buy_bundle'||!m.titleKey)continue;
      store.items[m.titleKey]=at;changed=true;
      rememberTitleLabel(m.titleKey,m.title);
    }
    if(changed)put(BUY_TITLE_SENT_KEY,store);
  }
  // 신규 알림에는 확인 버튼을 붙이지 않는다. 기존 전송/중복 차단 기록만 유지한다.
  let ackPolling=false;
  async function pollTelegramAcks(){
    if(ackPolling||!settings.telegramEnabled||!settings.telegramToken||!settings.telegramChatId)return;
    ackPolling=true;
    try{
      const handler=async()=>{
        const state=get(TG_ACK_POLL_KEY,{})||{},now=Date.now();
        if(state.tokenKey && state.tokenKey!==hash(settings.telegramToken+'|'+settings.telegramChatId))state.offset=0;
        if(now<(Number(state.nextPollAt)||0))return;
        const key=hash(settings.telegramToken+'|'+settings.telegramChatId);
        const updates=await telegramApi('getUpdates',{offset:Number(state.offset)||0});
        let offset=Number(state.offset)||0;
        for(const update of updates){
          offset=Math.max(offset,(Number(update.update_id)||0)+1);
          const c=update.callback_query;
          if(!c||(!String(c.data||'').startsWith('imgemack:') &&
                  !String(c.data||'').startsWith('imgemprice:')))continue;
          if(String(c.message?.chat?.id)!==String(settings.telegramChatId) ||
              String(c.from?.id)!==String(settings.telegramChatId))continue;
          if(c.data==='imgemprice:show'){
            // 이미지 업로드가 길어지는 동안 페이지가 이동해도 버튼을 중복 처리하지 않는다.
            put(TG_ACK_POLL_KEY,{tokenKey:key,offset,
              nextPollAt:Date.now()+3500,lastSuccessAt:Date.now()});
            try{
              await telegramApi('answerCallbackQuery',{callback_query_id:c.id,
                text:'📊 내 가격표 사진을 만들고 있습니다.',show_alert:false});
            }catch(e){console.warn('[IM EASY] 가격표 버튼 응답',safeError(e.message));}
            try{
              const sent=await respondOwnPriceCard();
              runtime.telegramStatus='✅ 내 가격 현황 사진 '+sent.message_id+' 전송 완료';
            }catch(e){
              const error=safeError(e.message);
              runtime.telegramStatus='⚠️ 내 가격 현황 사진 전송 실패: '+error;
              try{await telegramSend('⚠️ 내 가격표를 보내지 못했습니다.\n'+error,
                {reply_markup:ownPriceCardButtons()});}
              catch(sendError){console.warn('[IM EASY] 가격표 실패 안내',safeError(sendError.message));}
            }
            updateUi();continue;
          }
          if(String(c.data||'').startsWith('imgemack:')){
            // 옛 텔레그램 메시지의 버튼도 기존 기록을 수정하지 않는다.
            try{await telegramApi('answerCallbackQuery',{callback_query_id:c.id,
              text:'확인 버튼 기능이 제거됐습니다. 중복 알림은 자동 차단됩니다.',show_alert:false});}
            catch(e){console.warn('[IM EASY] 과거 확인 버튼 안내',safeError(e.message));}
            continue;
          }
        }
        put(TG_ACK_POLL_KEY,{tokenKey:key,offset,nextPollAt:Date.now()+3500,lastSuccessAt:Date.now()});
      };
      if(navigator.locks?.request)await navigator.locks.request('im_gem_ack_updates_v285',handler);
      else await handler();
    }catch(e){
      runtime.telegramStatus='⚠️ 텔레그램 버튼 수신 실패: '+safeError(e.message);
      journalAlert('텔레그램 버튼 조회 실패','telegram_buttons',{reason:e.message});updateUi();
    }finally{ackPolling=false;}
  }
  // 서로 다른 코드 경로(또는 매물 목록 페이지/탭)에서 동일한 실제 사건을
  // 다른 큐 ID로 넣어도 재전송을 막는다. 금액이 같고 제목이 다르면 별개 사건이다.
  const SEMANTIC_SENT_KEY='alert_semantic_receipts_v2861';
  function semanticIdentity(id,row){
    const m=row?.validation;
    if(m?.type==='sell_single')return 'sell:'+hash(String(m.level)+'|'+Math.round(Number(m.price))+'|'+
      serverKey(m.posts?.[0]?.server||'')+'|'+titlePattern({title:m.title||''}));
    if(m?.competitorDropKey)return 'pricedrop:'+String(m.competitorDropKey);
    if(m?.type==='buy_bundle')return 'buy:'+String(m.titleKey||buyTitleIdentity(m.level,m.price,m.title));
    if(m?.type==='watched_relist_drop')return 'badgerelist:'+String(id||'');
    if(m?.type==='level_unknown')return String(id||'');
    const raw=String(id||'');
    // 경쟁 배지/일반 하락 묶음은 등록번호 목록이 바뀌어도 같은 가격 변동을 중복 전송하지 않는다.
    if(raw.startsWith('drop:'))return 'drop:'+raw.slice(5).split(':')[0];
    if(raw.startsWith('badge:')){
      const parts=raw.slice(6).split('|');
      return parts.length>=4?'badge:'+parts.slice(0,4).join('|'):raw;
    }
    return raw;
  }
  function semanticExpiry(semantic){
    return semantic.startsWith('badgerelist:')?30*86400000:
      semantic.startsWith('sell:')?30*86400000:
      semantic.startsWith('levelunknown:')?90*86400000:
      semantic.startsWith('buy:')?90*86400000:
      semantic.startsWith('pricedrop:')?30*86400000:
      (semantic.startsWith('drop:')||semantic.startsWith('badge:'))?15*60000:0;
  }
  function readSemanticSent(){
    const v=get(SEMANTIC_SENT_KEY,{});
    return v&&typeof v==='object'&&!Array.isArray(v)?v:{};
  }
  function isRecentlySentSemantic(semantic,at=Date.now(),stored=null){
    const ttl=semanticExpiry(semantic);
    if(!ttl)return false;
    const t=Number((stored||readSemanticSent())[semantic])||0;
    return t>0&&at-t<ttl;
  }
  function markSemanticsSent(rows,at){
    const stored=readSemanticSent();
    for(const row of rows)stored[semanticIdentity(row.id,row)]=at;
    const kept=Object.entries(stored).filter(([k,t])=>at-Number(t)<Math.max(semanticExpiry(k),86400000));
    kept.sort((a,b)=>Number(b[1])-Number(a[1]));
    put(SEMANTIC_SENT_KEY,Object.fromEntries(kept.slice(0,10000)));
  }
  const PRICE_DIGEST_KEY='price_digest_outbox_v284';
  const PRICE_DIGEST_WINDOW_MS=60000;
  const DIAG_HISTORY_KEY='scan_diagnostics_v284';
  let flushingDigest=false;
  function readDigest(){
    const value=get(PRICE_DIGEST_KEY,null);
    return value && value.version===1 && value.items && typeof value.items==='object'
      ?value:{version:1,items:{},sent:{},nextDue:0,claim:null};
  }

  // v2.8.4.9 — 로컬 감사 로그. 토큰/채팅 ID/URL은 저장하지 않고 알림 생애주기만 기록.
  const ALERT_JOURNAL_KEY='alert_journal_v2849';
  const ALERT_JOURNAL_LIMIT=800;
  const ALERT_JOURNAL_DAYS=21;
  const safeError=t=>String(t||'').replace(/\d{5,12}:[A-Za-z0-9_-]{15,}/g,'[BOT_TOKEN]')
    .replace(/https?:\/\/\S+/g,'[URL]').slice(0,180);
  function readAlertJournal(){
    const v=get(ALERT_JOURNAL_KEY,[]);
    return Array.isArray(v)?v:[];
  }
  function journalAlert(stage,id,details={}){
    const now=Date.now();
    const row={time:now,stage:String(stage).slice(0,40),
      id:String(id||'').slice(0,160),
      level:String(details.level||'').slice(0,5),
      price:details.price!=null && Number.isFinite(Number(details.price))?Number(details.price):null,
      server:String(details.server||'').slice(0,45),
      reason:safeError(details.reason),
      attempt:Number(details.attempt)||0,
      retryAt:Number(details.retryAt)||0,
      qty:Number(details.qty)||0};
    const saved=readAlertJournal();
    // 여러 서버/탭에서 똑같은 판단을 30초마다 기록해 로그가 폭발하지 않도록 한다.
    const prior=[...saved.slice(-150)].reverse().find(x=>x.stage===row.stage &&
      x.id===row.id && x.reason===row.reason && now-(x.lastAt||x.time)<5*60000);
    if(prior){prior.repeats=(prior.repeats||1)+1;prior.lastAt=now;}
    else saved.push(row);
    put(ALERT_JOURNAL_KEY,saved.filter(x=>x && now-(Number(x.time)||now)<ALERT_JOURNAL_DAYS*86400000).slice(-ALERT_JOURNAL_LIMIT));
  }
  function alertDiagnosticReport(){
    const box=readDigest(),journal=readAlertJournal();
    const pending=Object.entries(box.items).map(([id,p])=>({id,createdAt:Number(p.createdAt)||0,
      retries:Number(p.retries)||0,nextTryAt:Number(p.nextTryAt)||0,
      level:p.validation?.level||'',price:p.validation?.price||null})).sort((a,b)=>a.createdAt-b.createdAt);
    const lines=['ItemMania Gem Tracker v'+VERSION+' · 알림 생애주기 진단',
      '※ 봇 토큰·채팅 ID·페이지 URL 미포함',
      '텔레그램 설정: '+(settings.telegramEnabled?'ON':'OFF')+' / 연결 정보: '+(settings.telegramToken&&settings.telegramChatId?'있음':'없음'),
      '이전 버전 확인 기록: '+Object.keys(readUserAcks().prices).length+'개 (발송 이력으로 이관, 추가 차단 없음) / 제목별 전송 성공: '+Object.keys(readBuyTitleSent().items).length+'개 / 신규 구매가 1회 기록: '+Object.keys(readBuyServerPriceSent()).length+'개 / 일반 하락 1회 기록: '+Object.keys(readGeneralDropSent()).length+'개',
      '대기 '+pending.length+'건 / 성공확인 기록 '+Object.keys(box.sent||{}).length+'건 / 가격별 성공이력 '+Object.keys(readAckedBuyPrices().prices||{}).length+'건',
      '대기함 점유: '+(box.claim?'발송 시도 중(재시도 여부 확인 가능)':'없음'),
      '\\n[알림 대기 목록]'];
    for(const p of pending.slice(0,40))
      lines.push(p.id+' / '+p.level+'레벨 '+(p.price==null?'가격 미확인':won(Number(p.price)))+
        ' / 대기 '+(p.createdAt?new Date(p.createdAt).toLocaleString('ko-KR'):'-')+
        ' / 실패 '+p.retries+'회 / 다음 시도 '+(p.nextTryAt?new Date(p.nextTryAt).toLocaleTimeString('ko-KR'):'예정'));
    if(!pending.length)lines.push('없음');
    lines.push('\\n[최근 알림 판단 · 최대 100건]');
    for(const x of journal.slice(-100).reverse()){
      lines.push(new Date(x.lastAt||x.time).toLocaleString('ko-KR')+' / '+x.stage+
        ' / '+x.level+'레벨 '+(x.price==null?'':won(Number(x.price)))+
        (x.server?' / '+x.server:'')+' / '+x.id+(x.reason?' / '+x.reason:'')+
        (x.repeats>1?' / 반복 '+x.repeats+'회':''));
    }
    if(!journal.length)lines.push('아직 기록 없음. 다음 정상 검사를 기다리세요.');
    lines.push('\\n[참고] 정상 검사에서 매물·가격이 검증되어야 발송합니다. 네트워크 오류로 결과를 못 받은 발송은 중복 가능성이 있습니다.');
    return lines.join('\\n');
  }

  const digestKey=text=>hash(String(text));
  async function withDigestLock(action){
    if(navigator.locks?.request){
      return navigator.locks.request('im_gem_price_digest_v284',action);
    }
    return action(); // navigator.locks 미지원 브라우저는 저장소 리스 기반 최선 노력
  }
  // 가격하락 중 '내 가격과 정확히 같은 가격으로 내려온 경우'만 첫 감지 후 1시간 모아서 보낸다.
  // 1시간 누적은 일반 알림 1분 대기함과 분리해, 즉시 알림이 요약을 앞당기지 못하게 한다.
  const EQUAL_DROP_HOURLY_KEY='equal_price_drop_hourly_v2881';
  const EQUAL_DROP_HOUR_MS=60*60000;
  let flushingEqualDrops=false;
  function readEqualDropHourly(){
    const s=get(EQUAL_DROP_HOURLY_KEY,null);
    return s?.version===1 && s.buckets && typeof s.buckets==='object' &&
      !Array.isArray(s.buckets) ? s : {version:1,buckets:{},sent:{},claim:null,nextTryAt:0,retries:0};
  }
  function equalDropPending(){
    return Object.values(readEqualDropHourly().buckets).reduce((n,b)=>n+Object.keys(b.events||{}).length,0);
  }
  function equalDropNextDue(){
    const starts=Object.values(readEqualDropHourly().buckets)
      .filter(b=>Object.keys(b.events||{}).length && Number.isFinite(Number(b.startAt)) && Number(b.startAt)>0)
      .map(b=>Number(b.startAt)+EQUAL_DROP_HOUR_MS);
    return starts.length?Math.min(...starts):0;
  }
  function priceDropComparison(item){
    const basis=buyThresholdFor(item);
    if(basis.unverified || !Number.isFinite(Number(basis.value)) || Number(basis.value)<=0)return 'other';
    const price=Math.round(Number(item.unitPrice)),mine=Math.round(Number(basis.value));
    return price===mine?'equal':price>mine?'above':'below';
  }
  async function queueHourlyEqualDrop(event){
    checkMonitorResume();
    const now=Date.now(),semantic='pricedrop:'+event.competitorDropKey;
    if(isRestartQuiet()){
      rememberRestartIgnoredAlert(semantic,now);
      journalAlert('재시작 초기 동일가 하락 제외',semantic,{level:event.level,price:event.price});
      return false;
    }
    if(isRestartIgnoredAlert(semantic,now) ||
       !settings.telegramEnabled || !settings.telegramToken || !settings.telegramChatId)return false;
    return withDigestLock(()=>{
      const state=readEqualDropHourly();
      if(Number(state.sent?.[semantic])>0 && now-Number(state.sent[semantic])<30*86400000)return false;
      if(isRecentlySentSemantic(semantic,now))return false;
      const active=Object.entries(state.buckets).find(([,b])=>
        Number(b.startAt)>0 && now>=Number(b.startAt) && now-Number(b.startAt)<EQUAL_DROP_HOUR_MS);
      const slot=active?.[0]||String(now);
      if(!state.buckets[slot])state.buckets[slot]={startAt:now,events:{}};
      const bucket=state.buckets[slot];
      if(bucket.events[semantic])return true;
      bucket.events[semantic]={...event,semantic,seenAt:now};
      // 1시간 가격 변경은 식별 가능한 사건당 1건만. 메모리 상한도 적용한다.
      if(Object.keys(bucket.events).length>600){
        const entries=Object.entries(bucket.events).sort((a,b)=>a[1].seenAt-b[1].seenAt);
        bucket.events=Object.fromEntries(entries.slice(-600));
      }
      state.buckets=Object.fromEntries(Object.entries(state.buckets)
        .sort((a,b)=>Number(b[0])-Number(a[0])).slice(0,48));
      put(EQUAL_DROP_HOURLY_KEY,state);
      journalAlert('동일가 하락 1시간 요약 대기',semantic,
        {level:event.level,price:event.price,server:event.server,
          reason:'최초 감지 1시간 후 · '+new Date(bucket.startAt+EQUAL_DROP_HOUR_MS).toLocaleTimeString('ko-KR')+' 예정'});
      return true;
    });
  }
  function equalDropHourlyMessage(events,hourCount){
    const grouped=new Map();
    for(const e of events){
      const k=[e.level,serverKey(e.server),e.source,e.badge||''].join('|');
      if(!grouped.has(k))grouped.set(k,{...e,count:0,minPrice:e.price,maxPrevious:e.oldPrice});
      const g=grouped.get(k);
      g.count++;g.minPrice=Math.min(g.minPrice,Number(e.price));
      g.maxPrevious=Math.max(g.maxPrevious,Number(e.oldPrice));
      if(Number(e.seenAt)>=Number(g.seenAt)){g.seenAt=e.seenAt;g.title=e.title;}
    }
    const head=['📉 <b>내 매입가와 같아진 경쟁가</b>',
      '지난 1시간  ·  '+events.length+'건 / '+grouped.size+'개 묶음'+
        (hourCount>1?' · '+hourCount+'시간분 통합':'')];
    const sorted=[...grouped.values()].sort((a,b)=>Number(b.seenAt)-Number(a.seenAt));
    let shown=0;
    for(const g of sorted){
      const line='\n<b>'+escapeTelegramHtml(g.level)+'레벨  |  '+escapeTelegramHtml(won(g.minPrice))+'</b>  '+
        escapeTelegramHtml(g.server)+(g.count>1?' · '+g.count+'건':'')+'\n'+
        '  '+escapeTelegramHtml(won(g.maxPrevious))+' → '+escapeTelegramHtml(won(g.minPrice))+
        (g.badge?' · '+escapeTelegramHtml(g.badge):'');
      if(head.join('\n').length+line.length>3300 || shown>=35)break;
      head.push(line);shown++;
    }
    if(sorted.length>shown)head.push('그 외 '+(sorted.length-shown)+'개 묶음은 메시지 길이 제한으로 생략');
    return head.join('\n');
  }
  async function flushEqualDropHourly(){
    checkMonitorResume();
    if(flushingEqualDrops || isRestartQuiet() || !settings.telegramEnabled ||
       !settings.telegramToken || !settings.telegramChatId)return;
    flushingEqualDrops=true;
    try{
      await withDigestLock(async()=>{
        const now=Date.now(),state=readEqualDropHourly();
        if(now<(Number(state.nextTryAt)||0))return;
        const due=Object.entries(state.buckets).filter(([,b])=>Number(b.startAt)+EQUAL_DROP_HOUR_MS<=now)
          .sort((a,b)=>Number(a[0])-Number(b[0]));
        if(!due.length)return;
        if(state.claim && now-Number(state.claim.at||0)<45000)return;
        const events=due.flatMap(([,b])=>Object.values(b.events||{}));
        if(!events.length){for(const [slot] of due)delete state.buckets[slot];put(EQUAL_DROP_HOURLY_KEY,state);return;}
        const claim={id:'equal-hour-'+now+'-'+Math.random().toString(36).slice(2,9),at:now};
        state.claim=claim;put(EQUAL_DROP_HOURLY_KEY,state);
        await new Promise(resolve=>setTimeout(resolve,300));
        if(readEqualDropHourly().claim?.id!==claim.id)return;
        try{
          const receipt=await telegramSend(equalDropHourlyMessage(events,due.length),{parse_mode:'HTML'});
          const latest=readEqualDropHourly();
          if(latest.claim?.id!==claim.id){
            journalAlert('동일가 요약 발송 확인 불가','equal-hour',{reason:'다른 탭에서 잠금 변경'});
            return;
          }
          const sentAt=Date.now();
          for(const e of events)latest.sent[e.semantic]=sentAt;
          for(const [slot] of due)delete latest.buckets[slot];
          latest.sent=Object.fromEntries(Object.entries(latest.sent)
            .filter(([,t])=>sentAt-Number(t)<30*86400000)
            .sort((a,b)=>Number(b[1])-Number(a[1])).slice(0,8000));
          const semantics=readSemanticSent();
          for(const e of events)semantics[e.semantic]=sentAt;
          put(SEMANTIC_SENT_KEY,Object.fromEntries(Object.entries(semantics)
            .filter(([k,t])=>sentAt-Number(t)<Math.max(semanticExpiry(k),86400000)).slice(-10000)));
          latest.claim=null;latest.retries=0;latest.nextTryAt=0;
          put(EQUAL_DROP_HOURLY_KEY,latest);
          runtime.telegramStatus='✅ 동일가 하락 1시간 요약 '+events.length+'건 · 텔레그램 '+receipt.message_id;
          journalAlert('동일가 하락 요약 성공','equal-hour',{reason:'Telegram message_id '+receipt.message_id+' / '+events.length+'건'});
        }catch(e){
          const latest=readEqualDropHourly();
          if(latest.claim?.id===claim.id){
            latest.claim=null;latest.retries=(Number(latest.retries)||0)+1;
            latest.nextTryAt=Date.now()+Math.min(30*60000,30000*Math.pow(2,Math.min(6,latest.retries-1)));
            put(EQUAL_DROP_HOURLY_KEY,latest);
          }
          journalAlert('동일가 하락 요약 재시도','equal-hour',{reason:safeError(e.message)});
        }
      });
    }catch(e){console.warn('[IM EASY] 동일가 하락 시간별 요약',safeError(e.message));}
    finally{flushingEqualDrops=false;updateUi();}
  }
  // 일반 경쟁자 구매가 하락은 높음/낮음/동일가 구분 없이 첫 감지부터 1시간 모은다.
  // 지정 경쟁자의 즉시 알림 및 기존 '내 가격과 같아짐' 모음과 저장소를 분리한다.
  const GENERAL_DROP_HOURLY_KEY='general_competitor_drop_hourly_v2890';
  const GENERAL_DROP_HOUR_MS=60*60000;
  let flushingGeneralDrops=false;
  function readGeneralDropHourly(){
    const value=get(GENERAL_DROP_HOURLY_KEY,null);
    return value?.version===1 && value.buckets && typeof value.buckets==='object' &&
      !Array.isArray(value.buckets) ? value :
      {version:1,buckets:{},sent:{},claim:null,nextTryAt:0,retries:0};
  }
  function generalDropPending(){
    return Object.values(readGeneralDropHourly().buckets)
      .reduce((n,b)=>n+Object.keys(b.events||{}).length,0);
  }
  // 발송 대기함 → 1시간 모음 이관에서도 호출하므로 별도 락을 재귀 호출하지 않는다.
  // 호출자는 withDigestLock 내부 또는 최초 시작 이전이어야 한다.
  function addGeneralDropHourly(event){
    const now=Date.now(),receiptKey=event.receiptKey||
      generalDropReceiptKey(event.server,event.level,event.price);
    if(!receiptKey || readGeneralDropSent()[receiptKey])return false;
    const semantic='pricedrop:'+hash('drop:once:'+receiptKey);
    if(isRecentlySentSemantic(semantic,now))return false;
    const state=readGeneralDropHourly();
    if(state.sent?.[receiptKey])return false;
    if(Object.values(state.buckets).some(b=>b.events?.[receiptKey]))return true;
    const seenAt=Math.max(now-GENERAL_DROP_HOUR_MS,Math.min(now,Number(event.seenAt)||now));
    const active=Object.entries(state.buckets).find(([,b])=>
      Number(b.startAt)>0 && seenAt>=Number(b.startAt) &&
      seenAt-Number(b.startAt)<GENERAL_DROP_HOUR_MS);
    const slot=active?.[0]||String(seenAt);
    if(!state.buckets[slot])state.buckets[slot]={startAt:seenAt,events:{}};
    const startAt=Number(state.buckets[slot].startAt);
    state.buckets[slot].events[receiptKey]={
      receiptKey,semantic,level:String(event.level),server:String(event.server),
      oldPrice:Math.round(Number(event.oldPrice)),price:Math.round(Number(event.price)),
      seenAt,title:String(event.title||'').slice(0,100)};
    // 수 시간 통신 불가 후에도 새 가격 변동을 무한정 메모리에 쌓지 않는다.
    state.buckets=Object.fromEntries(Object.entries(state.buckets)
      .sort((a,b)=>Number(b[0])-Number(a[0])).slice(0,48));
    put(GENERAL_DROP_HOURLY_KEY,state);
    journalAlert('일반 하락 1시간 요약 대기',receiptKey,{level:event.level,price:event.price,
      server:event.server,reason:'첫 감지 후 '+new Date(startAt+GENERAL_DROP_HOUR_MS)
        .toLocaleTimeString('ko-KR')+' 발송 예정'});
    return true;
  }
  async function queueHourlyGeneralDrop(event){
    checkMonitorResume();
    const receiptKey=event.receiptKey||generalDropReceiptKey(event.server,event.level,event.price);
    if(isRestartQuiet()){
      rememberRestartIgnoredAlert('general-drop:'+receiptKey);
      return false;
    }
    if(isRestartIgnoredAlert('general-drop:'+receiptKey) ||
       !settings.telegramEnabled || !settings.telegramToken || !settings.telegramChatId)return false;
    return withDigestLock(()=>addGeneralDropHourly(event));
  }
  function migratePendingGeneralDropAlerts(){
    // 8.8 계열의 1분 대기함과 기존 '내 가격과 동일가' 시간별 대기함에
    // 남아 있던 일반 하락 건도 새 1시간 모음으로 이동해 중간에 따로 울리지 않게 한다.
    const digest=readDigest(),equal=readEqualDropHourly();
    let moved=0,oldDigest=false,oldEqual=false;
    for(const [id,row] of Object.entries(digest.items||{})){
      const m=row?.validation;
      if(m?.type!=='competitor_price_drop'||m.sourceLabel!=='일반 경쟁자')continue;
      const server=m.posts?.[0]?.server,receiptKey=generalDropReceiptKey(server,m.level,m.price);
      if(receiptKey)addGeneralDropHourly({receiptKey,server,level:m.level,
        oldPrice:m.oldPrice,price:m.price,seenAt:row.createdAt});
      delete digest.items[id];oldDigest=true;moved++;
    }
    for(const bucket of Object.values(equal.buckets||{})){
      for(const [semantic,event] of Object.entries(bucket.events||{})){
        if(event.source!=='일반 경쟁자')continue;
        const receiptKey=generalDropReceiptKey(event.server,event.level,event.price);
        if(receiptKey)addGeneralDropHourly({...event,receiptKey});
        delete bucket.events[semantic];oldEqual=true;moved++;
      }
    }
    if(oldDigest){
      digest.claim=null;
      const left=Object.values(digest.items);
      digest.nextDue=left.length?Date.now():0;
      put(PRICE_DIGEST_KEY,digest);
    }
    if(oldEqual)put(EQUAL_DROP_HOURLY_KEY,equal);
    if(moved)journalAlert('일반 하락 미발송 이관','general-hour',
      {reason:'이전 대기함 '+moved+'건을 1시간 모음으로 이동'});
  }
  function generalDropHourlyMessage(events,hours){
    const groups=new Map();
    for(const e of events){
      const key=[e.level,e.oldPrice,e.price].join('|');
      if(!groups.has(key))groups.set(key,{...e,servers:new Set(),lastAt:0});
      const g=groups.get(key);
      g.servers.add(e.server);g.lastAt=Math.max(g.lastAt,Number(e.seenAt)||0);
    }
    const sorted=[...groups.values()].sort((a,b)=>Number(b.level)-Number(a.level)||b.lastAt-a.lastAt);
    const lines=['📉 <b>일반 경쟁자 구매가 하락 · 1시간 모음</b>',
      '가격 변동 '+events.length+'건'+(hours>1?' / '+hours+'시간분 함께 전송':'')];
    let shown=0;
    for(const g of sorted){
      const line='\n<b>'+escapeTelegramHtml(g.level)+'레벨  |  '+
        escapeTelegramHtml(won(g.oldPrice))+' → '+escapeTelegramHtml(won(g.price))+'</b>'+ 
        '\n  '+escapeTelegramHtml([...g.servers].join(' · '))+'  (−'+
        escapeTelegramHtml(won(g.oldPrice-g.price))+')';
      if(lines.join('\n').length+line.length>3450)break;
      lines.push(line);shown++;
    }
    if(sorted.length>shown)lines.push('그 외 '+(sorted.length-shown)+'개 가격 변동 묶음 생략');
    return lines.join('\n');
  }
  async function flushGeneralDropHourly(){
    checkMonitorResume();
    if(flushingGeneralDrops||isRestartQuiet()||!settings.telegramEnabled||
       !settings.telegramToken||!settings.telegramChatId)return;
    flushingGeneralDrops=true;
    try{
      await withDigestLock(async()=>{
        const now=Date.now(),state=readGeneralDropHourly();
        if(now<(Number(state.nextTryAt)||0))return;
        const due=Object.entries(state.buckets)
          .filter(([,b])=>Number(b.startAt)+GENERAL_DROP_HOUR_MS<=now)
          .sort((a,b)=>Number(a[0])-Number(b[0]));
        if(!due.length)return;
        if(state.claim && now-Number(state.claim.at||0)<45000)return;
        const receipts=readGeneralDropSent();
        const events=due.flatMap(([,b])=>Object.values(b.events||{}))
          .filter(e=>!receipts[e.receiptKey]&&!isRecentlySentSemantic(e.semantic,now));
        if(!events.length){
          for(const [slot] of due)delete state.buckets[slot];
          put(GENERAL_DROP_HOURLY_KEY,state);return;
        }
        const claim={id:'general-hour-'+now+'-'+Math.random().toString(36).slice(2,9),at:now};
        state.claim=claim;put(GENERAL_DROP_HOURLY_KEY,state);
        await new Promise(resolve=>setTimeout(resolve,300));
        if(readGeneralDropHourly().claim?.id!==claim.id)return;
        try{
          const receipt=await telegramSend(generalDropHourlyMessage(events,due.length),{parse_mode:'HTML'});
          const latest=readGeneralDropHourly();
          if(latest.claim?.id!==claim.id){
            journalAlert('일반 하락 요약 확인 불가','general-hour',{reason:'다른 탭에서 전송 소유권 변경'});
            return;
          }
          const sentAt=Date.now();
          const confirmed=events.map(e=>({id:'general-hour:'+e.receiptKey,
            validation:{type:'competitor_price_drop',sourceLabel:'일반 경쟁자',
              competitorDropKey:hash('drop:once:'+e.receiptKey),generalDropReceiptKey:e.receiptKey,
              level:e.level,price:e.price,posts:[{server:e.server}]}}));
          markSemanticsSent(confirmed,sentAt);
          rememberDeliveredGeneralDrops(confirmed,sentAt);
          for(const e of events)latest.sent[e.receiptKey]=sentAt;
          for(const [slot] of due)delete latest.buckets[slot];
          latest.sent=Object.fromEntries(Object.entries(latest.sent)
            .sort((a,b)=>Number(b[1])-Number(a[1])).slice(0,20000));
          latest.claim=null;latest.retries=0;latest.nextTryAt=0;
          put(GENERAL_DROP_HOURLY_KEY,latest);
          runtime.telegramStatus='✅ 일반 경쟁가 하락 1시간 모음 '+events.length+'건 · 텔레그램 '+receipt.message_id;
          journalAlert('일반 하락 1시간 요약 성공','general-hour',
            {reason:'Telegram message_id '+receipt.message_id+' / '+events.length+'건'});
        }catch(e){
          const latest=readGeneralDropHourly();
          if(latest.claim?.id===claim.id){
            latest.claim=null;latest.retries=(Number(latest.retries)||0)+1;
            latest.nextTryAt=Date.now()+Math.min(30*60000,30000*Math.pow(2,Math.min(6,latest.retries-1)));
            put(GENERAL_DROP_HOURLY_KEY,latest);
          }
          journalAlert('일반 하락 요약 재시도','general-hour',{reason:safeError(e.message)});
        }
      });
    }catch(e){console.warn('[IM EASY] 일반 하락 1시간 요약',safeError(e.message));}
    finally{flushingGeneralDrops=false;updateUi();}
  }
  async function routeCompetitorPriceDrop(message,id,validation,item){
    const enriched={...validation,competitorDropKey:validation.competitorDropKey||hash(id)};
    if(enriched.sourceLabel==='일반 경쟁자')return queueHourlyGeneralDrop({
      receiptKey:enriched.generalDropReceiptKey,level:String(item.key),server:item.server,
      oldPrice:Number(enriched.oldPrice),price:Math.round(Number(item.unitPrice)),
      title:titleOnly(item.title||''),seenAt:Date.now()});
    const comparison=priceDropComparison(item);
    if(comparison==='equal')return queueHourlyEqualDrop({
      competitorDropKey:enriched.competitorDropKey,
      level:String(item.key),server:item.server,oldPrice:Number(enriched.oldPrice),
      price:Math.round(Number(item.unitPrice)),badge:watchBadgeKey(item.badge)||'',
      title:titleOnly(item.title||''),source:enriched.sourceLabel||'경쟁가 하락'});
    // 내 가격과 같은 경우에만 한 시간 요약. 내 가격보다 높거나 낮아도 하락은 즉시.
    const urgent=comparison==='above'||comparison==='below';
    const ok=await queuePriceNotification(message,id,{...enriched,urgent});
    if(ok && urgent)flushPriceDigest().catch(e=>console.warn('[IM EASY] 고가 하락 즉시 알림',safeError(e.message)));
    return ok;
  }
  async function queuePriceNotification(message, identity, validation=null){
    checkMonitorResume();
    const id=String(identity||digestKey(message)),now=Date.now();
    if(isRestartQuiet()){
      rememberRestartIgnoredAlert(id,now);
      journalAlert('재시작 초기 알림 억제',id,{level:validation?.level,price:validation?.price,
        reason:'장시간 종료 후 초기 매물 기준선 판독 중 · 과거 알림 전송하지 않음'});
      return false;
    }
    if(isRestartIgnoredAlert(id,now))return false;
    const info={level:validation?.level||'',price:validation?.price||null,server:validation?.posts?.[0]?.server||''};
    if(!settings.telegramEnabled||!settings.telegramToken||!settings.telegramChatId){
      journalAlert('설정 없음',id,{...info,reason:'텔레그램 연결 설정 또는 알림 OFF'});
      return false;
    }
    return withDigestLock(()=>{
      const box=readDigest();
      const sentByServer=validation?.type==='buy_bundle'?readBuyServerPriceSent():null;
      const generalDropKey=validation?.type==='competitor_price_drop' &&
        validation.sourceLabel==='일반 경쟁자' ?
        (validation.generalDropReceiptKey||generalDropReceiptKey(
          validation.posts?.[0]?.server,validation.level,validation.price)):'';
      if(generalDropKey && readGeneralDropSent()[generalDropKey]){
        journalAlert('동일 일반 하락 재알림 차단',id,{...info,
          reason:'이미 보낸 서버·레벨·하락 도착가격 · 제목·등록번호·이전가격 변경 무관'});
        return false;
      }
      if(validation?.type==='buy_bundle' && Array.isArray(validation.posts) &&
         validation.posts.length && validation.posts.every(p=>{
           const key=buyServerPriceReceiptKey(p.server,validation.level,validation.price);
           return key && sentByServer[key];
         })){
        journalAlert('같은 서버·가격 재알림 차단',id,{...info,
          reason:'이미 보낸 서버·레벨·가격 · 제목·계정·재등록번호 변경 무관'});
        return false;
      }
      if(alreadyDeliveredPosts(validation)){
        journalAlert('등록번호·가격 재알림 차단',id,{...info,reason:'기존 성공 전송 글의 등록번호와 가격 동일'});
        return false;
      }
      const semantic=semanticIdentity(id,{validation});
      if(isRecentlySentSemantic(semantic,now)){
        journalAlert('동일 사건 재알림 차단',id,{...info,reason:'최근 전송 영수증 '+semantic});return false;
      }
      if(validation?.type==='sell_single' && Object.entries(box.items).some(([waitingId,waiting])=>
        semanticIdentity(waitingId,waiting)===semantic)){
        journalAlert('동일 판매글 대기 알림 차단',id,{...info,reason:'같은 제목·서버·레벨·가격의 판매 알림 이미 대기 중'});
        return false;
      }
      if(box.sent?.[id]){journalAlert('이미 전송됨',id,info);return false;}
      // 아직 전송되지 않은 '레벨 미확인' 알림이 있다가 동일 등록번호·단가의
      // 확정 레벨 구매글이 들어오면, 검증된 일반 알림을 우선하고 추정 알림만 취소.
      if(validation?.type==='buy_bundle'){
        const regs=new Set((validation.posts||[]).map(p=>p.registrationNumber).filter(x=>/^20\d{14}$/.test(x||'')));
        for(const [pendingId,pending] of Object.entries(box.items)){
          const m=pending.validation;
          if(m?.type==='level_unknown' && regs.has(m.post?.registrationNumber) &&
             Math.round(Number(m.price))===Math.round(Number(validation.price))){
            delete box.items[pendingId];
            journalAlert('정상 레벨 복구 · 추정 알림 취소',pendingId,{price:m.price,server:m.post?.server});
          }
        }
      }
      if(box.items[id]){
        const row=box.items[id];
        if(validation?.type==='buy_bundle'&&row.validation?.type==='buy_bundle'&&
           validation.titleKey===row.validation.titleKey){
          const byId=new Map();
          for(const p of [...(row.validation.posts||[]),...(validation.posts||[])]){
            const k=(p.registrationNumber||'')+'|'+serverKey(p.server||'');
            if(!byId.has(k))byId.set(k,p);
          }
          row.validation.posts=[...byId.values()].slice(0,300);
          put(PRICE_DIGEST_KEY,box);
        }
        journalAlert('이미 대기 중',id,info);return true;
      }
      box.items[id]={message:String(message).slice(0,1500),createdAt:now,
        validation,retries:0,nextTryAt:0,lastError:''};
      // 새 이벤트는 재시도 중인 이전 이벤트와 별개로 최대 60초 안에 발송 기회를 갖는다.
      const due=now+(validation?.urgent?0:(settings.priceDigestEnabled?PRICE_DIGEST_WINDOW_MS:0));
      box.nextDue=box.nextDue&&box.nextDue>0?Math.min(box.nextDue,due):due;
      put(PRICE_DIGEST_KEY,box);
      journalAlert('대기함 저장',id,info);
      return true;
    });
  }
  // 매입가 갱신 중에는 취소와 보류를 반드시 구분한다.
  // 보류는 대기함에 남고, 다음 검사/전송 시 최신 내 기준으로 재평가한다.
  function queuedDecision(row,id){
    const meta=row?.validation;
    if(!meta){
      if(String(id).startsWith('newbuy:')||String(id).startsWith('single:buy:'))
        return {state:'cancel',reason:'이전 버전의 기준 검증 불가 메시지'};
      return {state:'ready',message:String(row.message||'')};
    }
    if(meta.type==='stale_basis_hint'){
      if(meta.titleKey && (sentForTitle(meta.titleKey)||readDigest().items['newtitle:'+meta.titleKey]))
        return {state:'cancel',reason:'확정 신규 경쟁가 알림이 별도로 대기 또는 전송됨'};
      return {state:'ready',message:String(row.message||'')};
    }
    if(meta.type==='buy_bundle'&&meta.isRetry===true)
      return {state:'cancel',reason:'이전 버전의 재등장 재알림 차단'};
    if(meta.type==='buy_bundle' && (!meta.titleKey || !String(id).startsWith('newtitle:')))
      return {state:'cancel',reason:'이전 버전의 서버·가격 기반 대기 알림은 제목 기준으로 다시 평가'};
    if(meta.type==='buy_bundle'&&sentForTitle(meta.titleKey))
      return {state:'cancel',reason:'해당 제목·레벨·가격 텔레그램 전송 성공 기록 있음'};
    if(meta.type==='buy_bundle'&&alreadyDeliveredPosts(meta))
      return {state:'cancel',reason:'해당 등록번호·레벨·가격의 기존 전송 성공 기록 있음'};
    if(meta.type==='level_unknown'){
      if(!settings.buyEnabled || !settings.unknownLevelAlerts)return {state:'defer',reason:'레벨 미확인 감시 꺼짐'};
      const x=meta.post||{};
      if(!x.server||settings.excludedServers.some(v=>v&&serverKey(x.server).includes(serverKey(v))))
        return {state:'cancel',reason:'레벨 미확인 매물 제외 서버'};
      if(x.registrationNumber && settings.excludeOwnBuys && settings.myBuyIds.includes(x.registrationNumber))
        return {state:'cancel',reason:'레벨 미확인 매물 내 등록번호 제외'};
      if(x.registrationNumber && Object.values(readDigest().items).some(v=>
        v.validation?.type==='buy_bundle' && Math.round(Number(v.validation.price))===Math.round(Number(meta.price)) &&
        (v.validation.posts||[]).some(p=>p.registrationNumber===x.registrationNumber)))
        return {state:'cancel',reason:'동일 등록번호·가격 확정 레벨 알림 대기 중'};
      if(Number(x.qty)<Math.max(1,Number(settings.minAlertQty)||8) || !Number.isFinite(Number(meta.price)) || Number(meta.price)<=0)
        return {state:'cancel',reason:'레벨 미확인 매물 수량 또는 가격 조건 미달'};
      const saved=readBuyPostReceipts();
      if(x.registrationNumber && ['8','9','10'].some(l=>saved[x.registrationNumber+'|'+l+'|'+Math.round(Number(meta.price))]))
        return {state:'cancel',reason:'동일 등록번호·가격이 정상 레벨 알림으로 이미 전송됨'};
      return {state:'ready',message:String(row.message||'')};
    }
    if(meta.type==='watched_equal'){
      if(!settings.buyEnabled)return {state:'defer',reason:'구매 감시 일시중지'};
      const price=Math.round(Number(meta.price)),level=String(meta.level);
      if(!['8','9','10'].includes(level)||!Number.isFinite(price)||price<=0)
        return {state:'cancel',reason:'지정 경쟁자 동일가: 가격/레벨 무효'};
      let valid=0,unknown=0;
      for(const p of meta.posts||[]){
        const server=String(p.server||'');
        if(!server||settings.excludedServers.some(s=>serverKey(server).includes(serverKey(s))))continue;
        if(settings.myBuyIds.includes(p.registrationNumber)||Number(p.qty)<settings.minAlertQty||!watchBadgeKey(p.badge))continue;
        const basis=buyThresholdFor({server,key:level});
        if(basis.unverified){unknown++;continue;}
        if(basis.value>0&&price===Math.round(basis.value))valid++;
      }
      if(valid)return {state:'ready',message:String(row.message||'')};
      if(unknown)return {state:'defer',reason:'지정 경쟁자 동일가: 최신 내 매입가 미확인'};
      return {state:'cancel',reason:'지정 경쟁자 동일가: 발송 직전 내 매입가와 불일치'};
    }
    if(meta.type==='watched_relist_drop'){
      if(!settings.buyEnabled)return {state:'defer',reason:'구매 감시 일시중지'};
      const x=meta.post||{};
      const server=String(x.server||'');
      if(!server || settings.excludedServers.some(s=>s&&serverKey(server).includes(serverKey(s))))
        return {state:'cancel',reason:'배지 재등록: 제외 서버 또는 서버 미확인'};
      if(x.registrationNumber && settings.myBuyIds.includes(x.registrationNumber))
        return {state:'cancel',reason:'배지 재등록: 내 등록번호'};
      if(!watchBadgeKey(x.badge) || watchBadgeKey(x.badge)!==meta.badge)
        return {state:'cancel',reason:'배지 재등록: 현재 지정된 경쟁자가 아님'};
      if(!['8','9','10'].includes(String(meta.level)) ||
         !Number.isFinite(Number(meta.oldPrice)) || !Number.isFinite(Number(meta.price)) ||
         Number(meta.price)<=0 || Number(meta.price)>=Number(meta.oldPrice) ||
         Number(x.qty)<Math.max(1,Number(settings.minAlertQty)||8))
        return {state:'cancel',reason:'배지 재등록: 가격 또는 수량 조건 미충족'};
      return {state:'ready',message:String(row.message||'')};
    }
    if(meta.type==='sell_single'){
      if(!settings.sellEnabled)return {state:'defer',reason:'판매 감시 일시중지'};
      // 2.8.9.6 이하에서 잘못 계산한 27,500원 같은 판매 알림은 업그레이드 즉시 폐기.
      if(meta.priceProofVerified!==true)return {state:'cancel',reason:'구버전 판매 알림·가격 검증 정보 없음'};
      // 기존 2.8.9.7 대기함의 '겁1작1 105,000원 ÷ 2' 오알림을 발송 전에 취소.
      if(/묶음 환산/u.test(String(meta.priceSource||''))){
        const parts=sellGemBundleParts(meta.title||'',meta.level);
        const listedPrice=parts?Math.round(Number(meta.price)*parts.total):NaN;
        const max=Number(settings.sellMax?.[meta.level])||0;
        if(!sellBundleEstimateIsPlausible(meta.title||'',parts,listedPrice,max))
          return {state:'cancel',reason:'2.8.9.8: 묶음 총액 불확실 · 이전 오판 대기 알림 폐기'};
      }
      const titleUnits=titleExplicitUnitPrices(meta.title||'');
      if(titleUnits.length>1 || (titleUnits.length===1 && Number(meta.price)!==titleUnits[0]))
        return {state:'cancel',reason:'제목 명시 개당 가격과 알림 단가 불일치'};
      const limit=Number(settings.sellMax?.[meta.level])||0;
      if(limit<=0||Number(meta.price)>limit)return {state:'cancel',reason:'현재 판매 기준 미충족'};
      return {state:'ready',message:String(row.message||'')};
    }
    if(meta.type!=='buy_bundle' && meta.type!=='buy_single')
      return {state:'ready',message:String(row.message||'')};
    if(!settings.buyEnabled)return {state:'defer',reason:'구매 감시 일시중지'};
    const level=String(meta.level),price=Math.round(Number(meta.price));
    if(!['8','9','10'].includes(level)||!Number.isFinite(price)||price<=0)
      return {state:'cancel',reason:'보석 레벨 또는 개당 가격 잘못됨'};
    const byServer=new Map(),ownIds=new Set(settings.myBuyIds||[]);
    const excluded=(settings.excludedServers||[]).map(serverKey);
    let unknownBasis=0,validPosts=0;
    for(const p of Array.isArray(meta.posts)?meta.posts:[]){
      const server=String(p.server||''),key=serverKey(server);
      if(!key||excluded.some(s=>s&&key.includes(s)))continue;
      if(p.registrationNumber&&ownIds.has(p.registrationNumber))continue;
      if((Number(p.qty)||0)<Number(settings.minAlertQty||0))continue;
      validPosts++;
      const basis=buyThresholdFor({server,key:level});
      const observedPrice=Number(p.observedBasis),observedAt=Number(p.observedAt)||0;
      const wasEligible=observedPrice>0 && price>observedPrice &&
        observedAt>0 && Date.now()-observedAt<=5*60000 && observedAt<=Date.now()+60000;
      const currentEligible=!basis.unverified && basis.value>0 && price>basis.value;
      // 사용자가 알림 대기 60초 사이 내 매입가를 올려도 발견 당시의 유효 기회를 지우지 않는다.
      // 현재 기준이 달라진 경우 *발견 당시 가격*임을 분명하게 적는다.
      if(!currentEligible && !wasEligible){if(basis.unverified)unknownBasis++;continue;}
      const effective=currentEligible?basis.value:observedPrice;
      const historical=!currentEligible;
      const current=byServer.get(key);
      if(current){
        current.count++;current.qty=Math.max(current.qty,Number(p.qty)||0);current.historical ||= historical;
        addPostBadgeStatus(current,p);
      }else{
        const summary={server:canonicalServer(server),limit:effective,count:1,qty:Number(p.qty)||0,historical};
        addPostBadgeStatus(summary,p);
        byServer.set(key,summary);
      }
    }
    if(!byServer.size){
      if(unknownBasis)return {state:'defer',reason:'내 실제 구매가 미관측 · 현재 조건 재평가 보류'};
      return {state:'cancel',reason:validPosts?'최신 내 매입가와 비교 시 기준 이하':'등록번호·수량·서버 필터에서 제외'};
    }
    if(meta.type==='buy_single'){
      const first=[...byServer.values()][0];
      return {state:'ready',message:['🔔 '+level+'레벨 신규 구매가 · '+first.server,
        '개당 '+won(price)+' · '+(first.historical?'발견 당시 기준 ':'기준 ')+won(first.limit)+' · +'+won(price-first.limit),
        '구매자 구분: '+buyBadgeStatusLabel(first),
        '제목: '+String(meta.title||'미확인').slice(0,95),
        '거래 가능 최대 '+first.qty+'개',...(first.historical?['⚠️ 발견 뒤 내 매입가 변경·미관측: 현재 조건은 달라졌을 수 있음']:[])].join('\n')};
    }
    const comparisons=[...byServer.values()].map(p=>p.server+' +'+(price-p.limit).toLocaleString('ko-KR')+'원'+(p.historical?'(발견 당시)':''));
    const count=[...byServer.values()].reduce((n,p)=>n+p.count,0);
    return {state:'ready',serverSummaries:[...byServer.values()],message:[
      '🔔 신규 경쟁 구매가 · '+level+'레벨',
      '개당 '+won(price),
      '내 매입가 대비 '+comparisons.join(' · '),
      '서버 '+byServer.size+'곳 · 동일 가격 구매글 '+count+'건',
      '대표 제목: '+String(meta.title||'미확인').slice(0,110),
      ...([...byServer.values()].some(p=>p.historical)?['⚠️ 발견 이후 내 매입가가 변경돼 현재 조건과 다를 수 있음']:[])
    ].join('\n')};
  }
  function digestPending(){return Object.keys(readDigest().items).length;}
  function escapeTelegramHtml(value){
    return String(value??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }
  // 동일 차액이어도 지정 경쟁자와 일반/미확인 매물을 한 줄로 섞지 않는다.
  function compactBuyServerLines(servers,price){
    const diffs=new Map();
    for(const v of servers){
      const delta=Math.round(Number(price)-Number(v.limit)),old=!!v.historical;
      if(!Number.isFinite(delta))continue;
      const status=buyBadgeStatusLabel(v);
      const key=delta+'|'+(old?'old':'now')+'|'+status;
      if(!diffs.has(key))diffs.set(key,{delta,old,status,servers:[]});
      const names=diffs.get(key).servers;
      if(!names.includes(v.server))names.push(v.server);
    }
    return [...diffs.values()].sort((a,b)=>b.delta-a.delta).map(g=>{
      const diff=(g.delta>=0?'+':'−')+won(Math.abs(g.delta));
      const names=g.servers.map(escapeTelegramHtml).join(' · ');
      return '  '+escapeTelegramHtml(g.status)+'  ·  <b>'+escapeTelegramHtml(diff)+'</b>  '+names+
        (g.old?' <i>(발견 당시)</i>':'');
    });
  }
  function digestMessage(rows){
    const grouped=new Map(),other=[];
    for(const row of rows){
      const m=row.validation;
      if(m?.type!=='buy_bundle'){other.push(escapeTelegramHtml(row.message));continue;}
      // 표시할 때만 같은 레벨·가격을 한 칸으로 합친다. 내부 발송/확인 키는 유지한다.
      const key=String(m.level)+'|'+Math.round(Number(m.price));
      if(!grouped.has(key))grouped.set(key,{level:m.level,price:m.price,conditions:0,servers:new Map()});
      const g=grouped.get(key);
      g.conditions++;
      for(const v of row.serverSummaries||[]){
        const server=serverKey(v.server),prior=g.servers.get(server);
        if(prior)mergeBuyBadgeStatus(prior,v);
        else g.servers.set(server,{...v});
      }
    }
    const sorted=[...grouped.values()].sort((a,b)=>Number(b.level)-Number(a.level)||Number(b.price)-Number(a.price));
    const blocks=sorted.map(g=>{
      const servers=[...g.servers.values()];
      return ['<b>🔹 '+escapeTelegramHtml(g.level)+'레벨  |  '+escapeTelegramHtml(won(g.price))+'</b>',
        ...compactBuyServerLines(servers,g.price),
        ...(g.conditions>1?['  <i>같은 가격의 별도 알림 조건 '+g.conditions+'건 통합 표시</i>']:[]),
        ...((servers.some(p=>p.historical))?['  ⚠️ 발견 당시 기준 포함 · 현재 차액 재확인']:[])].join('\n');
    });
    const total=rows.length,kind=sorted.length&&other.length?'보석 알림':sorted.length?'신규 구매가':'가격 알림';
    return ['💎 <b>'+kind+'</b>  ·  '+total+'건',...blocks,...other].join('\n\n').slice(0,3800);
  }
  async function flushPriceDigest(){
    checkMonitorResume();
    if(isRestartQuiet())return;
    if(flushingDigest||!settings.telegramEnabled||!settings.telegramToken||!settings.telegramChatId)return;
    flushingDigest=true;
    try{
      await withDigestLock(async()=>{
        const now=Date.now(),box=readDigest();
        if(!Object.keys(box.items).length)return;
        if(now<(Number(box.nextDue)||0))return;
        // navigator.locks가 없는 환경에서도 다른 탭의 진행 중 요청을 기다린다.
        if(box.claim && now-Number(box.claim.at||0)<45000)return;
        const picked=[],ids=[],semanticChosen=new Set(),chosenServerPrices=new Set();
        const semanticReceipt=readSemanticSent();
        const sentServerPrices=readBuyServerPriceSent();
        const sentGeneralDrops=readGeneralDropSent();
        let canceled=0,deferred=0;
        for(const [id,row] of Object.entries(box.items).sort((a,b)=>
          Number(b[1]?.validation?.urgent===true)-Number(a[1]?.validation?.urgent===true) ||
          (a[1].createdAt||0)-(b[1].createdAt||0))){
          if(picked.length>=20)break;
          if(now<(Number(row.nextTryAt)||0))continue;
          const meta=row.validation,info={level:meta?.level,price:meta?.price,server:meta?.posts?.[0]?.server};
          if(meta?.type==='competitor_price_drop' && meta.sourceLabel==='일반 경쟁자'){
            const receiptKey=meta.generalDropReceiptKey||generalDropReceiptKey(info.server,meta.level,meta.price);
            if(receiptKey && sentGeneralDrops[receiptKey]){
              delete box.items[id];canceled++;
              journalAlert('동일 일반 하락 발송 차단',id,{...info,
                reason:'지난 성공 영수증 · 서버·레벨·하락 도착가격 중복'});
              continue;
            }
          }
          const decision=queuedDecision(row,id);
          if(decision.state==='cancel'){
            delete box.items[id];canceled++;
            journalAlert('조건 미달 취소',id,{...info,reason:decision.reason});
            continue;
          }
          if(decision.state==='defer'){
            row.nextTryAt=now+60000;deferred++;
            journalAlert('판단 보류',id,{...info,reason:decision.reason,retryAt:row.nextTryAt});
            continue;
          }
          const semantic=semanticIdentity(id,row);
          if(semanticChosen.has(semantic)||isRecentlySentSemantic(semantic,now,semanticReceipt)){
            delete box.items[id];canceled++;
            journalAlert('동일 사건 발송 차단',id,{...info,reason:'이미 묶음 선택 또는 최근 전송 '+semantic});
            continue;
          }
          let sendSummaries=decision.serverSummaries||[];
          let sendValidation=meta;
          if(meta?.type==='buy_bundle'){
            // 같은 서버/가격의 서로 다른 제목이 동시에 잡히면 한 알림만 보내되
            // 뒤에 확인된 지정 경쟁자 표시를 앞선 알림에 합쳐서 누락하지 않는다.
            for(const current of sendSummaries){
              const receiptKey=buyServerPriceReceiptKey(current.server,meta.level,meta.price);
              if(!chosenServerPrices.has(receiptKey))continue;
              for(const selected of picked){
                if(selected.validation?.type!=='buy_bundle' ||
                   String(selected.validation.level)!==String(meta.level) ||
                   Math.round(Number(selected.validation.price))!==Math.round(Number(meta.price)))continue;
                const match=(selected.serverSummaries||[]).find(x=>serverKey(x.server)===serverKey(current.server));
                if(match)mergeBuyBadgeStatus(match,current);
              }
            }
            sendSummaries=unsentBuyServerSummaries(meta,sendSummaries,sentServerPrices,chosenServerPrices);
            if(!sendSummaries.length){
              delete box.items[id];canceled++;
              journalAlert('같은 서버·레벨·가격 재알림 차단',id,{...info,
                reason:'이미 전송했거나 이번 묶음에 포함된 가격 · 제목·계정 변화와 무관'});
              continue;
            }
            const allowed=new Set(sendSummaries.map(s=>serverKey(s.server)));
            sendValidation={...meta,posts:(meta.posts||[]).filter(p=>allowed.has(serverKey(p.server)))};
          }
          const next={...row,id,validation:sendValidation,message:String(decision.message).slice(0,1400),serverSummaries:sendSummaries};
          if(picked.length&&digestMessage([...picked,next]).length>3500)break;
          picked.push(next);ids.push(id);semanticChosen.add(semantic);
          if(meta?.type==='buy_bundle')for(const s of sendSummaries){
            const receiptKey=buyServerPriceReceiptKey(s.server,meta.level,meta.price);
            if(receiptKey)chosenServerPrices.add(receiptKey);
          }
        }
        if(canceled||deferred)put(PRICE_DIGEST_KEY,box);
        if(!picked.length){
          const all=Object.values(box.items);
          box.nextDue=all.length?Math.max(now+5000,Math.min(...all.map(x=>Number(x.nextTryAt)||now+5000))):0;
          box.claim=null;put(PRICE_DIGEST_KEY,box);
          if(deferred)runtime.telegramStatus='⏸️ 자동 매입가 미확인 등으로 '+deferred+'건 판단 보류 · 재검사 예정';
          return;
        }
        const claim={at:now,id:'digest-'+now+'-'+Math.random().toString(36).slice(2,9)};
        box.claim=claim;put(PRICE_DIGEST_KEY,box);
        // www/비www 등 서로 다른 출처의 탭은 Web Locks를 공유하지 않을 수 있다.
        // GM 공유 저장소의 최종 발송 소유자를 잠시 뒤 재검증해 동시 전송을 줄인다.
        await new Promise(resolve=>setTimeout(resolve,300));
        const currentClaim=readDigest();
        if(currentClaim.claim?.id!==claim.id){
          journalAlert('중복 발송 잠금 양보','digest',{reason:'다른 탭에 발송 소유권이 있음'});
          return;
        }
        const beforeSend=readSemanticSent();
        if(ids.some(id=>isRecentlySentSemantic(semanticIdentity(id,currentClaim.items[id]),Date.now(),beforeSend))){
          const v=readDigest();
          if(v.claim?.id===claim.id){
            for(const id of ids)if(isRecentlySentSemantic(semanticIdentity(id,v.items[id]),Date.now(),beforeSend)){
              delete v.items[id];journalAlert('발송 직전 동일 사건 차단',id,{reason:'다른 탭에서 이미 전송 성공'});
            }
            v.claim=null;v.nextDue=Object.keys(v.items).length?Date.now()+5000:0;put(PRICE_DIGEST_KEY,v);
          }
          return; // 남은 알림은 다음 5초 타이머가 안전하게 처리한다.
        }
        // 출처가 다른 탭이 300ms 사이에 전송했다면, 공유 서버/가격 중 하나라도
        // 이중으로 보낼 위험이 있는 묶음은 다음 검사에서 다시 선별한다.
        const preflightServerSent=readBuyServerPriceSent();
        if(picked.some(row=>row.validation?.type==='buy_bundle' &&
           (row.serverSummaries||[]).some(s=>preflightServerSent[
             buyServerPriceReceiptKey(s.server,row.validation.level,row.validation.price)]))){
          const latest=readDigest();
          if(latest.claim?.id===claim.id){
            for(const id of ids){
              const queued=latest.items[id];
              if(queued?.validation?.type!=='buy_bundle')continue;
              const keys=(queued.validation.posts||[]).map(s=>
                buyServerPriceReceiptKey(s.server,queued.validation.level,queued.validation.price));
              if(keys.length && keys.every(k=>k&&preflightServerSent[k]))delete latest.items[id];
            }
            latest.claim=null;latest.nextDue=Object.keys(latest.items).length?Date.now()+5000:0;
            put(PRICE_DIGEST_KEY,latest);
          }
          journalAlert('발송 직전 서버 가격 충돌 차단','digest',
            {reason:'다른 탭에서 이미 보낸 서버·레벨·가격 재선별'});
          return;
        }
        for(const id of ids) {
          const meta=box.items[id]?.validation;
          journalAlert('발송 시도',id,{level:meta?.level,price:meta?.price,server:meta?.posts?.[0]?.server,
            attempt:1+(Number(box.items[id]?.retries)||0)});
        }
        try{
          const receipt=await telegramSend(digestMessage(picked),{parse_mode:'HTML'});
          // Telegram API가 message_id를 준 뒤에만 성공으로 확정한다.
          const latest=readDigest();
          if(latest.claim?.id!==claim.id) {
            journalAlert('확인 불가','digest',{reason:'다른 탭에서 발송 잠금 변경 · 성공 여부 진단 필요'});
            return;
          }
          const sentAt=Date.now();
          for(const id of ids){
            if(!latest.items[id])continue;
            const meta=latest.items[id].validation;
            delete latest.items[id];
            latest.sent[id]=sentAt;
            journalAlert('텔레그램 성공',id,{level:meta?.level,price:meta?.price,
              server:meta?.posts?.[0]?.server,reason:'Telegram message_id '+receipt.message_id});
          }
          latest.sent=Object.fromEntries(Object.entries(latest.sent)
            .filter(([,t])=>sentAt-Number(t)<30*86400000).slice(-6000));
          // 발송 잠금을 해제하기 전에 제목·등록번호 성공 기록부터 저장해 다른 탭의 경쟁 발송을 줄인다.
          markSemanticsSent(picked,sentAt);
          rememberDeliveredBuyServers(picked,sentAt);
          rememberDeliveredGeneralDrops(picked,sentAt);
          rememberDeliveredTitles(picked,sentAt);
          rememberDeliveredPosts(picked,sentAt);
          rememberWatchEqualSent(picked,sentAt);
          rememberDeliveredUnknownLevels(picked,sentAt);
          latest.nextDue=Object.keys(latest.items).length?sentAt+5000:0;
          latest.claim=null;put(PRICE_DIGEST_KEY,latest);
          runtime.telegramStatus='✅ 텔레그램 메시지 '+receipt.message_id+' · 알림 '+picked.length+'건 전송 확인';
          // Telegram succeeded: relay its verified BUY alert prices, not a market max.
          try {recordDeliveredVantaBuyAlerts(picked,sentAt);sendMarketToVanta(runtime.market);}
          catch(e){console.warn('[IM EASY] VANTA 가격 알림 전달 실패',safeError(e.message));}
        }catch(e){
          const latest=readDigest();
          if(latest.claim?.id===claim.id){
            const retryAt=Date.now();
            for(const id of ids){
              const row=latest.items[id];if(!row)continue;
              row.retries=(Number(row.retries)||0)+1;
              const delay=Math.min(30*60000,30000*Math.pow(2,Math.min(6,row.retries-1)));
              row.nextTryAt=retryAt+delay;
              row.lastError=safeError(e.message);
              journalAlert('전송 실패·재시도 예약',id,{
                level:row.validation?.level,price:row.validation?.price,
                server:row.validation?.posts?.[0]?.server,
                reason:row.lastError,attempt:row.retries,retryAt:row.nextTryAt});
            }
            latest.claim=null;
            latest.nextDue=Math.min(...Object.values(latest.items).map(x=>Math.max(retryAt+5000,Number(x.nextTryAt)||retryAt+5000)));
            put(PRICE_DIGEST_KEY,latest);
          }
          runtime.telegramStatus='⚠️ 전송 실패 또는 확인 불가 · 보관 후 재시도: '+safeError(e.message);
        }
      });
    }catch(e){
      journalAlert('대기함 처리 오류','digest',{reason:e.message});
      console.warn('[IM EASY] 알림함 처리 오류',e);
    }finally{flushingDigest=false;updateUi();}
  }
  async function queueUrgentNotification(message,id){
    const ok=await queuePriceNotification(message,id,{type:'health'});
    if(!ok)return false;
    await withDigestLock(()=>{
      const box=readDigest();
      box.nextDue=Date.now();
      put(PRICE_DIGEST_KEY,box);
    });
    flushPriceDigest().catch(e=>console.warn('[IM EASY] 긴급 알림',e));
    return true;
  }
  function telegramNotify(side,x,threshold){
    if(!settings.telegramEnabled) return;
    if(side==='sell' && x.verified!==true)return;
    if(!settings.telegramToken || !settings.telegramChatId){
      runtime.telegramStatus='설정 누락: 봇 토큰과 채팅 ID 입력 필요';updateUi();return;
    }
    const limit=side==='buy'?buyThresholdFor(x).value:(Number(settings.sellMax?.[x.key])||0);
    if(limit<=0 || !Number.isFinite(x.unitPrice) || !eligibleQty(x,side) ||
       (side==='buy'?(x.unitPrice<=limit || isOwnBuyPost(x)):x.unitPrice>limit))return;
    const delta=Math.round(x.unitPrice-limit);
    const text=[
      (side==='buy'?'🔔 '+x.key+'레벨 신규 구매가':'🔻 '+x.key+'레벨 급매')+' · '+(x.server||'서버 미확인'),
      '개당 '+won(x.unitPrice)+' · 기준 '+won(limit)+' · '+(delta>0?'+':'')+won(delta),
      ...(side==='sell'&&x.sellBundle?['묶음 총액 '+won(x.sellBundle.listedPrice)+' / '+
        x.sellBundle.total+'개 환산 · ⚠️ 제목 기준 추정 (상세 확인 필수)']:[]),
      '제목: '+(x.title||'미확인').slice(0,95),
      showQty(x)
    ].join('\n');
    // 과거 시각 기반 ID는 30초마다 새 알림을 만들었다. 같은 판매 사건은 고정 ID로 저장.
    const identity=side==='sell'
      ?'single:sell:'+hash(String(x.key)+'|'+Math.round(x.unitPrice)+'|'+serverKey(x.server||'')+'|'+titlePattern(x))
      :'single:buy:'+String(x.registrationNumber||x.id||hash(x.title))+'|'+Math.round(x.unitPrice);
    const validation=side==='buy'?{type:'buy_single',level:x.key,price:x.unitPrice,title:x.title,
      posts:[{server:x.server,qty:x.alertQty,registrationNumber:x.registrationNumber||'',
        observedBasis:buyThresholdFor(x).value,observedAt:Date.now(),
        badge:badgeCanonical(x.badge||''),watchedGroup:watchBadgeKey(x.badge||'')}]}:
      {type:'sell_single',level:x.key,price:x.unitPrice,title:x.title,
        priceProofVerified:x.verified===true,priceSource:x.source||'',
        posts:[{server:x.server,qty:x.alertQty,registrationNumber:x.registrationNumber||''}]};
    queuePriceNotification(text,identity,validation).then(()=>{runtime.telegramStatus='⏳ 가격 알림 1분 통합 대기 · '+digestPending()+'건';updateUi();})
      .catch(err=>{runtime.telegramStatus='❌ 가격 알림 대기함 저장 실패: '+err.message;updateUi();});
  }
  function alertItem(side, x, threshold) {
    // 화면/윈도우 알림과 사운드 없이 텔레그램으로만 전송.
    console.info('[IM EASY MATCH]',{side,level:x.key,price:x.unitPrice,quantity:x.alertQty});
    telegramNotify(side,x,threshold);
  }

  // v2.8.6 신규 구매가 알림: 제목(공백 정규화)+레벨+가격별 1회.
  const BUY_BUNDLE_KEY_PREFIX='buy_bundle_notices_v286_';
  function buyLiveKey(url) {return BUY_LIVE_KEY_PREFIX+hash(urlKey(url));}
  function buyBundleKey(url) {return BUY_BUNDLE_KEY_PREFIX+hash(urlKey(url));}
  // 등록번호만 바뀐 같은 제목의 재등록은 중복 차단. 다른 제목은 같은 가격이어도 새 알림.
  function buyBundleId(item){
    // 이 세 배지는 동일 경쟁자: 등록번호, 제목과 확인된 계정이 모두 달라도
    // 보석 레벨·단가가 같으면 한 번만 알린다. 기존 알림 식별 키를 유지한다.
    if(watchBadgeKey(item.badge)===MERGED_BADGE_ID)
      return buyTitleIdentity(item.key,item.unitPrice,'지정통합경쟁자');
    const basic=buyTitleIdentity(item.key,item.unitPrice,item.title,item.registrationNumber||item.id);
    // 같은 제목/가격을 쓰는 서로 다른 '확인된 계정'까지 하나로 합치면 놓친다.
    // 계정이 없고 지정 배지만 확인된 경쟁자는 배지 단위로 유지한다.
    // 확인 불가능한 재등록은 기존 제목 기준 중복차단을 유지한다.
    const who=item.sellerKey ? 'account:'+item.sellerKey : (watchBadgeKey(item.badge)?'badge:'+watchBadgeKey(item.badge):'');
    return who ? basic+'--owner-'+hash(who) : basic;
  }
  function migrateMergedBadgeSentHistory(items,previous){
    const candidates=[...(items||[]),...Object.values(previous?.posts||{})];
    const sent=readBuyTitleSent(),digest=readDigest(),acks=readUserAcks();
    const equal=readWatchEqualSent(),semantic=readSemanticSent();
    let sentChanged=false,digestChanged=false,acksChanged=false,equalChanged=false,semanticChanged=false;
    for(const row of candidates){
      const original=badgeCanonical(row.badge);
      if(!MERGED_BADGES.includes(original))continue;
      const x={...row,key:row.key||row.level,unitPrice:Number(row.unitPrice??row.price)};
      if(!['8','9','10'].includes(String(x.key))||!Number.isFinite(x.unitPrice)||x.unitPrice<=0)continue;
      const mergedId=buyBundleId(x),originalBase=buyTitleIdentity(x.key,x.unitPrice,x.title,x.registrationNumber||x.id);
      const oldIds=[originalBase,originalBase+'--owner-'+hash('badge:'+original)];
      if(x.sellerKey)oldIds.push(originalBase+'--owner-'+hash('account:'+x.sellerKey));
      for(const oldId of oldIds){
        const oldSent=Number(sent.items[oldId]||digest.sent?.['newtitle:'+oldId]||0);
        if(oldSent>0&&(!sent.items[mergedId]||Number(sent.items[mergedId])<oldSent)){
          sent.items[mergedId]=oldSent;sentChanged=true;
        }
        if(acks.prices?.[oldId]&&!acks.prices[mergedId]){
          acks.prices[mergedId]=acks.prices[oldId];acksChanged=true;
        }
        const oldSemantic=Number(semantic['buy:'+oldId])||0;
        if(oldSemantic>0&&oldSemantic>Number(semantic['buy:'+mergedId]||0)){
          semantic['buy:'+mergedId]=oldSemantic;semanticChanged=true;
        }
        const oldPending='newtitle:'+oldId,newPending='newtitle:'+mergedId;
        if(oldPending!==newPending && digest.items?.[oldPending]){
          const oldRow=digest.items[oldPending],existing=digest.items[newPending];
          if(existing){
            const byId=new Map();
            for(const p of [...(existing.validation?.posts||[]),...(oldRow.validation?.posts||[])])
              byId.set(String(p.registrationNumber||'')+'|'+serverKey(p.server||''),p);
            existing.validation.posts=[...byId.values()].slice(0,300);
          }else{
            oldRow.validation.titleKey=mergedId;
            digest.items[newPending]=oldRow;
          }
          delete digest.items[oldPending];digestChanged=true;
        }
      }
      const oldEqual='watchedequal:'+originalBase+'|'+original;
      const mergedEqual=watchEqualEventKey(x);
      if(equal[oldEqual]&&!equal[mergedEqual]){equal[mergedEqual]=equal[oldEqual];equalChanged=true;}
    }
    if(sentChanged)put(BUY_TITLE_SENT_KEY,sent);
    if(acksChanged)put(BUY_ACK_KEY,acks);
    if(equalChanged)put(WATCH_EQUAL_SENT_KEY,equal);
    if(semanticChanged)put(SEMANTIC_SENT_KEY,semantic);
    if(digestChanged)put(PRICE_DIGEST_KEY,digest);
  }
  const BUY_ALERTED_PRICE_KEY='buy_alerted_level_prices_v2847';
  // 구버전의 전역 가격별 성공 기록은 서버별 기록 이관에만 사용한다.
  // 사용자가 받은 가격은 재등록으로 없어졌다 나타나도 보존. 유효기간에 따른 자동 초기화 없음.
  // 이전 v2.8.4.6의 그룹별 알림 기록을 가져와 업그레이드 직후 재알림 폭주를 피한다.
  function readAckedBuyPrices(legacyNotice=null){
    const saved=get(BUY_ALERTED_PRICE_KEY,null);
    const value=saved?.version===1 && saved.prices && typeof saved.prices==='object'
      ?saved:{version:1,migrated:false,prices:{}};
    // 가격 인덱스 저장 전에 브라우저가 종료됐더라도, 성공 응답을 받은
    // digest.sent 영수증과 동기화하면 이미 발송한 가격을 다시 울리지 않는다.
    // 구버전의 notice.groups[*].delivery='sent'는 성공 영수증이 아니므로 사용하지 않는다.
    let changed=!value.migrated;
    for(const [id,at] of Object.entries(readDigest().sent||{})){
      const match=id.match(/^newbuy:(8|9|10)\|(\d+)$/);
      if(!match)continue;
      const key=buyPriceIdentity(match[1],Number(match[2]));
      if(!value.prices[key]){value.prices[key]=Number(at)||Date.now();changed=true;}
    }
    if(changed){value.migrated=true;put(BUY_ALERTED_PRICE_KEY,value);}
    return value;
  }
  function rememberDeliveredBuyPrices(rows,at){
    const previous=readAckedBuyPrices(),prices={...previous.prices};
    let updated=false;
    for(const row of rows){
      const meta=row?.validation;
      if(meta?.type!=='buy_bundle')continue;
      const level=String(meta.level),price=Number(meta.price);
      if(!['8','9','10'].includes(level)||!Number.isFinite(price)||price<=0)continue;
      prices[buyPriceIdentity(level,price)]=at;updated=true;
    }
    if(updated)put(BUY_ALERTED_PRICE_KEY,{version:1,migrated:true,prices});
  }
  function buyBundleMessage(group,isRetry=false){
    const all=group.items;
    const byServer=new Map();
    for(const x of all){
      const basis=buyThresholdFor(x);
      if(!byServer.has(serverKey(x.server)))byServer.set(serverKey(x.server),{server:x.server,limit:basis.value,basis:basis.source,posts:0,quantity:x.alertQty});
      const entry=byServer.get(serverKey(x.server));entry.posts++;entry.quantity=Math.max(entry.quantity||0,x.alertQty||0);
    }
    const comparisons=[...byServer.values()].map(row=>row.server+' '+(group.price-row.limit>=0?'+':'')+(group.price-row.limit).toLocaleString('ko-KR')+'원');
    const title=titleOnly(all[0]?.title||'미확인');
    const lines=[
      '🔔 신규 경쟁 구매가 · '+group.level+'레벨',
      '개당 '+won(group.price),
      '내 매입가 대비 '+comparisons.join(' · '),
      '서버 '+byServer.size+'곳 · 동일 가격 구매글 '+all.length+'건',
      '대표 제목: '+title.slice(0,110),
    ];
    return lines.join('\n');
  }
  function setBundleDelivered(storageKey,key,eventId,status,retryAt=0){
    const state=get(storageKey,{})||{},p=state.groups?.[key];
    if(!p||p.eventId!==eventId)return;
    p.delivery=status;p.nextRetryAt=retryAt;put(storageKey,state);
  }
  function sendBundleAlert(storageKey,key,eventId,group,isRetry=false){
    if(!settings.telegramEnabled || !settings.telegramToken || !settings.telegramChatId)return;
    // 전송 직전 서버별 기준 재검증. 더 낮은 수동 기준과 혼합되지 않도록 한다.
    const eligible=group.items.filter(x=>!isOwnBuyPost(x)&&eligibleQty(x,'buy')&&buyThresholdFor(x).value>0&&group.price>buyThresholdFor(x).value);
    if(!eligible.length)return;
    const actual={...group,items:eligible};
    appendEvidence({type:'buy_alert_bundle_attempt',level:group.level,price:group.price,
      servers:[...new Set(eligible.map(x=>x.server))],title:titleOnly(eligible[0].title),
      posts:eligible.length,cycle:eventId,isRetry});
    const highDelta=Math.max(...eligible.map(x=>group.price-buyThresholdFor(x).value));
    const urgent=settings.fastBuyAlertsEnabled && highDelta>=settings.fastBuyDelta;
    const validation={type:'buy_bundle',level:group.level,price:group.price,titleKey:key,
      urgent,isRetry:!!isRetry,title:titleOnly(eligible[0]?.title||'미확인'),
      posts:eligible.map(x=>({server:canonicalServer(x.server),qty:x.alertQty,registrationNumber:x.registrationNumber||'',
        badge:badgeCanonical(x.badge||''),watchedGroup:watchBadgeKey(x.badge||''),
        observedBasis:buyThresholdFor(x).value,observedAt:Date.now()})).slice(0,200)};
    rememberTitleLabel(key,validation.title);
    queuePriceNotification(buyBundleMessage(actual,false),'newtitle:'+key,validation).then(ok=>{
      if(!ok)return;
      // 텔레그램에 전송되기 전까지는 queued 상태. 취소되면 다시 첫 알림 가능.
      setBundleDelivered(storageKey,key,eventId,'queued',0);
      runtime.telegramStatus=urgent?'🚀 중요 구매글 빠른 전송 대기':'⏳ 구매 알림 '+digestPending()+'건 · 1분 묶음 대기';updateUi();
      if(urgent)flushPriceDigest().catch(e=>console.warn('[IM EASY] 빠른 전송 실패',safeError(e.message)));
    }).catch(err=>{
      setBundleDelivered(storageKey,key,eventId,'pending',Date.now()+120000);
      runtime.telegramStatus='❌ 묶음 알림 대기함 저장 실패: '+err.message;updateUi();
    });
  }
  // v2.8.4.8 1회성 복구: 사용자가 수신하지 못했다고 확인한 9레벨 30,000원.
  // 이 키만 지우며, 나머지 실제 알림 기록과 텔레그램/기준가 설정은 변경하지 않는다.
  const NOT_RECEIVED_REPAIR_KEY='v2848_missing_9_30000_repaired';
  function recoverUserConfirmedMissingPrice(){
    if(get(NOT_RECEIVED_REPAIR_KEY,false))return;
    const priceKey=buyPriceIdentity('9',30000),outboxId='newbuy:'+priceKey;
    const saved=get(BUY_ALERTED_PRICE_KEY,null);
    if(saved?.prices && Object.prototype.hasOwnProperty.call(saved.prices,priceKey)){
      delete saved.prices[priceKey];saved.migrated=true;put(BUY_ALERTED_PRICE_KEY,saved);
    }
    const box=readDigest();
    if(box.sent?.[outboxId]){delete box.sent[outboxId];put(PRICE_DIGEST_KEY,box);}
    // 과거 상태도 복구하여 아직 표시 중인 30,000원 글을 다시 평가하게 한다.
    if(settings.buyUrl){
      const storeKey=buyBundleKey(settings.buyUrl),store=get(storeKey,null);
      if(store?.groups?.[priceKey]){
        const old=store.groups[priceKey];old.delivery='pending';old.nextRetryAt=0;
        put(storeKey,store);
      }
    }
    put(NOT_RECEIVED_REPAIR_KEY,true);
  }
  recoverUserConfirmedMissingPrice();
  // 기존 버전에서 가격만 기억한 기록은 제목이 달라도 알림을 막을 수 있어 사용하지 않는다.

  async function processBuyPrices(url,items,suppressPrices=new Set(),coverage={exhaustive:false,windowComplete:false,cutoff:0},suppressedRegIds=new Set()) {
    const storageKey=buyLiveKey(url), bundleStorage=buyBundleKey(url);
    const run=()=>{
      const now=Date.now();
      let live=get(storageKey,null);
      const migrated=!live || live.version!==3 || !live.groups;
      if(migrated)live={version:3,groups:{},lastCompleteAt:0};
      let notice=get(bundleStorage,null);
      if(!notice || notice.version!==1 || !notice.groups)notice={version:1,groups:{}};
      const acked=readAckedBuyPrices(notice).prices;
      const digest=readDigest();
      const priceDrops=get(OWN_PRICE_DROP_RECHECK_KEY,{})||{};
      const ownSnapshots=readOwnGroupSnapshots();
      const seen=new Map(),bundles=new Map();
      // 비발송 매물에 대해서도 확인 가능한 근거를 남긴다. 검사당 일부만 기록해 성능 유지.
      let skipAuditCount=0,oldPriceMuted=0;
      for(const x of items){
        if(!x.verified||!x.server||!Number.isFinite(x.unitPrice)||!eligibleQty(x,'buy')||isOwnBuyPost(x)){
          if(skipAuditCount<15 && !isOwnBuyPost(x)) {
            const why=!x.verified?'개당 가격 검증 미완료':!x.server?'서버 인식 불가':
              !Number.isFinite(x.unitPrice)?'개당 가격 미확인':!eligibleQty(x,'buy')?
              '구매 수량 '+(x.alertQty??'미확인')+'개(요구 '+settings.minAlertQty+'개)':'기타';
            journalAlert('매물 제외', 'candidate:'+(x.registrationNumber||x.id||'unknown'),
              {level:x.key,price:x.unitPrice,server:x.server,reason:why});
            skipAuditCount++;
          }
          continue;
        }
        const k=marketPriceKey(x),price=Math.round(x.unitPrice);
        if(!seen.has(k))seen.set(k,{price,sample:x,count:0,postedAt:null,hasRecent:false,hasTracked:false});
        const g=seen.get(k);g.count++;
        if(Number.isFinite(x.postedAt)&&(!Number.isFinite(g.postedAt)||x.postedAt>g.postedAt))g.postedAt=x.postedAt;
        if(Number.isFinite(x.postedAt)&&x.postedAt>=coverage.cutoff)g.hasRecent=true;
        if(!Number.isFinite(x.postedAt)&&!coverage.deep)g.hasRecent=true;
        if(coverage.previouslyTrackedIds?.has(x.registrationNumber||x.id))g.hasTracked=true;
        // 이 글은 이미 지정 배지 신규저가 알림으로 보내므로 신규 구매가 중복만 제외.
        // 가격 현황 및 서버별 시세 관측에는 계속 포함한다.
        if(suppressedRegIds.has(x.registrationNumber))continue;
        const basisInfo=buyThresholdFor(x),basis=basisInfo.value;
        if(basisInfo.unverified || basis<=0||price<=basis){
          journalAlert(basisInfo.unverified?'내 매입가 미확인':'기준 미달',
            'candidate:'+(x.registrationNumber||x.id||x.key+'|'+price+'|'+serverKey(x.server)),
            {level:x.key,price,server:x.server,reason:basisInfo.unverified?
              '서버별 내 매입가 미관측으로 판단 보류':basis<=0?'해당 레벨 구매 감시 기준 0원(꺼짐)':
              '개당 '+won(price)+' / 적용 내 기준 '+won(basis)+' (초과 아님)'});
          continue;
        }
        if(isProtectedOwnDropCompetitorPrice(x)){
          oldPriceMuted++;
          if(oldPriceMuted<=12)journalAlert('내 가격 인하 전 기존 경쟁가 차단',
            'old-competitor:'+(x.registrationNumber||x.id),
            {level:x.key,price,server:x.server,
              reason:'내 가격 인하 전부터 관측한 동일 경쟁자의 기존 금액 · 재등록번호 변경 시에도 알림 없음'});
          continue;
        }
        const bk=buyBundleId(x);
        if(!bundles.has(bk))bundles.set(bk,{level:x.key,price,title:titleOnly(x.title),titleKey:bk,items:[],recent:false,tracked:false,basisLowered:false,postedAt:null,serverKeys:new Set(),suppress:false,hasOldDelivered:false});
        const b=bundles.get(bk);b.items.push(x);b.serverKeys.add(serverKey(x.server));
        b.recent ||= g.hasRecent;b.tracked ||= g.hasTracked;
        const ownGroupKey=serverKey(x.server)+'|'+x.key;
        const dropWindow=priceDrops[ownGroupKey];
        b.basisLowered ||= !!(dropWindow && now-(Number(dropWindow.at)||0)<=OWN_PRICE_DROP_RECHECK_TTL &&
          Number(dropWindow.to)===Number(ownSnapshots[ownGroupKey]?.price) &&
          price>Number(dropWindow.to) && price<=Number(dropWindow.from));
        if(Number.isFinite(x.postedAt)&&(!Number.isFinite(b.postedAt)||x.postedAt>b.postedAt))b.postedAt=x.postedAt;
        if(suppressPrices.has(x.key+'|'+price+'|'+serverKey(x.server)) || suppressPrices.has(x.key+'|'+price))b.suppress=true;
        // live.groups[*].delivery='sent'는 전송 근거가 아니라 내부 상태일 수 있다.
        // 실제 텔레그램 성공 이력이 없으면 가격 알림 완료로 취급하지 않는다.
      }
      // 기존 서버별 상태는 가격 현황/소멸 추적을 위해 유지한다.
      for(const [k,g] of seen){
        let p=live.groups[k];
        if(!p||!p.active){p={active:true,missing:0,lastSeen:now,firstSeen:now,eventId:hash(k+'|'+now),eventCounter:(p?.eventCounter||0)+1,delivery:p?.delivery||'pending'};live.groups[k]=p;}
        p.active=true;p.missing=0;p.lastSeen=now;p.count=g.count;
        if(Number.isFinite(g.postedAt))p.postedAt=g.postedAt;
      }
      for(const [k,p] of Object.entries(live.groups)){
        const canVerifyAbsent=coverage.exhaustive||(coverage.windowComplete&&Number.isFinite(p.postedAt)&&p.postedAt>=coverage.cutoff);
        if(!p.active||seen.has(k)||!canVerifyAbsent)continue;
        p.missing=(p.missing||0)+1;
        if(p.missing>=BUY_MISSING_SCANS){p.active=false;p.inactiveAt=now;}
      }
      if(coverage.exhaustive)live.lastCompleteAt=now;
      live.groups=Object.fromEntries(Object.entries(live.groups).filter(([,p])=>p.active||now-(p.inactiveAt||now)<14*86400000).sort((a,b)=>(b[1].lastSeen||0)-(a[1].lastSeen||0)).slice(0,8000));
      put(storageKey,live);
      const jobs=[];let newlyActive=0,absent=0;
      const delivered=readBuyTitleSent().items;
      for(const [key,b] of bundles){
        let p=notice.groups[key];
        if(!p){p={active:true,missing:0,lastSeen:now,firstSeen:now,eventCounter:1,
            eventId:hash(key+'|'+now),delivery:'observed',postedAt:b.postedAt};
          notice.groups[key]=p;newlyActive++;
        }else if(!p.active){p.active=true;newlyActive++;}
        p.active=true;p.missing=0;p.lastSeen=now;p.servers=[...b.serverKeys];p.count=b.items.length;
        if(Number.isFinite(b.postedAt))p.postedAt=b.postedAt;
        const explain={level:b.level,price:b.price,server:b.items[0]?.server,
          reason:'서버 '+[...b.serverKeys].join(', ')+' / 제목 '+String(b.title).slice(0,70)};
        if(delivered[key]||digest.sent?.['newtitle:'+key]){
          journalAlert('이미 전송되어 차단','newtitle:'+key,{...explain,reason:'텔레그램 전송 성공 기록 존재'});
          continue;
        }
        // 기존 시간 기준을 유지하되 해당 조건으로 인한 누락을 숨기지 않는다.
        if(!b.recent&&!b.tracked&&!b.basisLowered){
          journalAlert('최근 1시간 이외·미추적','newtitle:'+key,
            {...explain,reason:'1시간 신규글이 아니고 전에 추적한 등록번호도 없음'});
          continue;
        }
        if(b.suppress){
          journalAlert('가격변동 알림과 통합','newtitle:'+key,
            {...explain,reason:'같은 매물의 가격하락 또는 배지 변동 알림에 통합됨'});
          continue;
        }
        if(digest.items?.['newtitle:'+key]){
          // 발송 전인 1분 사이 추가된 서버는 이미 대기 중인 묶음에 합친다.
          jobs.push({key,eventId:p.eventId,group:b,retry:false});
          continue;
        }
        const representative=b.items[0];
        journalAlert('새 제목 가격 조건 충족','newtitle:'+key,
          {level:b.level,price:b.price,server:representative?.server,
           reason:'같은 제목의 다른 서버는 한 번만 전송'});
        jobs.push({key,eventId:p.eventId,group:b,retry:false});
      }
      // 완전히 확인하지 못한 검사에서는 절대 '사라짐'으로 처리하지 않는다.
      for(const [key,p] of Object.entries(notice.groups)){
        if(!p.active||bundles.has(key))continue;
        const canVerifyAbsent=coverage.exhaustive || (coverage.windowComplete&&Number.isFinite(p.postedAt)&&p.postedAt>=coverage.cutoff);
        if(!canVerifyAbsent)continue;
        p.missing=(p.missing||0)+1;
        if(p.missing>=BUY_MISSING_SCANS){p.active=false;p.inactiveAt=now;absent++;}
      }
      notice.groups=Object.fromEntries(Object.entries(notice.groups)
        .filter(([,p])=>p.active||now-(p.inactiveAt||now)<14*86400000)
        .sort((a,b)=>(b[1].lastSeen||0)-(a[1].lastSeen||0)).slice(0,7000));
      put(bundleStorage,notice);
      return {jobs,active:bundles.size,newlyActive,absent,oldPriceMuted};
    };
    const out=navigator.locks && typeof navigator.locks.request==='function'
      ?await navigator.locks.request('im_gem_buy_bundles_'+hash(urlKey(url)),run):run();
    runtime.liveBuy={active:out.active,rearmed:out.absent,added:out.newlyActive};
    runtime.oldPriceGuardMuted=out.oldPriceMuted;
    for(const job of out.jobs)sendBundleAlert(bundleStorage,job.key,job.eventId,job.group,job.retry);
    return out.jobs.length;
  }

  // v2.8: 매물은 등록번호로 식별하고 시장 가격은 서버+레벨로 집계한다.
  // '현재'는 저장한 검색 목록에서 관측된 범위만 뜻하며 실제 거래 완료 여부는 판단하지 않는다.
  const MARKET_LIVE_KEY='market_live_v280';
  const OWN_POST_INVENTORY_KEY='observed_my_post_inventory_v280';
  const ALERT_EVIDENCE_KEY='alert_evidence_v280';
  const BUY_LIVE_KEY_PREFIX='buy_live_price_events_v280_';
  // v2.8.6은 새 제목별 기록을 별도로 관리하여 과거 서버별 기록이 새 제목을 숨기지 않는다.
  const BUY_MISSING_SCANS=2;
  const marketGroup=(x)=>serverKey(x.server||'서버 미확인')+'|'+x.key;
  const marketPriceKey=(x)=>marketGroup(x)+'|'+Math.round(x.unitPrice);
  const medianOf=(arr)=>{
    if(!arr.length)return null;
    const n=[...arr].sort((a,b)=>a-b),i=Math.floor(n.length/2);
    return n.length%2?n[i]:(n[i-1]+n[i])/2;
  };
  // 사용자명이 안 보일 때 제목/가격/배지 조합을 표본 그룹으로만 묶는다.
  // 이는 같은 거래자를 확정한 것이 아니며 이상치 계산 편향을 줄이기 위한 제한적 보정이다.
  function independentPriceSamples(rows){
    const selected=new Map();
    for(const x of rows){
      const independent=watchBadgeKey(x.badge)===MERGED_BADGE_ID ? 'merged-watch:'+MERGED_BADGE_ID :
        x.sellerKey ? 'user:'+x.sellerKey :
        'similar:'+ownTitleKey(x.title||'')+'|'+Math.round(x.unitPrice)+'|'+badgeCanonical(x.badge||'');
      // 한 사용자의 여러 글은 해당 시장에서 가장 높은 구매가로 대표한다.
      const prev=selected.get(independent);
      if(!prev || x.unitPrice>prev.unitPrice)selected.set(independent,x);
    }
    return [...selected.values()];
  }
  function analyzeMarket(items){
    const groups=new Map();
    for(const x of items){
      // VANTA recommendations must NEVER chase our own purchased listings.
      // This is unconditional, even when Telegram's optional own-post filter is disabled.
      if(!x.verified || !x.server || !Number.isFinite(x.unitPrice) ||
         !eligibleQty(x,'buy') || isRegisteredOwnPost(x))continue;
      const key=marketGroup(x);
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(x);
    }
    const out=[];
    for(const [key,rows] of groups){
      const distinct=independentPriceSamples(rows);
      const prices=distinct.map(x=>x.unitPrice);
      const median=medianOf(prices);
      const sufficient=prices.length>=settings.highOutlierMinSamples;
      const boundary=sufficient?Math.ceil(median*(1+settings.highOutlierPct/100)):null;
      const outliers=sufficient?rows.filter(x=>x.unitPrice>boundary):[];
      const regular=sufficient?rows.filter(x=>x.unitPrice<=boundary):rows;
      const maxItem=rows.reduce((a,b)=>a.unitPrice>=b.unitPrice?a:b);
      const normalMax=regular.length?Math.max(...regular.map(x=>x.unitPrice)):null;
      const own=ownReferenceFor(maxItem.server,maxItem.key);
      const basis=buyThresholdFor(maxItem);
      const effective=basis.value;
      out.push({key,server:maxItem.server,level:maxItem.key,total:rows.length,distinct:distinct.length,
        median,highBoundary:boundary,highest:maxItem.unitPrice,
        competitorHighest:maxItem.unitPrice,normalMax,highCount:outliers.length,
        outliers:[...new Set(outliers.map(x=>x.unitPrice))].sort((a,b)=>b-a),
        enoughSamples:sufficient, myPrice:effective,
        basis:basis.unverified?'미확인 · 알림 보류':(basis.source.includes('자동')?'자동':'수동'),
        highestRegistrationNumber:maxItem.registrationNumber||'',
      });
    }
    return out.sort((a,b)=>a.server.localeCompare(b.server,'ko')||Number(a.level)-Number(b.level));
  }
  function appendEvidence(event){
    const now=Date.now();
    const stored=get(ALERT_EVIDENCE_KEY,[]);
    const arr=Array.isArray(stored)?stored:[];
    arr.push({time:now,...event});
    put(ALERT_EVIDENCE_KEY,arr.filter(x=>x&&now-x.time<30*86400000).slice(-180));
  }
  function renderMarket(){
    if(!overlay)return;
    const body=overlay.getElementById('market-current-body');
    const summary=overlay.getElementById('market-current-status');
    const own=overlay.getElementById('my-post-current-status');
    const data=runtime.market;
    const stale=data.updatedAt && Date.now()-data.updatedAt > Math.max(180000,3*settings.pollSec*1000);
    if(summary) summary.textContent='최근 1시간 / '+settings.pollSec+'초 · 기존 매물 10분 간격 넓은 재확인(최대 20페이지) · '+(runtime.pageScan.buy||'검사 대기')+' · '+(stale?'⚠️ 마지막 관측 오래됨 · ':'')+(data.status||'검사 대기');
    renderOwnInventory();
    if(own)own.textContent='보관 등록번호 '+settings.myBuyIds.length+'개 · 이번 감시 목록 관측 '+(data.ownPosts||0)+'개 · 나머지는 미관측(삭제 여부 알 수 없음)';
    if(!body)return;
    const signature=JSON.stringify(data.rows)+'|'+data.updatedAt;
    if(body.dataset.signature===signature)return;
    body.dataset.signature=signature;body.replaceChildren();
    for(const x of data.rows){
      const tr=document.createElement('tr');
      const fields=[x.server,x.level+'레벨',(x.basis==='미확인 · 알림 보류'?'미관측 · 알림 보류':won(x.myPrice)),won(x.highest),
        x.enoughSamples?(x.normalMax==null?'—':won(x.normalMax)):'표본 부족',
        x.highCount?x.outliers.map(won).join(' / '):'—',
        x.distinct+'그룹 / '+x.total+'건'];
      for(let i=0;i<fields.length;i++){
        const td=document.createElement('td');td.textContent=fields[i];
        if(i===3)td.className='observed-price';
        if(i===5&&x.highCount)td.className='market-high';
        tr.appendChild(td);
      }
      body.appendChild(tr);
    }
    if(!data.rows.length){
      const tr=document.createElement('tr'),td=document.createElement('td');
      td.colSpan=7;td.textContent='표시할 유효 구매글이 없습니다. 다음 정상 검사를 기다립니다.';td.className='empty-price';tr.appendChild(td);body.appendChild(tr);
    }
  }
  // Read-only bridge: sends only aggregate market prices to VANTA on this PC.
  // No listing IDs, account identifiers, Telegram credentials, or alerts cross it.
  // Only Telegram-confirmed BUY alert prices may drive VANTA auto-match.
  const VANTA_ALERTS_KEY='vanta_confirmed_buy_alerts_v1',VANTA_ALERT_TTL=30*60*1000;
  function readDeliveredVantaBuyAlerts(){
    const now=Date.now(),stored=get(VANTA_ALERTS_KEY,[]);
    return (Array.isArray(stored)?stored:[])
      .filter(a=>a&&a.sentAt>now-VANTA_ALERT_TTL&&a.sentAt<=now+15000).slice(-100);
  }
  function recordDeliveredVantaBuyAlerts(rows,sentAt){
    const events=new Map(readDeliveredVantaBuyAlerts().map(a=>[a.id,a]));
    for(const row of rows){
      const m=row?.validation;
      if(!['buy_bundle','buy_single','watched_price_rise','competitor_price_drop','watched_relist_drop'].includes(m?.type))continue;
      const level=String(m.level||''),price=Math.round(Number(m.price));
      if(!['8','9','10'].includes(level)||!Number.isSafeInteger(price)||price<1000||price%10!==0)continue;
      for(const post of m.posts||[]){
        const listingNumber=String(post.registrationNumber||'').trim();
        const ownPrice=Math.round(Number(post.observedBasis));
        const server=canonicalServer(post.server||'');
        if(!/^[0-9]{16}$/.test(listingNumber)||settings.myBuyIds.includes(listingNumber)||
          !server||server==='서버 미확인'||!Number.isSafeInteger(ownPrice)||
          ownPrice<1000||price<=ownPrice)continue;
        const id='alert'+hash(m.type+'|'+server+'|'+level+'|'+price+'|'+listingNumber);
        events.set(id,{id,server,level,price,ownPrice,listingNumber,sentAt});
      }
    }
    put(VANTA_ALERTS_KEY,[...events.values()].sort((a,b)=>a.sentAt-b.sentAt).slice(-100));
  }
  const VANTA_BRIDGE_TOKEN_KEY='vanta_bridge_token_v1';
  const VANTA_BRIDGE_URL='http://127.0.0.1:47831/market';
  const VANTA_PAIR_URL='http://127.0.0.1:47831/pair';
  let vantaPairing=false,vantaLastPairAttempt=0;
  function pairVantaAutomatically(snapshot){
    if(typeof GM_xmlhttpRequest!=='function'||vantaPairing||Date.now()-vantaLastPairAttempt<15000)return;
    vantaPairing=true;
    vantaLastPairAttempt=Date.now();
    runtime.vantaLinkStatus='자동 연결 확인 중';
    try{
      GM_xmlhttpRequest({method:'GET',url:VANTA_PAIR_URL,
        headers:{'X-Vanta-Client':'gem-tracker'},timeout:3500,
        onload:response=>{
          vantaPairing=false;
          try{
            if(response.status!==200){runtime.vantaLinkStatus='VANTA 실행 대기';return;}
            const pairing=JSON.parse(response.responseText);
            const token=String(pairing?.token||'').trim().toLowerCase();
            if(pairing?.protocol!==1||!/^[0-9a-f]{64}$/.test(token)){
              runtime.vantaLinkStatus='연결 응답 확인 필요';return;
            }
            put(VANTA_BRIDGE_TOKEN_KEY,token);
            sendMarketToVanta(snapshot||runtime.market);
          }catch{runtime.vantaLinkStatus='연결 응답 확인 필요';}
        },
        onerror:()=>{vantaPairing=false;runtime.vantaLinkStatus='VANTA 실행 대기';},
        ontimeout:()=>{vantaPairing=false;runtime.vantaLinkStatus='VANTA 응답 대기';}
      });
    }catch{vantaPairing=false;runtime.vantaLinkStatus='VANTA 실행 대기';}
  }
  function sendMarketToVanta(snapshot){
    if(!snapshot?.updatedAt||typeof GM_xmlhttpRequest!=='function')return;
    const token=String(get(VANTA_BRIDGE_TOKEN_KEY,'')).trim().toLowerCase();
    if(!/^[0-9a-f]{64}$/.test(token)){
      pairVantaAutomatically(snapshot);
      return;
    }
    const rows=(Array.isArray(snapshot.rows)?snapshot.rows:[]).slice(0,300).map(x=>({
      server:String(x.server||'').slice(0,40),level:String(x.level||''),
      highest:Number(x.highest)||0,competitorHighest:Number(x.competitorHighest)||0,
      competitorListingNumber:/^[0-9]{16}$/.test(x.highestRegistrationNumber)?x.highestRegistrationNumber:"",
      median:Number(x.median)||0,
      normalMax:Number.isFinite(Number(x.normalMax))&&x.normalMax!=null?Number(x.normalMax):null,
      myPrice:Number.isFinite(Number(x.myPrice))&&x.myPrice!=null?Number(x.myPrice):null,
      distinct:Number(x.distinct)||0,total:Number(x.total)||0,highCount:Number(x.highCount)||0,
      basis:String(x.basis||'').slice(0,40)
    }));
    const report={schema:1,observedAt:snapshot.updatedAt,
      eligiblePosts:Number(snapshot.eligiblePosts)||0,ownPosts:Number(snapshot.ownPosts)||0,
      rows,priceAlerts:readDeliveredVantaBuyAlerts()};
    try{
      GM_xmlhttpRequest({method:'POST',url:VANTA_BRIDGE_URL,
        headers:{'Content-Type':'application/json','X-Vanta-Token':token},
        data:JSON.stringify(report),timeout:4000,
        onload:response=>{
          if(response.status===401){
            put(VANTA_BRIDGE_TOKEN_KEY,'');
            pairVantaAutomatically(runtime.market);
          }else runtime.vantaLinkStatus=response.status===204?'전송 완료':'연동 대기 ('+response.status+')';
        },
        onerror:()=>{runtime.vantaLinkStatus='VANTA 실행 대기';},
        ontimeout:()=>{runtime.vantaLinkStatus='VANTA 응답 대기';}
      });
    }catch{runtime.vantaLinkStatus='VANTA 연동 대기';}
  }
  function updateMarketSnapshot(items,allCount,ownCount){
    const rows=analyzeMarket(items);
    const now=Date.now();
    runtime.market={updatedAt:now,rows,eligiblePosts:items.length,ownPosts:ownCount,
      status:'마지막 관측 '+new Date(now).toLocaleTimeString('ko-KR')+
        ' · 유효 구매글 '+items.filter(x=>x.verified&&eligibleQty(x,'buy')).length+'건'+
        ' · 서버·레벨 '+rows.length+'조합 · 고가 분리 '+rows.reduce((n,x)=>n+x.highCount,0)+'건'};
    // 조회 범위가 비어 있거나 인증/파싱 불명인 검사는 기존 스냅샷을 갱신하지 않는다.
    put(MARKET_LIVE_KEY,{...runtime.market,scope:settings.buyUrl});
    renderMarket();
    sendMarketToVanta(runtime.market);
  }
  // 내 등록번호는 확인된 매물만 관측 기록한다. 미관측=삭제/거래완료가 아니다.
  function recordOwnPostInventory(items){
    const now=Date.now();
    const prev=get(OWN_POST_INVENTORY_KEY,{})||{};
    const posts=(typeof prev==='object' && !Array.isArray(prev))?prev:{};
    const observed=[];
    for(const x of items){
      if(!isRegisteredOwnPost(x))continue;
      observed.push(x.registrationNumber);
      posts[x.registrationNumber]={server:x.server||'서버 미확인',level:x.key,
        price:x.verified?x.unitPrice:null,title:x.title,source:x.source,
        lastSeen:now,firstSeen:posts[x.registrationNumber]?.firstSeen||now};
    }
    const allowed=new Set(settings.myBuyIds);
    for(const k of Object.keys(posts))if(!allowed.has(k))delete posts[k];
    put(OWN_POST_INVENTORY_KEY,posts);
    runtime.ownVisible=new Set(observed).size;
    renderOwnInventory();
  }
  function renderOwnInventory(){
    if(!overlay)return;
    const body=overlay.getElementById('my-observed-body');
    if(!body)return;
    const posts=get(OWN_POST_INVENTORY_KEY,{})||{};
    const entries=Object.entries(posts).filter(([id])=>settings.myBuyIds.includes(id))
      .sort((a,b)=>(b[1].lastSeen||0)-(a[1].lastSeen||0)).slice(0,18);
    const sig=JSON.stringify(entries)+'|'+(runtime.ownVisible||0);
    if(body.dataset.signature===sig)return;
    body.dataset.signature=sig;body.replaceChildren();
    for(const [id,p] of entries){
      const tr=document.createElement('tr');
      const vals=[id,p.server,p.level+'레벨',Number.isFinite(p.price)?won(p.price):'가격 미확인',
        p.lastSeen?new Date(p.lastSeen).toLocaleTimeString('ko-KR'):'미관측'];
      for(const value of vals){const td=document.createElement('td');td.textContent=value;tr.appendChild(td);}
      body.appendChild(tr);
    }
    if(!entries.length){
      const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=5;
      td.textContent='아직 내 매물번호가 목록에서 관측되지 않았습니다.';tr.appendChild(td);body.appendChild(tr);
    }
  }
  function currentOutlierInfo(item){
    const m=runtime.market.rows.find(x=>x.key===marketGroup(item));
    return m&&m.enoughSamples ? {isHigh:item.unitPrice>m.highBoundary,median:m.median,boundary:m.highBoundary,samples:m.distinct}:null;
  }

  function recordHistory(side,items) {
    const now=Date.now();
    const snapshot={t:now,p:{}};
    for(const [level] of LEVELS) {
      const prices=items.filter(x=>x.key===level).map(x=>x.unitPrice).filter(x=>Number.isFinite(x));
      // 판매 최저 호가, 구매 최고 호가. 실제 체결가가 아니라 화면에 노출된 게시가격.
      snapshot.p[level]=prices.length?(side==='sell'?Math.min(...prices):Math.max(...prices)):null;
    }
    const history=get('price_history_v25', {sell:[],buy:[]}) || {sell:[],buy:[]};
    for(const name of ['sell','buy'])if(!Array.isArray(history[name]))history[name]=[];
    const list=history[side],last=list[list.length-1];
    const changed=!last || ['8','9','10'].some(level=>last.p?.[level]!==snapshot.p[level]);
    if(!last || now-last.t>=15*60000 || (changed && now-last.t>=60000)) list.push(snapshot);
    else if(now-last.t>=5*60000) list[list.length-1]=snapshot;
    const cutoff=now-30*24*3600*1000;
    history[side]=list.filter(row=>row && row.t>=cutoff).slice(-3500);
    put('price_history_v25',history);
    renderChart();
  }
  function scanIssueKind(reason){
    const v=String(reason||'');
    if(/서버|니나브/.test(v))return '서버/제외 필터';
    if(/수량|나눗셈|개수/.test(v))return '수량/총액';
    if(/가격|금액|단가/.test(v))return '가격';
    if(/레벨|보석/.test(v))return '보석 판별';
    if(/제목/.test(v))return '제목 필터';
    return '기타';
  }
  function recordScanDiagnostic(side,parsed,coverage,elapsed,error=''){
    const now=Date.now(),issues={};
    for(const reason of parsed?.skipped||[]){const kind=scanIssueKind(reason);issues[kind]=(issues[kind]||0)+1;}
    const items=parsed?.items||[],uncertain=parsed?.uncertain||[],own=side==='buy'?items.filter(isOwnBuyPost).length:0;
    const status=error?'요청 오류':!parsed?'검사 미완료':!items.length?
      (uncertain.length?'레벨 미확인 검토 매물 인식':parsed.candidates?'파싱 실패 의심':'매물 0건/미확인'):
      coverage.complete?'정상 검사':'부분 검사';
    const record={at:now,side,status,pages:coverage.pages||1,scope:side==='buy'?(coverage.deep?'넓은 재확인':'최근 1시간'):'판매 목록',
      complete:!!coverage.complete,exhaustive:!!coverage.exhaustive,reason:String(error||coverage.reason||''),
      durationMs:elapsed,candidates:parsed?.candidates||0,recognized:items.length,uncertainLevel:uncertain.length,
      verified:items.filter(x=>x.verified).length,unknownTime:items.filter(x=>!Number.isFinite(x.postedAt)).length,
      missingId:items.filter(x=>!x.registrationNumber).length,ownExcluded:own,
      belowMinQty:side==='buy'?items.filter(x=>!isOwnBuyPost(x)&&!eligibleQty(x,'buy')).length:0,
      skipped:(parsed?.skipped||[]).length,issues,samples:(parsed?.skipped||[]).slice(0,4).map(x=>String(x).slice(0,90))};
    const all=get(DIAG_HISTORY_KEY,[])||[];
    all.push(record);put(DIAG_HISTORY_KEY,all.slice(-60));runtime.scanQuality[side]=record;
    return record;
  }
  function diagnosticReport(){
    const history=get(DIAG_HISTORY_KEY,[])||[];
    const lines=['ItemMania Gem Tracker v'+VERSION+' · 로컬 감시 자가진단',
      '상태: '+(settings.buyEnabled?'구매 ON':'구매 OFF')+' / '+(settings.sellEnabled?'판매 ON':'판매 OFF'),
      '알림: 기본 가격 60초 통합 '+(settings.priceDigestEnabled?'ON':'OFF')+' / 지정 경쟁자 하락은 기존 방식 / 동일가 하락 1시간 모음 '+equalDropPending()+'건 / 일반 경쟁가 하락 1시간 모음 '+generalDropPending()+'건 '+(settings.generalPriceDropAlerts?'ON':'OFF')+' / 일반 대기함 '+digestPending()+'건',
      '알림 실패·취소·보류 기록은 별도 「알림 진단 결과 복사」에서 확인',
      '구매글 최소 수량 '+settings.minAlertQty+'개 / 제외 서버 '+settings.excludedServers.join(', '),
      '등록된 내 글 번호 '+settings.myBuyIds.length+'개',
      '※ 봇 토큰·채팅 ID·목록 주소는 보고서에 포함하지 않음'];
    for(const side of ['buy','sell']){
      const r=runtime.scanQuality[side]||history.findLast?.(x=>x.side===side);
      lines.push('\n['+(side==='buy'?'구매':'판매')+']');
      if(!r){lines.push('아직 검사 이력 없음');continue;}
      lines.push('마지막 '+new Date(r.at).toLocaleString('ko-KR')+' · '+r.status+' · '+r.pages+'페이지 · '+r.durationMs+'ms');
      lines.push('후보 '+r.candidates+' / 인식 '+r.recognized+' / 레벨 미확인 '+(r.uncertainLevel||0)+' / 단가 검증 '+r.verified+' / 제외 '+r.skipped+' / 내 글 '+r.ownExcluded);
      lines.push('등록번호 미확인 '+r.missingId+' / 시간 미확인 '+r.unknownTime+' / 구매 수량 미달 '+r.belowMinQty);
      lines.push('제외 이유: '+(Object.entries(r.issues).map(([k,v])=>k+' '+v).join(' · ')||'없음'));
      if(r.reason)lines.push('범위/오류: '+r.reason);
      for(const v of r.samples)lines.push('예시: '+v);
    }
    lines.push('\n[최근 검사 최대 10건]');
    for(const r of history.slice(-10))lines.push(new Date(r.at).toLocaleTimeString('ko-KR')+' '+(r.side==='buy'?'구매':'판매')+' '+r.status+' · '+r.pages+'페이지 · '+r.recognized+'/'+r.candidates+'건 · '+r.durationMs+'ms');
    return lines.join('\n');
  }
  function updateDiagnosticUi(){
    if(!overlay)return;
    const summary=overlay.getElementById('scan-auto-diagnostic');
    if(!summary)return;
    const h=get(DIAG_HISTORY_KEY,[])||[];
    const last=h.at(-1);
    summary.textContent=last?'최근 '+(last.side==='buy'?'구매':'판매')+' '+last.status+' · '+last.pages+'페이지 · 인식 '+last.recognized+'/'+last.candidates+'건 · 레벨 미확인 '+(last.uncertainLevel||0)+'건 · 파싱 제외 '+last.skipped+'건 · 등록번호 미확인 '+last.missingId+'건 · 알림 대기 '+digestPending()+'건':'검사 후 인식률·제외 사유·오류를 표시합니다.';
  }
  const healthKey=side=>'health_v25_'+side;
  // 아이템매니아의 일부 목록은 서버 HTML에서 0건으로 나오다가
  // 브라우저 JS에서 나중에 매물이 채워진다. 인식 0건은 장애 경고 사유가 아니다.
  function healthRecord(side, state, reason='') {
    const st=get(healthKey(side),{}) || {};
    // v2.6.1의 '0건이면 2회 실패' 기록은 거짓 장애일 수 있으므로 이월하지 않는다.
    if(st.healthLogicVersion!=='2.6.3') {
      st.healthLogicVersion='2.6.3';st.failures=0;st.unverified=0;st.parseFailures=0;
      st.alerted=false;st.warningType='';st.lastError='';
    }
    const label=side==='buy'?'구매':'판매';
    const canSend=!!(settings.telegramEnabled&&settings.telegramToken&&settings.telegramChatId);
    if(state==='ok') {
      st.failures=0;st.unverified=0;st.parseFailures=0;st.alerted=false;st.warningType='';
      st.lastOk=Date.now();st.lastError='';
      runtime.health[side]='✅ 정상 · 매물 읽기 성공 '+new Date(st.lastOk).toLocaleTimeString('ko-KR');
      put(healthKey(side),st);
      return;
    }
    st.lastError=String(reason).slice(0,160);
    if(state==='partial'){
      st.failures=0;st.unverified=0;st.parseFailures=0;
      runtime.health[side]='🟡 일부 페이지 매물 판독 성공 · '+String(reason).slice(0,110);
    } else if(state==='parse_suspect') {
      st.failures=0;st.unverified=0;st.parseFailures=(Number(st.parseFailures)||0)+1;
      runtime.health[side]='⚠️ 보석 후보는 있지만 인식 0건 · 파서 점검 필요 ('+st.parseFailures+'회 연속)';
      if(st.parseFailures>=3 && !st.alerted){
        st.alerted=true;st.warningType='parse_suspect';
        if(canSend)queueUrgentNotification('⚠️ 아이템매니아 '+label+' 파싱 장애 의심\n보석 후보가 3회 연속 확인됐지만 유효 매물을 읽지 못했습니다.\n검색 조건 및 화면 구조를 점검해 주세요.',
          'parser-health:'+side+':'+Date.now()).catch(e=>console.warn('[IM EASY] 파싱 경고',safeError(e.message)));
      }
    } else if(state==='unverified') {
      st.parseFailures=0;
      // 불완전한 응답은 정상이라고도 판단하지 않는다. 기존 구매글 래치/시세는 그대로 둔다.
      st.failures=0;st.unverified=(Number(st.unverified)||0)+1;
      runtime.health[side]='ℹ️ 인식 매물 0건 · 알림 없음 ('+st.unverified+'회 연속)';
      // 0건은 흔한 정상 상황. 10회·100회·무제한 연속 0건이어도 텔레그램 전송 금지.
      // 실제 HTTP/인증/보안확인 오류만 아래 'error' 분기에서 알린다.
      // 이 상태는 구매글 재알림 래치 및 시세 데이터를 바꾸지 않는다.
    } else {
      st.parseFailures=0;
      st.unverified=0;st.failures=(Number(st.failures)||0)+1;
      runtime.health[side]='⚠️ '+st.failures+'회 연속 실제 요청 오류 · '+st.lastError;
      if(st.failures>=2&&!st.alerted) {
        st.alerted=true;st.warningType='error';
        if(canSend) {
          const msg='⚠️ 아이템매니아 '+label+' 감시 요청 오류\n'+st.failures+
            '회 연속 실패\n사유: '+st.lastError+'\n브라우저 로그인, 목록 주소, 보안확인을 점검해 주세요.';
          queueUrgentNotification(msg,'health:'+side+':'+hash(st.lastError)+'|'+Date.now())
            .catch(e=>{runtime.telegramStatus='❌ 장애 경고 대기함 저장 실패: '+e.message;updateUi();});
        }
      }
    }
    put(healthKey(side),st);
  }
  function renderChart() {
    if(!overlay)return;
    const target=overlay.getElementById('im-easy-chart');
    const level=overlay.getElementById('chart-level')?.value||'9';
    const days=Number(overlay.getElementById('chart-period')?.value)||1;
    if(!target)return;
    const h=get('price_history_v25',{sell:[],buy:[]})||{sell:[],buy:[]};
    const cutoff=Date.now()-days*86400000;
    const series={};
    for(const side of ['buy','sell'])series[side]=(Array.isArray(h[side])?h[side]:[]).filter(x=>x && x.t>=cutoff && Number.isFinite(x.p?.[level])).map(x=>({t:x.t,v:x.p[level]}));
    const all=[...series.buy,...series.sell];
    if(!all.length) {target.textContent='아직 기록된 시세가 없습니다. 정상 검사부터 가격 기록을 시작합니다.';return;}
    const W=510,H=190,L=67,R=16,T=18,B=30;
    let min=Math.min(...all.map(x=>x.v)), max=Math.max(...all.map(x=>x.v));
    if(min===max) {min=Math.max(0,min-1000);max+=1000;} else {const pad=(max-min)*.13;min=Math.max(0,min-pad);max+=pad;}
    const left=cutoff,right=Date.now(),span=Math.max(1,right-left);
    const x=t=>L+(t-left)/span*(W-L-R),y=v=>H-B-(v-min)/(max-min)*(H-T-B);
    const fmt=v=>v>=10000?Math.round(v/1000)+'천':Math.round(v).toLocaleString('ko-KR');
    const safe=n=>Number(n.toFixed(2));
    let svg='<svg viewBox="0 0 '+W+' '+H+'" width="100%" role="img" aria-label="'+level+'레벨 보석 판매 최저호가와 구매 최고호가 흐름" style="background:white;border:1px solid #e2e8f0;border-radius:8px">';
    for(let i=0;i<=4;i++){const v=min+(max-min)*i/4,yy=safe(y(v));svg+='<line x1="'+L+'" y1="'+yy+'" x2="'+(W-R)+'" y2="'+yy+'" stroke="#e2e8f0"/><text x="'+(L-6)+'" y="'+(yy+4)+'" text-anchor="end" fill="#64748b" font-size="11">'+fmt(v)+'</text>';}
    for(let i=0;i<=3;i++){const tt=left+span*i/3,xx=safe(x(tt));svg+='<text x="'+xx+'" y="'+(H-7)+'" text-anchor="middle" fill="#64748b" font-size="10">'+new Date(tt).toLocaleDateString('ko-KR',{month:'numeric',day:'numeric'})+'</text>';}
    for(const side of ['sell','buy']){
      const color=side==='sell'?'#2563eb':'#dc2626';
      const arr=series[side];
      if(!arr.length)continue;
      const coords=arr.map(p=>safe(x(p.t))+','+safe(y(p.v))).join(' ');
      if(arr.length===1)svg+='<circle cx="'+safe(x(arr[0].t))+'" cy="'+safe(y(arr[0].v))+'" r="4" fill="'+color+'" />';
      else svg+='<polyline points="'+coords+'" fill="none" stroke="'+color+'" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />';
    }
    svg+='</svg>';
    const sell=series.sell.at(-1)?.v,buy=series.buy.at(-1)?.v;
    target.innerHTML=svg+'<div class="muted" style="margin-top:5px;color:#334155"><span style="color:#2563eb">●</span> 판매 최저호가 '+(Number.isFinite(sell)?won(sell):'기록 없음')+'　<span style="color:#dc2626">●</span> 구매 최고호가 '+(Number.isFinite(buy)?won(buy):'기록 없음')+'</div>';
  }

  async function fetchList(url,options={}) {
    if(!isAllowedUrl(url) || (options.method==='POST' && listPageSide(url)!=='buy'))
      throw new Error('허용되지 않은 목록 요청');
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),12000);
    let html;
    try {
      const init={credentials:'include',cache:'no-store',signal:controller.signal,headers:{'Cache-Control':'no-cache'}};
      if(options.method==='POST') {
        init.method='POST';
        init.body=options.body;
        init.headers['Content-Type']='application/x-www-form-urlencoded;charset=UTF-8';
      }
      const response=await fetch(url,init);
      if(!response.ok) throw new Error('HTTP '+response.status);
      html=await response.text();
    } catch(e) {
      if(e?.name==='AbortError') throw new Error('목록 응답 12초 초과');
      throw e;
    } finally {clearTimeout(timeout);}
    if(/captcha|비정상적인 접근|보안문자|접근이 제한|자동화된 접근/.test(html)) throw new Error('보안 확인 페이지 감지 — 브라우저에서 확인 필요');
    const doc=new DOMParser().parseFromString(html,'text/html');
    if(/(?:로그인|아이디)\s*하(?:세|여)|로그인이 필요/.test(clean(doc.body?.textContent).slice(0,500)) && doc.querySelector('input[type="password"]')){
      throw new Error('로그인 화면 감지 — 로그인 상태를 확인하세요');
    }
    return doc;
  }
  // 페이지 링크/폼에서 실제로 확인된 이동 방법만 이용한다.
  // 알 수 없는 페이지 파라미터를 임의로 붙여 1페이지를 5회 읽는 오류를 막는다.
  const PAGE_FIELD_RE=/^(?:page|pageno|page_no|page_num|pageNum|pageNo|nowpage|now_page|currentpage|current_page|pageindex|page_index|pg)$/i;
  const PAGE_AREA_RE=/pag(e|ing|ination|inate)|페이징|페이지|page_wrap|pager/i;
  const requestGap=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  function safeListRoute(url,base) {
    try {
      const u=new URL(url,base),b=new URL(base);
      if(u.origin!==b.origin || u.pathname!==b.pathname || listPageSide(u.href)!=='buy')return null;
for(const [k,v] of b.searchParams){
        if(!u.searchParams.has(k) && !/^_im_gem_refresh$/.test(k))u.searchParams.set(k,v);
      }
      u.hash='';return u.href;
    }catch{return null;}
  }
  function extractPageRoute(doc,base,page) {
    const wants=String(page);
    const nodes=[...doc.querySelectorAll('a[href],a[onclick],button[onclick],[data-page]')];
    // 페이징 블록 안의 숫자 링크만 대상으로 삼아 매물 수량/가격 클릭 오탐을 막는다.
    for(const node of nodes) {
      const p=node.closest('nav,[class*="pag" i],[id*="pag" i],[aria-label*="페이지"], [role="navigation"]');
      const text=clean(node.textContent||node.getAttribute('aria-label')||'');
      const annotated=node.getAttribute('data-page')||'';
      if(!p && !PAGE_AREA_RE.test((node.getAttribute('class')||'')+' '+(node.getAttribute('id')||'')))continue;
      if(text!==wants && annotated!==wants && text!==wants+'페이지' && text!==wants+' page')continue;
      const href=node.getAttribute('href')||'';
      if(href && !/^javascript:|^#$|^#$/i.test(href)) {
        const target=safeListRoute(href,base);
        if(target && target!==base)return {url:target,method:'GET',page,source:'목록 페이지 링크'};
      }
      // 자바스크립트 페이지 이동일 때에는 GET/POST 목록 폼 안의 페이지 필드를 확인한다.
      const onclick=(node.getAttribute('onclick')||'')+' '+href;
      const matchesPage=new RegExp('(?:\\(|[,\\s"\'])'+wants+'(?:\\)|[,\\s"\'])').test(onclick);
      if(!matchesPage && !annotated)continue;
      const forms=[node.closest('form'),...doc.querySelectorAll('form')].filter(Boolean);
      for(const form of forms) {
        const fields=[...form.querySelectorAll('input[name],select[name]')];
        const pageInput=fields.find(el=>PAGE_FIELD_RE.test(el.name));
        if(!pageInput || form.querySelector('input[type="password"],input[type="file"]'))continue;
        const action=safeListRoute(form.getAttribute('action')||base,base);
        if(!action)continue;
        const method=(form.getAttribute('method')||'GET').toUpperCase();
        if(!['GET','POST'].includes(method))continue;
        const params=new URLSearchParams();
        for(const el of fields){
          if(el.disabled || /^(?:file|password|button|submit|reset)$/i.test(el.type||''))continue;
          if(['checkbox','radio'].includes((el.type||'').toLowerCase()) && !el.checked)continue;
          params.append(el.name,el.value||'');
        }
        params.set(pageInput.name,wants);
        if(method==='POST')return {url:action,method:'POST',body:params.toString(),page,source:'사이트 목록 POST 폼'};
        const target=new URL(action);for(const [k,v] of params)target.searchParams.set(k,v);
        return {url:target.href,method:'GET',page,source:'사이트 목록 GET 폼'};
      }
    }
    return null;
  }
  function pagerExists(doc) {
    return [...doc.querySelectorAll('nav,[class*="pag" i],[id*="pag" i]')]
      .some(el=>/[2-9]|다음|next|&gt;/i.test(clean(el.textContent||'')));
  }
  function pagerMaxNumber(doc) {
    const containers=[...doc.querySelectorAll('nav,[class*="pag" i],[id*="pag" i]')];
    const nums=[];
    for(const box of containers) for(const a of box.querySelectorAll('a,button,[data-page]')) {
      const v=String(a.getAttribute('data-page')||clean(a.textContent||''));
      if(/^\d{1,4}$/.test(v))nums.push(Number(v));
    }
    return nums.length?Math.max(...nums):0;
  }
  function listTotalCount(doc) {
    const text=clean(doc.body?.textContent||'').slice(0,2500);
    const m=text.match(/총\s*([\d,]+)\s*(?:건|개)\s*(?:의\s*상품|의\s*물품|이\s*검색|가\s*검색)?/);
    return m?Number(m[1].replace(/,/g,'')):0;
  }
  function pageFingerprint(parsed) {
    return [...new Set([...(parsed.items||[]),...(parsed.uncertain||[])].map(x=>x.registrationNumber||x.id))].sort();
  }
  function repeatPage(a,b) {
    // 프리미엄 고정글이 있어도 실제 일반글이 하나라도 달라지면 다른 페이지로 인정.
    return a.length>0 && b.length>0 && a.length===b.length && a.every((v,i)=>v===b[i]);
  }
  function isPageOlderThanWindow(parsed,cutoff) {
    const dates=parsed.items.map(x=>x.postedAt).filter(Number.isFinite);
    // 프리미엄 고정글이나 시간 칸 인식 오류가 섞였을 가능성이 있으면 계속 검색한다.
    if(parsed.items.length<3||dates.length/parsed.items.length<0.85)return false;
    return Math.max(...dates)<cutoff;
  }
  async function fetchBuyPagesTimed(url,{deep=false}={}) {
    const now=Date.now(),cutoff=now-BUY_RECENT_WINDOW_MS;
    const limit=deep?BUY_DEEP_PAGE_CEILING:BUY_RECENT_PAGE_CEILING;
    const firstDoc=await fetchList(url);
    let doc=firstDoc,first=parseListings(doc,url);
    if(sameListContext(url,location.href)) {
      // 기존 방식은 서버 응답/현재 화면 중 하나만 골라서 네 글을 놓칠 수 있었다.
      const live=parseListings(document,url);
      const fromServer=first.items.length,fromScreen=live.items.length;
      first=mergeBuyPageRead(first,live);
      if(fromScreen>fromServer+2){
        journalAlert('서버 GET 목록과 현재 화면 차이','screen-drift',
          {reason:'서버 응답 인식 '+fromServer+'건 / 현재 화면 '+fromScreen+'건 · POST 검색·동적 렌더링 가능성'});
      }
      // 페이지 링크는 실제 서버 응답에서 찾고 현재 화면 결과는 첫 페이지에 병합한다.
    }
    const all=[first];const firstFingerprint=pageFingerprint(first);
    let completed=true,exhaustive=false,windowComplete=false,reason='',failure='',lastDoc=doc,read=1;
    const requested=new Set(['GET|'+url+'|']);
    if(!first.items.length && !(first.uncertain||[]).length)return {parsed:first,complete:false,exhaustive:false,windowComplete:false,cutoff,pages:1,reason:'첫 페이지 인식 0건',deep};
    if(!deep&&isPageOlderThanWindow(first,cutoff))windowComplete=true;
    for(let page=2;page<=limit && !(windowComplete&&!deep);page++) {
      const route=extractPageRoute(lastDoc,url,page)||extractPageRoute(doc,url,page);
      if(!route) {
        const maxShown=Math.max(pagerMaxNumber(doc),pagerMaxNumber(lastDoc));
        if((maxShown>=page || (!maxShown && (pagerExists(lastDoc)||pagerExists(doc)))) ||
           (page===2 && listTotalCount(doc)>first.candidates)) {
          completed=false;reason=page+'페이지 이동 경로 미확인 (페이지네이션 검증 필요)';
        }else{exhaustive=true;windowComplete=true;}
        break;
      }
      const requestKey=route.method+'|'+route.url+'|'+(route.body||'');
      if(requested.has(requestKey)){completed=false;reason='페이지 경로 중복';break;}
      requested.add(requestKey);
      await requestGap(BUY_PAGE_PAUSE_MS);
      let nextDoc;
      try{nextDoc=await fetchList(route.url,route);}
      catch(e){completed=false;reason=page+'페이지 요청 실패: '+e.message;failure=e.message;break;}
      const next=parseListings(nextDoc,url);
      if(repeatPage(firstFingerprint,pageFingerprint(next))){completed=false;reason=page+'페이지가 첫 페이지와 동일';break;}
      if(!next.items.length && !(next.uncertain||[]).length){completed=false;reason=page+'페이지 매물 인식 0건';break;}
      all.push(next);read++;lastDoc=nextDoc;
      if(isPageOlderThanWindow(next,cutoff))windowComplete=true;
    }
    // 안전 상한에 도달했는데 더 오래된 글이 존재할 수 있으면 '모두 확인'이라고 표시하지 않는다.
    if(read>=limit&&!exhaustive){
      if(deep){completed=false;reason='넓은 검사 상한 '+limit+'페이지 도달 · 오래된 글 일부 미확인';}
      else if(!windowComplete){completed=false;reason='최근 1시간 경계 미도달 · '+limit+'페이지 안전 상한';}
    }
    const items=new Map(),uncertain=new Map(),skipped=[],ownProbes=[],auditSkipped=[];let candidates=0;
    for(const p of all){
      candidates+=p.candidates||0;skipped.push(...p.skipped);ownProbes.push(...(p.ownProbes||[]));
      auditSkipped.push(...(p.auditSkipped||[]));
      for(const x of p.items)items.set(x.registrationNumber?'tid:'+x.registrationNumber:x.id,x);
      for(const x of p.uncertain||[])uncertain.set(x.registrationNumber?'tid:'+x.registrationNumber:x.id,x);
    }
    for(const id of items.keys())uncertain.delete(id);
    const parsed={items:[...items.values()],uncertain:[...uncertain.values()],skipped,ownProbes:[...new Map(ownProbes.map(p=>[p.id,p])).values()],
      own8Audit:combineOwn8Audit(all.map(x=>x.own8Audit)),candidates,auditSkipped};
    // 신규 매물은 최근 한 시간. 시간 미판독 글은 정확한 연식 판단이 불가능하므로 알림 제외 대신 검사 내역에 남긴다.
    const unknownTime=parsed.items.filter(x=>!Number.isFinite(x.postedAt)).length;
    return {parsed,complete:completed&&(windowComplete||exhaustive),exhaustive,windowComplete,cutoff,pages:read,unknownTime,
      reason:reason||(unknownTime?'시간 미확인 '+unknownTime+'건':'정상'),failure,deep};
  }
  // v2.8.7.4: 같은 배지가 사실상 한 경쟁자라는 사용자의 시장 가정에 따라
  // 서로 다른 data-tid라도 배지+서버+레벨로 비교. 과거 최저가보다 낮은 *신규* 글을 감지한다.
  // 같은 번호에서의 변경은 기존 확정 경로를 우선하고, 이 경로는 '동일인 추정'으로 표기한다.
  // 기존 글이 사라졌다는 사실만으로 가격 인하라고 추측하지 않는다.
  async function alertWatchedBadgeRelistDrops(items,previous,coverage={},explicitChanges=new Map()){
    const now=Date.now(),lastGood=Number(previous?.lastGoodAt)||0;
    const holdMs=30*60000; // 오래된 배지가 오늘도 같은 가격이라고 추측하지 않는다.
    const earliest=Math.max(Number(coverage.cutoff)||now-60*60000,
      lastGood>0?lastGood-2*60000:now-3*60000);
    // 10겁과 10작은 서로 다른 품목이므로, 배지가 같더라도 겹치는 종류끼리만 비교.
    const gemKinds=title=>{const s=String(title||'').normalize('NFKC');
      return {g:/겁(?:화)?/.test(s),j:/작(?:열)?/.test(s)};};
    const comparable=(a,b)=>(a.g&&b.g)||(a.j&&b.j);
    const previousGroups=new Map();
    for(const p of Object.values(previous?.posts||{})){
      if(!p||p.own||!p.verified||!p.server||!p.level||
         !Number.isFinite(Number(p.price))||Number(p.price)<=0 ||
         !Number.isFinite(Number(p.lastSeen)) || now-Number(p.lastSeen)>holdMs ||
         Number(p.qty)<Math.max(1,Number(settings.minAlertQty)||8))continue;
      const badge=watchBadgeKey(p.badge);
      if(!badge||settings.excludedServers.some(s=>s&&serverKey(p.server).includes(serverKey(s))))continue;
      const key=watchGroupKey(String(p.level),badge,p.server);
      const price=Math.round(Number(p.price));
      if(!previousGroups.has(key))previousGroups.set(key,[]);
      previousGroups.get(key).push({price,kinds:gemKinds(p.title)});
    }
    const proposed=new Map();
    for(const x of items){
      const badge=watchBadgeKey(x.badge),id=x.registrationNumber||'';
      if(!badge||!id||!x.verified||!x.server||!eligibleQty(x,'buy')||isOwnBuyPost(x)||
         isProtectedOwnDropCompetitorPrice(x)||
         !Number.isFinite(x.unitPrice)||x.unitPrice<=0 || previous?.posts?.[id])continue;
      if(!Number.isFinite(x.postedAt)||x.postedAt<earliest||x.postedAt>now+60000){
        journalAlert('배지 재등록 신규성 미확인','badge-relist:'+id,
          {level:x.key,price:x.unitPrice,server:x.server,reason:'새 등록번호지만 등록시간 검증 불가 또는 오래된 글'});
        continue;
      }
      const groupKey=watchGroupKey(x.key,badge,x.server);
      // 같은 등록번호 가격 변경을 같은 검사에서 발견했다면 기존 확정 알림에 맡긴다.
      if(explicitChanges.has(groupKey))continue;
      const comparablePrior=(previousGroups.get(groupKey)||[])
        .filter(p=>comparable(p.kinds,gemKinds(x.title)));
      if(!comparablePrior.length)continue;
      const old={price:Math.min(...comparablePrior.map(p=>p.price))};
      const price=Math.round(x.unitPrice);
      if(price>=old.price)continue;
      const key=badge===MERGED_BADGE_ID ? mergedBadgeDropKey(x) :
        'badge-relist:'+x.key+'|'+hash(badge)+'|'+hash(serverKey(x.server))+'|'+old.price+'>'+price;
      let candidate=proposed.get(groupKey);
      if(!candidate){candidate={key,price,oldPrice:old.price,badge,x,ids:[]};proposed.set(groupKey,candidate);}
      candidate.ids.push(id);
      if(price<candidate.price){candidate.key=key;candidate.price=price;candidate.x=x;}
    }
    const suppress=new Set(),suppressedIds=new Set();let queued=0;
    for(const p of proposed.values()){
      const x=p.x;
      const message=[
        '📉 지정 경쟁자 · 신규 최저 구매가',
        x.key+'레벨  |  '+won(p.oldPrice)+' → '+won(p.price),
        x.server+' · '+p.badge+' · −'+won(p.oldPrice-p.price),
        '※ 새 등록번호 · 동일 배지 기준 추정'
      ].join('\n');
      const validation={type:'watched_relist_drop',level:x.key,price:p.price,oldPrice:p.oldPrice,
        sourceLabel:'지정 배지 재등록',competitorDropKey:hash(p.key),
        badge:p.badge,post:{registrationNumber:x.registrationNumber,server:x.server,
          badge:x.badge,qty:x.alertQty,observedBasis:buyThresholdFor(x).value}};
      if(await routeCompetitorPriceDrop(message,p.key,validation,x)){
        queued++;
        for(const id of p.ids)suppressedIds.add(id);
        suppress.add(x.key+'|'+p.price+'|'+serverKey(x.server));
        journalAlert('배지 신규저가 대기',p.key,{level:x.key,price:p.price,server:x.server,
          reason:'동일 배지·서버·레벨, 이전 관측 최저 '+won(p.oldPrice)+' / 신규 등록번호 '+x.registrationNumber});
      }
    }
    return {count:queued,suppress,suppressedIds};
  }

  // v2.8.7.3: 지정한 회원 배지 경쟁자가 내 구매가와 '동일'한 새 글을 올려도 1회 알림.
  // 기존 일반 구매글의 '내 가격 초과' 조건은 바꾸지 않는다.
  // 등록번호가 없는 글이나 기존 글을 처음 발견한 경우까지 새 글이라고 추측하지 않는다.
  const WATCH_EQUAL_SENT_KEY='watched_equal_sent_v2873';
  function readWatchEqualSent(){
    const v=get(WATCH_EQUAL_SENT_KEY,{});
    return v&&typeof v==='object'&&!Array.isArray(v)?v:{};
  }
  function watchEqualEventKey(x){
    // 세 배지는 다른 제목·등록번호·확인 계정이더라도 동일 경쟁자로 취급한다.
    if(watchBadgeKey(x.badge)===MERGED_BADGE_ID)
      return 'watchedequal:'+x.key+'|'+Math.round(x.unitPrice)+'|'+MERGED_BADGE_ID;
    // 그 외 배지는 같은 제목·레벨·가격·배지의 재등록 1회만.
    return 'watchedequal:'+buyTitleIdentity(x.key,x.unitPrice,x.title,x.registrationNumber||x.id)+'|'+watchBadgeKey(x.badge);
  }
  function rememberWatchEqualSent(rows,at){
    const saved=readWatchEqualSent();let changed=false;
    for(const row of rows){
      if(row.validation?.type!=='watched_equal')continue;
      saved[row.id]=at;changed=true;
    }
    if(changed){
      // 성공한 가격별 알림을 확인 버튼 유무와 무관하게 보존.
      const ordered=Object.entries(saved).sort((a,b)=>Number(b[1])-Number(a[1])).slice(0,12000);
      put(WATCH_EQUAL_SENT_KEY,Object.fromEntries(ordered));
    }
  }
  async function alertNewWatchedEqualPosts(items,previous,coverage={},skipIds=new Set()){
    const now=Date.now(),groups=new Map();
    // 최초 설치·재시작 직후 과거 한 시간 글이 신규 글로 쏟아지지 않도록 시간 확인.
    const lastGood=Number(previous?.lastGoodAt)||0;
    const earliest=Math.max(Number(coverage.cutoff)||now-60*60000,
      lastGood>0 ? lastGood-2*60000 : now-3*60000);
    for(const x of items){
      if(skipIds.has(x.registrationNumber)||isProtectedOwnDropCompetitorPrice(x))continue;
      const badge=watchBadgeKey(x.badge);
      if(!badge||!x.registrationNumber||!x.verified||!x.server||!eligibleQty(x,'buy')||isOwnBuyPost(x))continue;
      const basis=buyThresholdFor(x);
      if(basis.unverified||!basis.value||Math.round(x.unitPrice)!==Math.round(basis.value))continue;
      const old=previous?.posts?.[x.registrationNumber];
      // 기존 동일 번호의 가격 변경은 원래 배지 가격변동 알림에서 처리한다.
      // 기존 번호·같은 가격은 새 글이 아니므로 중복 전송하지 않는다.
      if(old)continue;
      if(!Number.isFinite(x.postedAt)||x.postedAt<earliest||x.postedAt>now+60000){
        journalAlert('배지 동일가 신규성 미확인','equal:'+x.registrationNumber,
          {level:x.key,price:x.unitPrice,server:x.server,reason:'등록시간 미확인 또는 앞선 정상 검사 이전 글'});
        continue;
      }
      const key=watchEqualEventKey(x);
      if(readWatchEqualSent()[key])continue;
      if(!groups.has(key))groups.set(key,{level:x.key,price:Math.round(x.unitPrice),badge,title:titleOnly(x.title),posts:[]});
      groups.get(key).posts.push(x);
    }
    let queued=0;
    for(const [id,g] of groups){
      const servers=[...new Set(g.posts.map(x=>x.server))];
      const text=[
        '🎯 지정 경쟁자 · 내 매입가와 동일',
        g.level+'레벨  |  '+won(g.price),
        servers.join(' · ')+' · '+g.badge,
        '거래 가능 최대 '+Math.max(...g.posts.map(x=>Number(x.alertQty)||0))+'개'
      ].join('\n');
      const meta={type:'watched_equal',level:g.level,price:g.price,badge:g.badge,title:g.title,
        posts:g.posts.map(x=>({registrationNumber:x.registrationNumber,server:x.server,qty:x.alertQty,badge:x.badge})).slice(0,100)};
      if(await queuePriceNotification(text,id,meta)){
        queued++;
        journalAlert('지정 경쟁자 동일가 대기',id,{level:g.level,price:g.price,server:servers[0],reason:'신규 data-tid · 내 매입가와 동일'});
      }
    }
    return queued;
  }
  // v2.8.7.5. 비정상 레벨 표기는 기존 8/9/10 통계 및 가격 임계치에 섞지 않는다.
  async function alertUncertainGemLevels(items){
    if(!settings.buyEnabled||!settings.unknownLevelAlerts)return 0;
    let queued=0;
    const sent=readUnknownLevelSent(),normal=readBuyPostReceipts();
    for(const x of (items||[])){
      if(!x.verified||!x.server||x.unitPrice<=0||!Number.isFinite(x.unitPrice)||
         x.alertQtyKind!=='maximum'||!eligibleQty(x,'buy')||isOwnBuyPost(x))continue;
      const reg=String(x.registrationNumber||'');
      if(reg && sent[reg+'|'+Math.round(x.unitPrice)])continue;
      if(reg && ['8','9','10'].some(l=>normal[reg+'|'+l+'|'+Math.round(x.unitPrice)]))continue;
      // 동일 등록번호는 가격이 바뀌어도 1회만 안내. 미확인 등록번호는 제목+서버+단가 지문.
      const identity=reg ? 'levelunknown:tid:'+reg :
        'levelunknown:fp:'+hash(serverKey(x.server)+'|'+titleOnly(x.title)+'|'+x.unitPrice+'|'+x.alertQty);
      const guess=estimateAnomalousGemLevel(x);
      const description=guess?'시세상 '+guess.level+'레벨 추정 (비확정 · 기준 '+won(guess.reference)+')':'레벨 추정 근거 부족';
      const message=[
        '⚠️ 레벨 미확인 겁작 구매글 · 직접 확인 필요',
        '서버: '+x.server+' · 개당 '+won(x.unitPrice),
        '거래가능 최대 '+x.alertQty+'개',
        description,
        '사유: '+x.reason,
        '제목: '+titleOnly(x.title).slice(0,110),
        (reg?'등록번호: '+reg:'등록번호 미확인 · 제목 지문으로 중복 방지'),
        '※ 8/9/10레벨 시세·기준가 알림에는 반영하지 않음'
      ].join('\n');
      const meta={type:'level_unknown',level:'?',price:Math.round(x.unitPrice),title:x.title,
        post:{server:x.server,qty:x.alertQty,registrationNumber:reg}};
      if(await queuePriceNotification(message,identity,meta)){
        queued++;journalAlert('레벨 미확인 알림 대기',identity,
          {price:x.unitPrice,server:x.server,qty:x.alertQty,reason:x.reason});
      }
    }
    return queued;
  }

  async function alertNewPostsWithStaleOwnBasis(items,previous){
    if(!settings.staleOwnPriceHeadsUp||!settings.autoBuyPriceByServer||!settings.buyEnabled)return 0;
    const now=Date.now(),groups=new Map();
    for(const x of items){
      if(!x?.registrationNumber||!x.verified||!x.server||!eligibleQty(x,'buy')||
         isRegisteredOwnPost(x)||previous?.posts?.[x.registrationNumber]||
         isProtectedOwnDropCompetitorPrice(x)||
         !Number.isFinite(x.postedAt)||x.postedAt<now-15*60000||x.postedAt>now+60000)continue;
      if(ownReferenceFor(x.server,x.key))continue;
      const old=staleOwnReferenceFor(x.server,x.key);
      if(!old||!(x.unitPrice>old.price))continue;
      const key='stale-own-basis:'+buyTitleIdentity(x.key,x.unitPrice,x.title,x.registrationNumber);
      if(!groups.has(key))groups.set(key,{x,old,posts:[]});
      groups.get(key).posts.push(x);
    }
    let queued=0;
    for(const [id,g] of [...groups].slice(0,8)){
      const outbox=readDigest();
      if(outbox.items[id]||outbox.sent?.[id])continue;
      const x=g.x;
      const servers=[...new Set(g.posts.map(p=>p.server))];
      const body=[
        '⚠️ 신규 경쟁 구매글 · 내 자동 기준가 미확인 (잠정 안내)',
        x.key+'레벨 · '+servers.join(' · '),
        '경쟁 구매가 '+won(x.unitPrice)+' / 마지막 확인한 내 가격 '+won(g.old.price),
        '내 가격 마지막 관측 '+new Date(g.old.seenAt).toLocaleString('ko-KR')+' · 최신 가격 아님',
        '거래가능 수량 '+showQty(x),
        '제목: '+titleOnly(x.title).slice(0,110),
        '※ 현재 내 가격을 검증하지 못했으므로 확정 수익/고가 알림이 아닙니다.'
      ].join('\n');
      const validation={type:'stale_basis_hint',level:x.key,price:x.unitPrice,titleKey:buyTitleIdentity(x.key,x.unitPrice,x.title,x.registrationNumber),
        title:x.title,posts:g.posts.map(p=>({server:p.server,qty:p.alertQty,registrationNumber:p.registrationNumber}))};
      if(await queuePriceNotification(body,id,validation)){
        queued++;
        journalAlert('과거 기준 신규글 주의 대기',id,{level:x.key,price:x.unitPrice,server:x.server,
          reason:'등록번호 신규 · 마지막 실제 내 가격 '+won(g.old.price)+' / 관측시각 '+new Date(g.old.seenAt).toLocaleTimeString('ko-KR')});
      }
    }
    return queued;
  }

  // 사용자 계정의 모든 글을 확인할 별도 공개 API를 임의로 가정하지 않는다.
  // 내 글이 잘 보이는 '구매 목록 검색 URL'이 있을 때만 그 목록을 독립적으로 조회한다.
  // 보이지 않은 등록번호의 가격/삭제/변경은 절대로 최신으로 간주하지 않는다.
  const OWN_SEPARATE_SCAN_KEY='own_buy_separate_last_v2879';
  async function refreshOwnBuyFromSeparateList(){
    const url=String(settings.ownBuyUrl||'').trim();
    if(!settings.autoBuyPriceByServer || !settings.buyEnabled || !url || !isAllowedUrl(url) ||
       listPageSide(url)!=='buy' || (settings.buyUrl && sameListContext(settings.buyUrl,url)))return;
    const last=Number(get(OWN_SEPARATE_SCAN_KEY,0))||0;
    if(Date.now()-last<5*60000)return;
    put(OWN_SEPARATE_SCAN_KEY,Date.now()); // 다른 탭의 과도한 요청도 제한
    try {
      const result=await fetchBuyPagesTimed(url,{deep:false});
      const mine=(result.parsed.items||[]).filter(x=>isRegisteredOwnPost(x));
      if(mine.length){
        observeOwnBuyPrices(mine,{complete:result.complete,reason:'별도 내 구매 검색 목록'});
        recordOwnPostInventory(mine);
      }
      const status=mine.length ? '내 번호 '+mine.length+'건 가격 확인 / '+result.pages+'페이지' :
        '내 번호 관측 0건 / '+result.pages+'페이지 · 기준 갱신 안 함';
      put('own_buy_scan_status_v2879',{at:Date.now(),status});
      journalAlert('내 구매 별도 검색 재확인','own-list',{reason:status});
    }catch(e){
      const status='요청 실패: '+safeError(e.message);
      put('own_buy_scan_status_v2879',{at:Date.now(),status});
      journalAlert('내 구매 별도 검색 실패','own-list',{reason:status});
    }
  }
  // 일반 감시 검색과 조건이 다른 구매 화면을 사용자가 직접 열어도 내 글은 등록번호로만 관측한다.
  function observeOwnPostsOnCurrentBuyPage(){
    if(!settings.autoBuyPriceByServer || listPageSide(location.href)!=='buy' ||
       (settings.buyUrl && sameListContext(settings.buyUrl,location.href)))return;
    try{
      const mine=parseListings(document,location.href).items.filter(x=>isRegisteredOwnPost(x));
      if(mine.length){observeOwnBuyPrices(mine,{complete:false,reason:'열린 다른 구매 검색 화면'});recordOwnPostInventory(mine);}
    }catch(e){console.warn('[IM EASY] 열린 다른 구매 검색의 내 번호 조회',safeError(e.message));}
  }

  function seenKey(side,url){return 'seen_'+side+'_'+hash(urlKey(url));}
  async function processItems(side, url, parsed, coverage={complete:true,pages:1,reason:''}) {
    // 설정 UI에는 원본 제목을 남겨서 사용자가 목록에서 '내 글 등록'을 누를 수 있게 한다.
    // 감시·그래프·배지 추적·가격별 알림에는 내 글을 모두 제외한다.
    // 내 매입가가 낮아지기 전에 수집했던 경쟁자의 가격 기록부터 보존한다.
    const priorBuyTracking=side==='buy'?readTrackedBuy(url):null;
    if(side==='buy'){runtime.ownProbes=parsed.ownProbes||[];runtime.own8Audit=parsed.own8Audit||null;
      const ownUpdate=observeOwnBuyPrices(parsed.items,coverage);
      coverage.ownBasisDrops=ownUpdate.drops;
      rememberOwnDropCompetitorPrices(ownUpdate.changes,priorBuyTracking);
      if(settings.autoBuyPriceByServer){
        const ownMissing=(parsed.items||[]).filter(x=>isRegisteredOwnPost(x)&&x.verified&&x.server&&['8','9','10'].includes(x.key)&&!ownReferenceFor(x.server,x.key));
        if(ownMissing.length){journalAlert('내 등록번호 가격은 읽었지만 자동 기준 미생성','own-basis-verify',
          {reason:'서버·레벨 '+[...new Set(ownMissing.map(x=>canonicalServer(x.server)+' '+x.key))].slice(0,8).join(', ')});}
      }
      if(parsed.items.length)recordOwnPostInventory(parsed.items);}
    const annotated=parsed.items.map(x=>({...x,isOwnPost:side==='buy'&&isOwnBuyPost(x)}));
    const eligibleItems=side==='buy'?annotated.filter(x=>!x.isOwnPost):annotated;
    const ownExcluded=annotated.length-eligibleItems.length;
    const uncertainQueued=side==='buy'?await alertUncertainGemLevels(parsed.uncertain||[]):0;
    runtime.lastItems[side]=annotated.slice(0,100);
    runtime.diagnostics[side]=parsed.skipped.slice(0,50);if(side==='buy')updateOwnReferenceStatus();
    runtime.counts[side]={candidates:parsed.candidates||0,parsed:parsed.items.length,skipped:parsed.skipped.length,ownExcluded};
    runtime.groupStats[side]=traderSummary(eligibleItems);
    runtime.matches[side]=eligibleItems.filter(x=>{const t=side==='buy'?buyThresholdFor(x).value:(Number(settings.sellMax[x.key])||0);return eligibleQty(x,side)&&t>0&&(side==='buy'?x.unitPrice>t:x.unitPrice<=t);}).length;
    // 0건은 해석 불가 상태. 알림/시세 기록/구매 래치 초기화를 수행하지 않는다.
    if(!parsed.items.length) {
      if(side==='buy' && runtime.market.updatedAt)runtime.market.status='⚠️ 이번 검사는 매물 인식 0건 · 이전 스냅샷은 최신 상태가 아닐 수 있습니다';
      runtime[side]='정상 레벨 인식 0건 · 레벨 미확인 '+(parsed.uncertain||[]).length+'건 / 별도 알림 대기 '+uncertainQueued+'건 · 후보 '+(parsed.candidates||0)+'건';
      return uncertainQueued>0;
    }
    if(eligibleItems.length)recordHistory(side,side==='buy'?eligibleItems.filter(x=>x.verified&&eligibleQty(x,'buy')):eligibleItems);
    if(side==='buy') {
      const fresh=freshTrackedBuyItems(url,eligibleItems);
      if(coverage.complete || coverage.parsed?.items?.length){
        updateMarketSnapshot(fresh.items,parsed.items.length,ownExcluded);
        runtime.market.status+=' · 오래된 추적 '+fresh.fresh+'건 재확인 최근 15분 / 장기 미확인 '+fresh.stale+'건';
        renderMarket();
      }else if(runtime.market.updatedAt)runtime.market.status='⚠️ 일부 목록만 확인 · '+(coverage.reason||'');
    }
    const now=Date.now(); let alerts=uncertainQueued;
    if(side==='buy') {
      // 배지는 가격 목록 전체 차이가 아니라 '같은 data-tid의 가격 변화'로만 통지한다.
      const previous=priorBuyTracking;
      // 기존 발송·확인 이력을 새 통합 경쟁자 키로 가져온 후 신규 알림을 판정한다.
      migrateMergedBadgeSentHistory(eligibleItems,previous);
      const staleBasisNotices=await alertNewPostsWithStaleOwnBasis(eligibleItems,previous);
      const changes=new Map();
      for(const x of eligibleItems){
        const old=previous.posts?.[x.registrationNumber||x.id];
        if(!old||!x.verified||old.price===x.unitPrice)continue;
        const badge=watchBadgeKey(x.badge);
        if(!badge)continue;
        const k=watchGroupKey(x.key,badge,x.server);
        if(!changes.has(k))changes.set(k,[]);
        changes.get(k).push({x,badge,old:old.price,newPrice:x.unitPrice});
      }
      coverage.previouslyTrackedIds=new Set(Object.keys(previous.posts||{}));
      const drops=await alertGeneralBuyerPriceDrops(eligibleItems,previous);
      const badgeRelist=await alertWatchedBadgeRelistDrops(eligibleItems,previous,coverage,changes);
      const watchEqual=await alertNewWatchedEqualPosts(eligibleItems,previous,coverage,badgeRelist.suppressedIds);
      retainObservedBuy(url,parsed.items);
      const watch=await alertObservedBadgeChanges(changes);
      const suppress=new Set([...drops.suppress,...watch.suppress]);
      alerts=await processBuyPrices(url,eligibleItems,suppress,coverage,badgeRelist.suppressedIds);
      alerts+=watch.changed.length+drops.count+watchEqual+badgeRelist.count+staleBasisNotices;
      maybeWarnAutoBasisStale();
    } else {
      const key=seenKey(side,url),store=get(key,null),seen=store&&typeof store==='object'?store:{};
      const sellerKey='sell_seller_groups_v268_'+hash(urlKey(url));
      const sellerSeen=get(sellerKey,{})||{};
      for(const x of eligibleItems) {
        const threshold=Number(settings.sellMax[x.key])||0;
        const qualifies=eligibleQty(x,'sell') && threshold>0 && x.unitPrice<=threshold;
        const previous=seen[x.id];
        const changed=previous && previous.price!==x.unitPrice;
        let shouldAlert=qualifies&&(previous?.lastAlertPrice==null || previous.qualified===false || (changed&&x.unitPrice<previous.price));
        // 판매글은 원래 글별 알림이었지만 확인된 동일 거래자의 동가격 재등록만 묶는다.
        // 계정을 확인할 수 없는 글은 종전대로 개별 처리한다.
        const traderDedup=settings.groupSameTrader && x.sellerKey
          ? x.key+'|'+Math.round(x.unitPrice)+'|'+x.sellerKey : null;
        if(shouldAlert && traderDedup && sellerSeen[traderDedup]) shouldAlert=false;
        if(shouldAlert){
          if(traderDedup) sellerSeen[traderDedup]=now;
          appendEvidence({type:'sell_alert',server:x.server,level:x.key,price:x.unitPrice,threshold,
            registrationNumber:x.registrationNumber||'',quantity:x.alertQty,quantityKind:x.alertQtyKind,
            parseSource:x.source,title:x.title,verified:x.verified===true});
          alertItem(side,x,threshold);alerts++;
        }
        seen[x.id]={price:x.unitPrice,time:now,qualified:qualifies,lastAlertPrice:shouldAlert?x.unitPrice:(previous?.lastAlertPrice??null)};
      }
      const trimmed=Object.entries(seen).sort((a,b)=>(b[1]?.time||0)-(a[1]?.time||0)).slice(0,2000);
      put(key,Object.fromEntries(trimmed));
      // 거래자별 가격 알림 이력은 최근 30일 / 최대 2천건 보존.
      const cutoff=now-30*86400000;
      put(sellerKey,Object.fromEntries(Object.entries(sellerSeen).filter(([,t])=>t>=cutoff).sort((a,b)=>b[1]-a[1]).slice(0,2000)));
    }
    const clock=new Date().toLocaleTimeString('ko-KR',{hour12:false});
    runtime[side]=clock+(side==='buy'?' · '+coverage.pages+'페이지 '+(coverage.deep?'넓은 재확인':'최근 1시간')+(!coverage.complete?' (부분)':''):'')+' · 후보 '+(parsed.candidates||0)+'건 → 인식 '+parsed.items.length+'건 · 조건충족 '+runtime.matches[side]+'건'+(parsed.skipped.length?' · 제외 '+parsed.skipped.length+'건':'')+' · 거래자별 '+runtime.groupStats[side].groups+'그룹'+(ownExcluded?' · 내 글 '+ownExcluded+'건 제외':'')+(side==='buy'&&runtime.oldPriceGuardMuted?' · 인하 전 가격 재알림 차단 '+runtime.oldPriceGuardMuted+'건':'')+(alerts?' · 알림 '+alerts+'건':'');
    return true;
  }
  // 같은 스크립트의 www/비www 탭도 공유 GM 저장소에서 구매 스캔 점유권을 확인.
  // Web Locks는 같은 출처 안에서, 이 리스는 다른 출처 간 중복 조회를 줄이는 보조장치다.
  const SCAN_OBSERVED_KEY='actual_list_read_v2878_';
  const BASIS_WARNING_KEY='stale_own_basis_warning_v2878';
  function lastObservedScan(side){
    const x=get(SCAN_OBSERVED_KEY+side,null);
    return x && Number.isFinite(Number(x.at)) && Number(x.at)>0 ? x:null;
  }
  function recordObservedScan(side,parsed,coverage){
    // An incomplete but valid scan is data-read success, not exhaustive coverage.
    if(!parsed?.items?.length || coverage?.failure)return false;
    const at=Date.now(),old=lastObservedScan(side);
    if(old&&Number(old.at)>at)return false;
    put(SCAN_OBSERVED_KEY+side,{at,complete:!!coverage.complete,pages:coverage.pages||1,
      rows:parsed.items.length,reason:String(coverage.reason||'').slice(0,120)});
    runtime.lastPollAt=at;
    return true;
  }
  function scanReadLabel(side){
    const r=lastObservedScan(side);
    if(!r)return '아직 유효 매물 검사 기록 없음';
    const seconds=Math.max(0,Math.floor((Date.now()-Number(r.at))/1000));
    return '최근 실제 매물 판독 '+seconds+'초 전 · '+r.rows+'건'+
      (r.complete?' · 전체 범위 확인':' · 부분 범위 (조회한 글만 검증)')+
      (seconds>180?' · ⚠️ 갱신 지연':'');
  }
  function staleOwnReferenceFor(server,level,maxAge=24*60*60*1000){
    const p=readOwnGroupSnapshots()[serverKey(server)+'|'+String(level)];
    const age=Date.now()-Number(p?.scannedAt||0);
    if(!p || !Number.isFinite(Number(p.price)) || Number(p.price)<=0 ||
       age<=OWN_REFERENCE_TTL || age>maxAge || age<0)return null;
    return {price:Math.round(Number(p.price)),age,seenAt:Number(p.scannedAt),server:canonicalServer(server),level:String(level)};
  }
  function maybeWarnAutoBasisStale(){
    if(!settings.buyEnabled||!settings.autoBuyPriceByServer)return;
    const values=Object.values(readOwnGroupSnapshots());
    if(!values.length)return;
    const now=Date.now(),valid=values.filter(p=>Number(p?.price)>0 &&
      now-Number(p.scannedAt)<OWN_REFERENCE_TTL && now>=Number(p.scannedAt));
    if(valid.length){if(get(BASIS_WARNING_KEY,null)?.active)put(BASIS_WARNING_KEY,{active:false,at:now});return;}
    const last=get(BASIS_WARNING_KEY,null)||{};
    runtime.health.buy='⚠️ 내 자동 기준가 전체 15분 초과 · 신규 글은 확정 비교 보류'+
      (settings.staleOwnPriceHeadsUp?' / 신규 글 잠정 주의 알림 ON':'');
    if(last?.active)return;
    put(BASIS_WARNING_KEY,{active:true,at:now});
    journalAlert('서버별 내 가격 모두 만료','all-own-basis-stale',
      {reason:'내 매입가 15분 내 재관측 실패 · 최신 가격으로 단정 불가'});
    // 자동 기준가가 만료됐다는 이유만으로 PC를 다시 켤 때마다 텔레그램을 울리지 않는다.
    // UI 및 진단 로그에는 계속 표시하되, 실제로 검증한 신규 가격 글만 전송 대상으로 둔다.
  }
  const BUY_LAST_SUCCESS_KEY='buy_last_verified_scan_v2877';
  const BUY_SCAN_WARNING_KEY='buy_scan_stall_warning_v2877';
  // 다른 탭이 점유 중이라는 표시만으로 실제 성공 검사라고 착각하지 않도록
  // 전 탭이 공유하는 마지막 실제 완료 시각과 장시간 정체 진단을 따로 관리.
  function skippedBuyScanStatus(){
    const last=Number(lastObservedScan('buy')?.at)||0,now=Date.now();
    const gap=last?Math.floor((now-last)/1000):null;
    const status='다른 아이템매니아 탭에서 검사 중 · 중복 조회 생략'+
      (gap==null?' · 유효 매물 판독 이력 미확인':' · 실제 매물 판독 '+gap+'초 전');
    if(gap!=null&&gap>180){
      const key='buy:scan-stalled',prior=Number(get(BUY_SCAN_WARNING_KEY,0))||0;
      runtime.health.buy='⚠️ 실제 구매 검사 '+gap+'초간 정상 완료 없음 · 다른 탭/로그인 확인';
      if(now-prior>60*60000){
        put(BUY_SCAN_WARNING_KEY,now);
        journalAlert('구매 스캔 장시간 미완료',key,{reason:'실제 정상 검사 '+gap+'초 전 / 다른 탭 점유 또는 로그인 확인'});
        if(settings.telegramEnabled&&settings.telegramToken&&settings.telegramChatId)
          queueUrgentNotification('⚠️ 로아 구매 매물 감시 지연\n실제 정상 검사 '+gap+'초 경과\n로그인·다른 아이템매니아 탭·검사 상태를 확인하세요.',key+':'+Math.floor(now/3600000)).catch(()=>{});
      }
    }
    return status;
  }
  const BUY_SCAN_INSTANCE='gemscan-'+Math.random().toString(36).slice(2)+'-'+Date.now();
  async function withSharedBuyScanLease(url,action){
    const id='buy_scan_owner_v287_'+hash(new URL(url).pathname+new URL(url).search);
    const prior=get(id,null),now=Date.now();
    if(prior?.owner && prior.owner!==BUY_SCAN_INSTANCE && now-(Number(prior.at)||0)<120000)return false;
    put(id,{owner:BUY_SCAN_INSTANCE,at:now});
    await requestGap(300); // 동시 개시한 다른 탭의 선점을 다시 확인
    if(get(id,null)?.owner!==BUY_SCAN_INSTANCE)return false;
    const heartbeat=setInterval(()=>{const row=get(id,null);if(row?.owner===BUY_SCAN_INSTANCE)put(id,{owner:BUY_SCAN_INSTANCE,at:Date.now()});},5000);
    try{await action();return true;}
    finally{clearInterval(heartbeat);if(get(id,null)?.owner===BUY_SCAN_INSTANCE)put(id,{owner:'',at:0});}
  }
  async function poll() {
    checkMonitorResume();
    if(runtime.busy) return;
    observeOwnPostsOnCurrentBuyPage();
    runtime.busy=true;updateUi();
    let hadRequestError=false,hadSuccessfulScan=false;
    try {
      for(const side of ['buy','sell']) {
        const enabled=settings[side+'Enabled'],url=settings[side+'Url'];
        if(!enabled){runtime[side]='감시 꺼짐';runtime.health[side]='설정에서 감시 꺼짐';continue;}
        if(!url){runtime[side]='감시 목록 URL 미등록';runtime.health[side]='목록 주소를 먼저 등록하세요';continue;}
        if(!isAllowedUrl(url)){runtime[side]='아이템매니아 주소가 아닙니다';healthRecord(side,'error','등록 주소 오류');continue;}
        const scan=async()=>{
          const startedAt=Date.now();
          try {
            let parsed,coverage={complete:true,pages:1,reason:''};
            if(side==='buy') {
              // 경쟁 목록에서 내 등록번호가 밀리면 이전 20페이지 상한만으로는 15분 내 가격 확인이 실패했다.
              // 초기 실행/오래된 그룹 존재 시 페이지네이션을 실제로 따라가며 더 넓게 재확인한다.
              const now=Date.now();
              const lastDeep=Number(get(LAST_DEEP_KEY,0))||0;
              const hasStale=Object.values(readOwnGroupSnapshots()).some(v=>
                Number(v?.price)>0 && now-Number(v.scannedAt||0)>OWN_REFERENCE_TTL);
              const ownRescueAt=Number(get('own_deep_rescue_at_v2879',0))||0;
              const rescue=settings.autoBuyPriceByServer && hasStale && now-ownRescueAt>=7*60000;
              const firstRun=settings.autoBuyPriceByServer && (get('monitor_resume_state_v2879',{})?.at||0)>lastDeep;
              const deep=now-lastDeep>=BUY_DEEP_RECHECK_MS || rescue || (firstRun && now-ownRescueAt>3*60000);
              if(deep && (rescue || firstRun))put('own_deep_rescue_at_v2879',now);
              // 별도의 내 구매 검색 목록을 설정한 경우 그 목록은 5분 간격으로 독립 확인.
              await refreshOwnBuyFromSeparateList();
              coverage=await fetchBuyPagesTimed(url,{deep});
              parsed=coverage.parsed;
              if(deep && !coverage.failure)put(LAST_DEEP_KEY,Date.now());
              runtime.pageScan.buy=(deep?'넓은 재확인':'최근 1시간 탐색')+' · '+coverage.pages+'페이지'+
                (coverage.complete?' 검사 완료':' 부분 검사 · '+coverage.reason)+
                (coverage.exhaustive?' · 전체 검색 결과 끝까지 확인':' · 범위 밖 글은 미확인으로 유지')+
                ' · 저장한 추적 글 '+Object.keys(readTrackedBuy(url).posts||{}).length+'건';
            }else{
              const doc=await fetchList(url);
              parsed=parseListings(doc,url);
              if(sameListContext(url,location.href)){
                const live=parseListings(document,url);
                if(live.items.length || live.candidates>parsed.candidates)parsed=live;
              }
            }
            const processed=await processItems(side,url,parsed,coverage);
            if(side==='buy'&&parsed)recordPostAudits(parsed.items,parsed.auditSkipped||[],coverage,parsed.uncertain||[]);
            if(recordObservedScan(side,parsed,coverage)){hadSuccessfulScan=true;
              if(side==='buy')markRestartInitialScanComplete();
            }
            recordScanDiagnostic(side,parsed,coverage,Date.now()-startedAt,coverage.failure||'');
            updateDiagnosticUi();
            if(processed){
              if(coverage.complete){if(side==='buy')put(BUY_LAST_SUCCESS_KEY,Date.now());healthRecord(side,'ok');}
              else if(coverage.failure){hadRequestError=true;healthRecord(side,'error',coverage.reason);}
              else if(parsed.items.length)healthRecord(side,'partial','정상 판독 '+parsed.items.length+'건, 일부 범위만 읽음 · '+coverage.reason);
              else healthRecord(side,'unverified',coverage.reason);
            }else{
              if(coverage.failure){hadRequestError=true;healthRecord(side,'error',coverage.reason);}
              else if((parsed.candidates||0)>=3 && (parsed.skipped||[]).some(v=>
                !/^(?:서버 제외|제외 문구)/.test(String(v))))healthRecord(side,'parse_suspect',
                '유효 글 0건 / 보석 후보 '+parsed.candidates+'건 / '+coverage.reason);
              else healthRecord(side,'unverified','인식 '+parsed.items.length+'건 / '+coverage.reason);
            }
          }catch(e){
            recordScanDiagnostic(side,null,{complete:false,pages:0,reason:e.message},Date.now()-startedAt,e.message);
            updateDiagnosticUi();
            hadRequestError=true;
            runtime[side]='요청 오류: '+e.message;
            healthRecord(side,'error',e.message);
            console.warn('[IM EASY] '+side,e);
          }
        };
        // 판매창·구매창을 함께 열었을 때 5페이지 구매 조회가 중복되지 않도록 한다.
        if(side==='buy' && navigator.locks?.request){
          try{
            const scanned=await navigator.locks.request('im_gem_buy_scan_v281_'+hash(urlKey(url)),
              {ifAvailable:true},async lock=>{if(!lock)return false;
                return withSharedBuyScanLease(url,scan);});
            if(!scanned){runtime.pageScan.buy=skippedBuyScanStatus();}
          }catch(e){
            console.warn('[IM EASY] 다중 탭 검사 잠금 사용 불가, 개별 검사 시도',e);
            if(!await withSharedBuyScanLease(url,scan))runtime.pageScan.buy=skippedBuyScanStatus();
          }
        }else if(side==='buy'){
          if(!await withSharedBuyScanLease(url,scan))runtime.pageScan.buy=skippedBuyScanStatus();
        }else await scan();
        updateUi();
      }
    }finally{
      runtime.scanErrors=hadRequestError?Math.min(6,(runtime.scanErrors||0)+1):0;
      runtime.busy=false;if(hadSuccessfulScan)runtime.lastPollAt=Number(lastObservedScan('buy')?.at)||Number(lastObservedScan('sell')?.at)||runtime.lastPollAt;updateUi();
    }
  }
  // 저장된 목록 2개는 30초 등 설정 주기로 백그라운드 재조회한다.
  // 사용자가 즉시 검사/설정을 여러 번 눌러도 예약 타이머는 하나만 유지한다.
  function cycle() {
    const generation=++cycleGeneration;
    if(timer) clearTimeout(timer);
    runtime.nextPollAt=0;
    updateUi();
    poll().finally(()=>{
      if(generation!==cycleGeneration) return;
      const configured=Math.max(15,Math.min(300,Number(settings.pollSec)||30))*1000;
      const cooldown=runtime.scanErrors?Math.min(300000,30000*(2**runtime.scanErrors)):0;
      const delay=Math.max(configured,cooldown);
      runtime.nextPollAt=Date.now()+delay;
      timer=setTimeout(cycle,delay);
      updateUi();
    });
  }

  // F5는 사용자가 등록한 목록 페이지에서만 수행. 글 작성, 검색 조건 편집,
  // 보석 감시 설정 중에는 절대로 현재 페이지를 강제로 다시 읽지 않는다.
  // 검색 결과의 sort/page/utm/cache 같은 파라미터가 바뀌어도 같은
  // 게임·상품 분류의 판매/구매 목록이면 새로고침을 허용한다.
  // 글 작성/상세 페이지는 경로가 다르므로 결코 강제 새로고침하지 않는다.
  // 목록은 판매/구매가 다른 경로이며, 검색 후 list_search.html 같은 목록형
  // 별도 URL로 전환되기도 한다. 상세/등록/수정 화면은 절대로 새로고침하지 않는다.
  function listPageSide(url) {
    try {
      if (!isAllowedUrl(url)) return null;
      const u=new URL(url);
      const path=u.pathname.toLowerCase().replace(/\/+$/, '');
      const match=path.match(/^\/(sell|buy)\/([^/]+)$/i);
      if (!match) return null;
      const file=match[2];
      // 검색, 결과, 목록 페이지에만 한정. view/detail/reg/write/edit 페이지는 불가.
      if (/^(?:list(?:[_-](?:search|result|item|goods|searchresult))?|search[_-](?:list|result)|goods[_-]list)\.(?:html?|asp|php)$/i.test(file)) return match[1].toLowerCase();
      return null;
    } catch {return null;}
  }
  // 목록의 분류/검색 필터가 다른 탭을 원래 검색 결과인 것처럼 병합하지 않는다.
  // 페이지 번호·정렬·캐시 키만 제외하고 매개변수를 중복값까지 비교한다.
  function sameListContext(savedUrl,currentUrl) {
    const side=listPageSide(savedUrl);
    if(!side || side!==listPageSide(currentUrl))return false;
    try {
      const a=new URL(savedUrl),b=new URL(currentUrl);
      const ignored=k=>/^(?:_im_gem_refresh|_?cache|_?ts|_?t|timestamp|rand|rnd|sort|order|orderby|direction|view|page|pageno|page_no|page_num|pagenum|nowpage|now_page|currentpage|current_page|pageindex|page_index|pg|utm_.+|ref)$/i.test(k);
      const filters=u=>[...u.searchParams].filter(([k])=>!ignored(k))
        .map(([k,v])=>k.toLowerCase()+'='+v.trim()).sort();
      const fa=filters(a),fb=filters(b);
      // 경로가 바뀌면서 URL 필터가 비어버린 경우 검색 조건을 입증할 수 없다.
      if(a.pathname!==b.pathname && (!fa.length || !fb.length))return false;
      return fa.length===fb.length && fa.every((v,i)=>v===fb[i]);
    } catch{return false;}
  }
  function currentWatchPage() {
    const side=listPageSide(location.href);
    return !!(side && settings[side+'Enabled'] && settings[side+'Url']
      && sameListContext(settings[side+'Url'],location.href));
  }
  function whyCannotReload() {
    if(!settings.autoReloadEnabled)return '사용 안 함';
    const side=listPageSide(location.href);
    if(!side)return '현재 페이지는 구매/판매 목록 주소가 아님 ('+location.pathname+')';
    if(!settings[side+'Enabled'])return (side==='buy'?'구매':'판매')+' 감시 꺼짐';
    if(!settings[side+'Url'])return (side==='buy'?'구매':'판매')+' 목록 주소 미등록 · 설정에서 현재 페이지 저장';
    if(!sameListContext(settings[side+'Url'],location.href))return '저장된 목록과 현재 주소 형식 불일치';
    return '';
  }
  // 다른 탭에서 저장된 구매/판매 URL 변경을 열린 감시 탭에도 자동 반영.
  // 설정창을 편집 중이면 입력값을 덮어쓰지 않는다.
  function syncSettingsFromOtherTabs() {
    if(windowBox && !windowBox.hidden)return;
    let incoming;
    try {incoming=get('settings',null);} catch {return;}
    if(!incoming || typeof incoming!=='object')return;
    // 이전 버전에서 일부 설정 키를 저장하지 않았어도 기본값으로 정규화해
    // 매 5초마다 변경된 것으로 오판하며 갱신 예약을 리셋하는 문제를 방지.
    const candidate=Object.assign({},INITIAL,incoming);
    candidate.sellMax=migratePrices(incoming.sellMax,INITIAL.sellMax,'sell');
    candidate.buyMin=migratePrices(incoming.buyMin,INITIAL.buyMin,'buy');
    if(Object.keys(INITIAL).every(key=>JSON.stringify(settings[key])===JSON.stringify(candidate[key])))return;
    const oldBuyUrl=settings.buyUrl,oldSellUrl=settings.sellUrl;
    for(const key of Object.keys(INITIAL))settings[key]=candidate[key];
    if(oldBuyUrl!==settings.buyUrl || oldSellUrl!==settings.sellUrl) {
      console.info('[IM EASY] 다른 탭에서 저장된 감시 URL 동기화', {
        sellRegistered:!!settings.sellUrl,buyRegistered:!!settings.buyUrl
      });
    }
    scheduleAutoReload();
    cycle();
  }
  // 입력창에 커서만 남은 경우는 영원히 갱신 중단되지 않게 한다.
  let lastTrustedInputAt=0;
  document.addEventListener('input',e=>{
    if(!e.isTrusted)return;
    const el=e.target;
    if(el?.matches?.('input,textarea,select,[contenteditable="true"]'))lastTrustedInputAt=Date.now();
  },true);
  function activeEditing() {
    const el=document.activeElement;
    if(!el || el===document.body || el===document.documentElement)return false;
    const input=el.isContentEditable || el.closest?.('[contenteditable="true"]') ||
      el.matches?.('input,textarea,select,[role="textbox"]');
    return !!input && Date.now()-lastTrustedInputAt<20000;
  }
  function getNavigationUrl() {
    const side=listPageSide(location.href);
    if(!side)return null;
    const saved=settings[side+'Url'];
    if(!saved || !sameListContext(saved,location.href))return null;
    // 현재 문서가 POST 응답일 수 있다. POST에 대한 F5(location.reload)는
    // '양식을 다시 제출' 확인창을 띄우므로 저장된 GET 검색 주소로 이동한다.
    // 등록한 검색 URL의 핵심 필터를 우선하며 정렬/페이지 이동은 보존하지 않는다.
    const target=new URL(saved);
    target.hash='';
    // 명확한 GET 탐색 + 캐시 우회: 쿼리 하나만 매번 갱신(누적되지 않음).
    target.searchParams.set('_im_gem_refresh',String(Date.now()));
    return target.href;
  }
  function scheduleAutoReload() {
    if(reloadTimer) clearTimeout(reloadTimer);
    runtime.nextReloadAt=0;
    if(!settings.autoReloadEnabled) runtime.reloadStatus='사용 안 함';
    else if(!currentWatchPage()) runtime.reloadStatus=whyCannotReload();
    else {
      // 30s polling + 30s navigation previously reloaded the page before a full scan could finish.
      // Keep the configured number unchanged, but enforce an effective 90s scan-safe minimum.
      const requested=Math.max(30,Math.min(600,Number(settings.reloadSec)||60));
      const secs=Math.max(requested,90,3*Math.max(15,Number(settings.pollSec)||30));
      runtime.nextReloadAt=Date.now()+secs*1000;
      runtime.reloadStatus=secs>requested?'검사 보호 · '+secs+'초마다 갱신':'예약됨';
      reloadTimer=setTimeout(tryAutoReload,secs*1000);
    }
    updateUi();
  }
  function tryAutoReload() {
    if(!settings.autoReloadEnabled || !currentWatchPage()) return scheduleAutoReload();
    // 목록 검사/텔레그램 전송을 중간에 잘라 버리지 않는다.
    if(runtime.busy || flushingDigest || ackPolling) {
      runtime.reloadStatus='검사·전송 중이라 5초 연기';
      runtime.nextReloadAt=Date.now()+5000;
      reloadTimer=setTimeout(tryAutoReload,5000);
      updateUi();return;
    }
    if(activeEditing() || (windowBox && !windowBox.hidden && Date.now()-(runtime.lastPanelEditAt||0)<20000)) {
      runtime.reloadStatus='최근 입력 중이라 잠시 연기';
      runtime.nextReloadAt=Date.now()+5000;
      reloadTimer=setTimeout(tryAutoReload,5000);
      updateUi();
      return;
    }
    // 설정창이 열려 있더라도 20초간 입력이 없으면 설정을 자동 저장한 뒤 갱신한다.
    // 따라서 사용자가 설정창을 계속 띄워둬도 화면 갱신이 영원히 중단되지 않는다.
    if(windowBox && !windowBox.hidden && typeof windowBox.beforeAutoRefresh==='function') {
      if(!windowBox.beforeAutoRefresh()) {
        runtime.reloadStatus='설정값 확인 필요 · GET 이동 보류';
        runtime.nextReloadAt=Date.now()+10000;
        reloadTimer=setTimeout(tryAutoReload,10000);
        updateUi();return;
      }
    }
    const target=getNavigationUrl();
    if(!target){runtime.reloadStatus='GET 이동 주소 확인 필요';scheduleAutoReload();return;}
    runtime.reloadStatus='GET 방식 화면 갱신 요청 중';
    runtime.nextReloadAt=0;
    updateUi();
    try {
      runtime.lastReloadAt=Date.now();
      runtime.lastReloadTarget=target;
      try {
        sessionStorage.setItem('im_gem_easy2_last_auto_get',String(runtime.lastReloadAt));
        sessionStorage.setItem('im_gem_easy2_last_get_url',target);
      }catch{}
      // location.reload()는 POST 폼 재제출 대화상자를 띄울 수 있으므로 금지.
      location.replace(target);
      // 브라우저가 이동을 무시한 경우 다음 갱신은 계속 시도 가능해야 함.
      reloadTimer=setTimeout(()=>{runtime.reloadStatus='GET 화면 이동 응답 확인 필요';scheduleAutoReload();},12000);
    }catch(e) {
      runtime.reloadStatus='GET 화면 갱신 실패: '+e.message;
      console.warn('[IM EASY] 페이지 GET 자동 갱신 실패',e);
      scheduleAutoReload();
    }
  }
  function showDiagnostic() {
    const result=['ItemMania Gem Tracker EASY v'+VERSION,'현재 주소: '+location.href,'현재 목록 판정: '+(listPageSide(location.href)||'목록 아님'),'판매 저장 URL: '+(settings.sellUrl||'미등록'),'구매 저장 URL: '+(settings.buyUrl||'미등록'),'새로고침 가능: '+(currentWatchPage()?'예':'아니요, '+whyCannotReload()),'마지막 GET 화면 이동 시각: '+(runtime.lastReloadAt?new Date(runtime.lastReloadAt).toLocaleTimeString('ko-KR'):'없음'),'마지막 GET 이동 URL: '+(runtime.lastReloadTarget||'없음'),'판매: '+runtime.sell,'구매: '+runtime.buy,'구매 페이지 검사: '+runtime.pageScan.buy,'실제 판독 기록: '+scanReadLabel('buy'),'내 가격 최신 여부: '+(Object.values(readOwnGroupSnapshots()).some(x=>Date.now()-Number(x?.scannedAt)<OWN_REFERENCE_TTL)?'일부 유효':'모두 지난 값 또는 없음'),'신규 탐색: 최종등록 최근 60분 / 30초 설정','기존 매물 재확인: 8분 주기 최대 36페이지 (범위 밖 매물 미확인)'];
    for(const side of ['sell','buy']) {
      const c=runtime.counts[side]||{};
      result.push('\n['+(side==='sell'?'판매':'구매')+'] 후보 '+(c.candidates??'?')+'건 / 성공 파싱 '+(c.parsed??'?')+'건 / 제외 '+(c.skipped??'?')+'건 / 조건충족 '+runtime.matches[side]+'건');
      result.push('감시 상태: '+runtime.health[side]);
      if(side==='buy') {
        result.push('현재 경쟁 분석: '+runtime.market.status);
        result.push('구매글 활성 가격그룹: '+JSON.stringify(runtime.liveBuy||{}));
        const evid=get(ALERT_EVIDENCE_KEY,[]);
        result.push('최근 알림 판정 기록:');
        for(const e of (Array.isArray(evid)?evid:[]).slice(-20))result.push(new Date(e.time).toLocaleTimeString('ko-KR')+' '+e.type+' '+e.server+' '+e.level+'렙 '+won(e.price)+' / 기준 '+won(e.threshold)+' / 수량 '+(e.quantity??'?')+' / 등록번호 '+(e.registrationNumber||'인식 안 됨')+' / '+(e.parseSource||''));
        result.push('서버별 자동 기준(최신 실제 검사 그룹, 과거 미관측 높은 가격 제외): '+(settings.autoBuyPriceByServer?'켜짐':'꺼짐')+' / 서버 가격 미관측 시 '+(settings.autoFallbackWhenMissingOwnPrice?'사용자가 선택한 수동 대체':'신규 구매 알림 보류'));result.push('이번 검사 8레벨 원본 번호 진단: '+JSON.stringify(runtime.own8Audit||{}));result.push('이번 검사 내 등록번호 관측 근거: '+JSON.stringify(runtime.ownProbes||[]));result.push('회원마크 아래 경쟁 배지 감시: '+(settings.watchedBuyerBadges||[]).join(', ')+' / '+runtime.watchedTitlesStatus);result.push('내 구매글 자동 제외: '+(settings.excludeOwnBuys?'사용':'끔')+' / 등록번호 '+settings.myBuyIds.length+'개 / 인식된 내 글 '+(c.ownExcluded||0)+'개');}
      const group=runtime.groupStats[side]||{};
      result.push('거래자 묶음: '+(group.posts??0)+'개 글 → '+(group.groups??0)+'그룹 (식별 '+(group.verified??0)+' · 거래자 미확인 '+(group.unknown??0)+')');
      for(const x of runtime.lastItems[side]) {
        const info=side==='buy'?buyThresholdFor(x):null;
        const t=side==='buy'?info.value:(Number(settings.sellMax[x.key])||0);
        const qualifies=!(side==='buy'&&x.isOwnPost)&&eligibleQty(x,side)&&t>0&&(side==='buy'?x.unitPrice>t:x.unitPrice<=t);
        result.push((x.isOwnPost?'🚫 내 구매글(알림 제외)':qualifies?'✅ 조건충족':'- 조건미달')+' | '+x.key+'레벨 | '+won(x.unitPrice)+' / '+showQty(x)+' | 기준 '+won(t)+(info?' ('+info.source+')':'')+' | 등록번호 '+(x.registrationNumber||'인식 안 됨')+' | '+x.title+' | 배지 '+(x.badge||'인식 안 됨')+' | '+x.source+' | '+(x.verified?'가격 근거 확인':'검증 보류')+' | 서버 '+(x.server||'미확인')+' | 거래자 '+(x.sellerName||'미확인')+' | '+x.url);
      }
      result.push('제외: '+runtime.diagnostics[side].join(' ; '));
    }
    const area=overlay.getElementById('im-easy-diag');
    area.hidden=false;area.value=result.join('\n');area.focus();area.select();
  }
  function createUI() {
    overlay=document.createElement('div');overlay.id='im-gem-easy-root';
    Object.assign(overlay.style,{position:'fixed',bottom:'16px',right:'16px',zIndex:'2147483647',fontFamily:'Arial,Malgun Gothic,sans-serif',fontSize:'13px',lineHeight:'1.5',color:'#1f2937'});
    overlay.attachShadow({mode:'open'});
    const root=overlay.shadowRoot;
    root.innerHTML=`<style>
      :host{all:initial; font-family:'Malgun Gothic', 'Apple SD Gothic Neo',system-ui,sans-serif}
      *, *::before, *::after{box-sizing:border-box}
      button,input,textarea,select{font:inherit}
      button{cursor:pointer;border:1px solid #cbd5e1;background:#fff;padding:8px 11px;border-radius:8px;color:#334155;font-weight:600;transition:background .1s}
      button:hover{background:#eff4fa}button:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible,summary:focus-visible{outline:2px solid #2563eb;outline-offset:2px}
      button.primary{background:#2563eb;border-color:#2563eb;color:white}button.primary:hover{background:#1d4ed8}
      .pill{border:0;background:#111827;color:white;padding:11px 15px;border-radius:28px;box-shadow:0 4px 16px #0004;font-weight:700}
      .panel{width:min(800px,calc(100vw - 24px));max-height:88vh;overflow:auto;background:#f8fafc;border:1px solid #dbe3ed;box-shadow:0 16px 46px #0004;border-radius:16px;margin-bottom:10px;color:#182339;font-size:13px;line-height:1.5}
      .panel[hidden]{display:none!important}
      .panel-head{position:sticky;top:0;z-index:6;background:#fff;border-bottom:1px solid #e2e8f0;padding:14px 18px;display:flex;align-items:center;justify-content:space-between;gap:12px}
      .panel-title{margin:0;font-size:17px;font-weight:800;line-height:1.4;color:#0f172a}
      .panel-subtitle{font-size:11px;color:#64748b;margin-top:2px}
      .panel-content{padding:14px 16px 8px}
      .dashboard{border:1px solid #dbe3ed;background:white;border-radius:12px;padding:12px;margin-bottom:12px}
      .dashboard-heading{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;font-weight:700}
      .dot{display:inline-block;width:8px;height:8px;margin-right:6px;border-radius:50%;background:#16a34a}
      #ui-watch-state[data-state='off'] .dot{background:#94a3b8}
      .metric-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px}
      .metric{border:1px solid #e2e8f0;background:#f8fafc;border-radius:9px;padding:9px 10px;min-width:0}
      .metric-label{color:#64748b;font-size:11px;display:block;margin-bottom:3px}
      .metric-value{font-size:14px;font-weight:800;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .section{background:#fff;border:1px solid #dbe3ed;border-radius:12px;margin-bottom:11px;overflow:hidden}
      .section>summary{cursor:pointer;padding:13px 15px;display:flex;justify-content:space-between;align-items:center;gap:10px;list-style:none;font-size:14px;font-weight:800;color:#0f172a}
      .section>summary::-webkit-details-marker{display:none}
      .section>summary:after{content:'⌄';font-size:17px;font-weight:500;color:#64748b}
      .section[open]>summary{border-bottom:1px solid #e2e8f0}
      .section[open]>summary:after{transform:rotate(180deg)}
      .summary-note{color:#64748b;font-size:11px;font-weight:500;margin-left:auto;margin-right:6px}
      .section-body{padding:14px 15px}
      .row{display:flex;gap:9px;align-items:center;flex-wrap:wrap;margin:8px 0}
      .field-label{font-size:12px;color:#475569;font-weight:700}
      .row input[type='checkbox']{accent-color:#2563eb;width:15px;height:15px;vertical-align:-2px}
      label{cursor:pointer}
      .muted{font-size:11px;color:#64748b;line-height:1.65}
      .hint{color:#64748b;font-size:11px;margin:6px 0 10px;line-height:1.6}
      .status{border-radius:9px;padding:9px 11px;background:#f1f5f9;margin:7px 0;font-size:12px;word-break:break-word;color:#334155}
      .url{width:100%;padding:9px 10px;border:1px solid #cbd5e1;border-radius:8px;font-size:12px;color:#0f172a;background:white}
      .number-input{width:78px;padding:7px;border:1px solid #cbd5e1;border-radius:8px;text-align:right}
      .grid-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
      .url-card{padding:10px;border:1px solid #e2e8f0;background:#fafcff;border-radius:9px;min-width:0}
      .url-card .url{margin-top:8px}
      .table-scroll{overflow:auto;width:100%;border:1px solid #e2e8f0;border-radius:9px}
      table{width:100%;border-collapse:collapse;white-space:nowrap}
      th,td{padding:9px 10px;border-bottom:1px solid #e2e8f0;text-align:right;font-size:12px}
      th{background:#f1f5f9;font-weight:750;color:#475569}
      td:first-child,th:first-child{text-align:left;font-weight:650}
      tr:last-child td{border-bottom:0}
      #thresholds input{width:100%;min-width:115px;border:1px solid #cbd5e1;border-radius:8px;padding:8px;text-align:right;background:white}
      .observed-price{color:#0f766e;font-weight:800;font-variant-numeric:tabular-nums}
      .empty-price{color:#94a3b8}
      .market-high{color:#a16207;font-weight:750;font-variant-numeric:tabular-nums}
      .inline-facts{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}
      .fact{background:#f1f5f9;padding:6px 9px;border-radius:7px;color:#475569;font-size:11px}
      .subpanel{margin:14px 0 0;padding:12px;border:1px solid #dbe3ed;border-radius:10px;background:#fbfdff}
      .subpanel-title{font-size:13px;font-weight:750;color:#0f172a;margin-bottom:9px}
      textarea{width:100%;min-height:115px;border:1px solid #cbd5e1;border-radius:8px;margin-top:8px;padding:9px 10px;font-size:12px;resize:vertical;background:white}
      select{border:1px solid #cbd5e1;border-radius:8px;padding:7px 8px;background:white;max-width:100%}
      .status-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
      .action-bar{position:sticky;bottom:0;z-index:6;display:flex;flex-wrap:wrap;gap:7px;padding:12px 16px;background:white;border-top:1px solid #dbe3ed}
      .action-bar .primary{margin-right:6px}
      #im-easy-diag{min-height:200px}
      .alert-note{font-size:11px;color:#64748b;line-height:1.6}
      @media(max-width:630px){.metric-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.grid-two,.status-grid{grid-template-columns:1fr}.panel-head{padding:12px}.panel-content{padding:10px}.section-body{padding:12px}.summary-note{display:none}.action-bar{padding:9px}.action-bar button{flex:1 1 45%}}
    </style>
    <div class="panel" id="panel" hidden>
      <header class="panel-head">
        <div><h3 class="panel-title">💎 보석 감시 패널</h3><div class="panel-subtitle">EASY v${VERSION} · 8 / 9 / 10레벨 겁화·작열</div></div>
        <button id="close" aria-label="감시 패널 닫기">닫기 ×</button>
      </header>
      <div class="panel-content">
        <div class="dashboard" aria-label="감시 요약">
          <div class="dashboard-heading"><span id="ui-watch-state" data-state="enabled"><span class="dot"></span><span id="ui-watch-label">감시 대기</span></span><span class="muted">0건 매물은 정상 · 윈도우 팝업 없음</span></div>
          <div class="metric-grid">
            <div class="metric"><span class="metric-label">최근 검사</span><div class="metric-value" id="ui-last-poll">—</div></div>
            <div class="metric"><span class="metric-label">다음 검사</span><div class="metric-value" id="ui-next-poll">—</div></div>
            <div class="metric"><span class="metric-label">페이지 갱신</span><div class="metric-value" id="ui-next-reload">—</div></div>
            <div class="metric"><span class="metric-label">텔레그램</span><div class="metric-value" id="ui-tg-state">확인 중</div></div>
          </div>
          <div class="status-grid" style="margin-top:10px">
            <div class="status" style="margin:0"><b>판매</b> <span id="im-easy-status-sell">검사 대기</span><div class="muted" id="im-easy-health-sell"></div></div>
            <div class="status" style="margin:0"><b>구매</b> <span id="im-easy-status-buy">검사 대기</span><div class="muted" id="im-easy-health-buy"></div></div>
          </div>
        </div>
        <details class="section" open>
          <summary>1. 감시 설정 <span class="summary-note">ON/OFF · 검사 간격 · 목록 주소</span></summary>
          <div class="section-body">
            <div class="grid-two">
              <label class="url-card"><input id="sell-enabled" type="checkbox"> <b>판매 급매 감시</b></label>
              <label class="url-card"><input id="buy-enabled" type="checkbox"> <b>경쟁 구매글 감시</b></label>
            </div>
            <div class="row">
              <label class="field-label">자동 검사 주기 <input class="number-input" id="poll" type="number" min="15" max="300" step="5"> 초</label>
              <label><input id="auto-reload" type="checkbox"> 목록 화면 자동 갱신</label>
              <label class="field-label">갱신 간격 <input class="number-input" id="reload-sec" type="number" min="30" max="600" step="10"> 초</label>
            </div>
            <p class="hint">구매 신규글은 30초마다 최근 1시간을 탐색하고, 오래된 내 매입글은 8분 간격으로 최대 36페이지에서 재확인합니다. 조회 범위 밖 글은 삭제가 아닌 미확인 처리합니다. 목록 화면 갱신은 저장된 URL로 GET 이동하며 검사 충돌 방지를 위해 실제 갱신 간격은 최소 90초(검사 주기의 3배 이상)로 조정됩니다.</p>
            <div class="grid-two">
              <div class="url-card"><div class="row" style="justify-content:space-between"><b>판매 목록</b><button id="capture-sell">현재 화면 저장</button></div><input class="url" id="sell-url" placeholder="판매 목록 주소"></div>
              <div class="url-card"><div class="row" style="justify-content:space-between"><b>구매 목록</b><button id="capture-buy">현재 화면 저장</button></div><input class="url" id="buy-url" placeholder="구매 목록 주소"></div>
            </div>
            <label style="display:block;margin-top:8px"><input type="checkbox" id="quiet-restart-alerts"> 컴퓨터를 다시 켤 때 전날 알림을 재발송하지 않음 (기본 ON)</label>
            <div class="muted" id="save-state" role="status" aria-live="polite">저장 상태 확인 중</div>
            <details style="margin-top:6px"><summary class="muted" style="cursor:pointer">검사·갱신 상세 상태</summary><div class="status" id="im-easy-auto-status" aria-live="off">자동 검사 준비 중</div></details>
          </div>
        </details>
        <details class="section" open>
          <summary>2. 가격 기준 <span class="summary-note">수동 기준 · 서버별 내 매입가</span></summary>
          <div class="section-body">
            <div class="hint">개당 가격 기준 · 0원은 해당 알림 해제 · 겁화와 작열은 같은 레벨로 합산</div>
            <div class="table-scroll"><table><thead><tr><th>보석</th><th>판매: 이하</th><th>구매: 초과</th></tr></thead><tbody id="thresholds"></tbody></table></div>
            <div class="subpanel">
              <div class="subpanel-title">서버별 내 매입가 자동 기준</div>
              <label><input type="checkbox" id="auto-buy-baseline"> 내 등록번호 가격으로 자동 비교</label>
              <label style="display:block;margin-top:8px"><input type="checkbox" id="auto-fallback-missing"> 내 가격 미확인 시에도 수동 기준으로 알림 (권장하지 않음)</label>
              <label style="display:block;margin-top:8px"><input type="checkbox" id="stale-basis-heads-up"> 내 가격 15분 초과 미확인 시 신규 경쟁글 잠정 알림(24시간 이내 마지막 가격 참고)</label>
              <div class="inline-facts"><span class="fact">기준: 내 등록번호</span><span class="fact">범위: 서버 × 레벨</span><span class="fact">유효: 15분</span><span class="fact">미관측: 신규 구매 알림 보류</span></div>
              <div class="url-card" style="margin:9px 0"><div class="row" style="justify-content:space-between"><b>선택: 내 구매글이 잘 보이는 별도 검색 목록</b><button id="capture-own-buy">현재 구매 화면 저장</button></div><input class="url" id="own-buy-url" placeholder="내 등록글이 포함된 구매 검색 목록 URL (없어도 동작)"><div class="hint">구매 목록에서 내 글이 밀려 기준이 만료될 때 사용. 이 URL을 5분마다 별도로 조회하며 실제 등록번호가 보인 가격만 갱신합니다. 마이룸 URL은 지원하지 않습니다.</div></div>
              <div class="status" id="own-buy-reference-status">내 구매가 자동 기준: 사용 안 함</div>
              <div class="hint" id="own-price-meta"></div>
              <div class="hint" id="own-price-scan-proof"></div>
              <div id="own-price-table-wrap" class="table-scroll" hidden>
                <table aria-label="서버별 내 매입가"><thead><tr><th>서버</th><th>8레벨</th><th>9레벨</th><th>10레벨</th></tr></thead><tbody id="own-price-table-body"></tbody></table>
              </div>
              <details style="margin-top:10px"><summary class="muted" style="cursor:pointer">자동 기준 작동 방식 보기</summary><p class="hint">감시 목록에서 등록번호(data-tid)가 내 글과 일치한 경우에만 단가를 관측합니다. 같은 서버·레벨에 내 글이 여러 개면 가장 높은 가격을 적용합니다. 최근 15분 내 관측되지 않은 서버·레벨은 신규 구매가 알림을 보류합니다(수동 대체를 직접 켠 경우만 예외). 미관측은 매물 삭제를 의미하지 않습니다.</p></details>
            </div>
          </div>
        </details>
        <details class="section" open>
          <summary>3. 현재 경쟁 매입가 <span class="summary-note">서버별 · 살아 있는 구매글 · 고가 분리</span></summary>
          <div class="section-body">
            <div class="status" id="market-current-status">경쟁 구매글 검사 대기</div>
            <div class="hint">현재 저장된 구매 검색 목록에서 관측한 구매글 기준입니다. 과거에 사라진 글은 현재 최고가에서 제외합니다. 거래 완료·삭제 여부는 판정하지 않습니다.</div>
            <div class="table-scroll"><table aria-label="서버별 현재 경쟁 구매가"><thead><tr><th>서버</th><th>보석</th><th>내 기준</th><th>현재 최고</th><th>일반 가격대 상단</th><th>고가 이상치</th><th>중복완화 표본 / 글</th></tr></thead><tbody id="market-current-body"></tbody></table></div>
            <div class="inline-facts"><span class="fact">이상치 기준: 중앙값 +<b id="ui-outlier-pct">20</b>%</span><span class="fact">최소 <b id="ui-outlier-min">5</b>그룹</span><span class="fact">고가 글도 알림 대상</span></div>
            <div class="row">
              <label class="field-label">고가 구분 기준 <input class="number-input" id="outlier-pct" type="number" min="5" max="100" step="5"> %</label>
              <label class="field-label">최소 표본 그룹 <input class="number-input" id="outlier-min" type="number" min="3" max="30" step="1"> 그룹</label>
            </div>
            <div class="hint" id="my-post-current-status">내 구매글 관측 대기</div>
            <details><summary class="muted" style="cursor:pointer">내 등록번호별 최근 관측 보기</summary><div class="table-scroll" style="margin-top:10px"><table aria-label="내 등록번호 관측 기록"><thead><tr><th>등록번호</th><th>서버</th><th>레벨</th><th>개당가</th><th>마지막 관측</th></tr></thead><tbody id="my-observed-body"></tbody></table></div></details>
            <details><summary class="muted" style="cursor:pointer">이상치/재알림 판정 원칙</summary><p class="hint">서버·레벨별로 내 글과 구매 가능 수량 8개 미만 글, 제외 서버 글을 빼고 관측 가격의 중앙값을 계산합니다. 한 거래자의 중복글은 계정 정보가 있으면 묶고, 없으면 제목·가격·배지 조합을 표본 하나로 취급합니다(동일인 확정은 아님). 표본이 부족하면 '표본 부족'으로 표시합니다. 전체 감시 범위가 아닌 검색된 목록에 보이는 매물만 분석합니다. 신규 구매가 알림은 서버·레벨·개당 가격별로 한 번만 전송합니다. 제목·거래자·등록번호가 달라져도 같은 서버/가격이면 재전송하지 않으며, 다른 서버와 실제 변경된 가격은 각각 새로운 조건으로 판단합니다. 기존 글의 실제 가격 하락은 별도로 감시합니다. 인식 0건/요청 오류 검사에서는 사라짐을 확정하지 않습니다.</p></details>
          </div>
        </details>
        <details class="section">
          <summary>4. 알림 필터 <span class="summary-note">수량 제한 · 서버 제외 · 제목 필터</span></summary>
          <div class="section-body">
            <div class="row"><label>구매글 최소 거래 가능 수량 <input class="number-input" id="min-qty" type="number" min="1" max="999999" step="1"> 개</label></div>
            <div class="hint">구매글에만 적용 · 판매글은 수량 제한 없음 · 1~100개라면 최대 100개 기준</div>
            <div class="row"><label style="flex:1;min-width:230px" class="field-label">제외 서버<input class="url" id="exclude-servers" placeholder="니나브 (쉼표로 구분)"></label></div>
            <div class="row"><label style="flex:1;min-width:230px" class="field-label">제외할 제목 문구<input class="url" id="exclude-title" placeholder="예약중, 테스트 등 (쉼표로 구분)"></label></div>
            <div class="row"><label><input id="group-seller" type="checkbox"> 확인된 동일 거래자의 같은 레벨·가격 판매글 묶기</label></div>
            <div class="row"><label><input id="price-drop-enabled" type="checkbox"> 일반 경쟁 구매글 가격 하락 알림 (등록번호별)</label></div>
            <div class="row"><label><input id="unknown-level-enabled" type="checkbox"> 레벨 비정상 제목 구매글 별도 1회 알림</label></div>
            <div class="hint">예: '1~50 레벨 겁작' + 거래수량 1~50개 일치. 개당 가격·거래수량을 검증한 뒤 레벨 확정이 안 되면 별도 안내하며 시세 통계에서 제외합니다.</div>
            <div class="hint">구매글은 레벨·가격별 1회 알림(서버별 자동 기준 사용 시 서버·레벨·가격별). 니나브 등 제외 서버는 판매·구매 모두 적용됩니다.</div>
          </div>
        </details>
        <details class="section">
          <summary>5. 경쟁 배지 감시 <span class="summary-note">1분대기중 · 신속 · 즉시거래</span></summary>
          <div class="section-body">
            <div class="hint">매물 제목이 아닌 회원 마크 아래 배지를 추적합니다. 기존 등록번호의 가격 변동은 상승·하락 모두 알리고, 지정 배지의 새 구매글이 내 매입가와 정확히 같으면 1회 알립니다(등록시간 확인 필요).</div>
            <textarea id="watch-badges" style="min-height:85px" placeholder="1분대기중&#10;신속&#10;즉시거래"></textarea>
            <div class="row"><select id="watched-badge-candidates"><option value="">최근 인식된 배지 선택</option></select><button id="watch-add">배지 추가</button><button id="watch-refresh">목록 불러오기</button></div>
            <div class="muted" id="im-easy-watched-status">배지 추적: 최초 관측 대기</div>
            <p class="hint">배지는 계정 ID가 아니므로 동일 배지를 사용하는 사람이 여럿일 수 있습니다. 구매글 최소 8개(설정값)·제외 서버 조건도 적용됩니다.</p>
          </div>
        </details>
        <details class="section">
          <summary>6. 내 구매글 제외 <span class="summary-note">등록번호 기반 · 최신 224개 기본값</span></summary>
          <div class="section-body">
            <label><input id="exclude-own" type="checkbox"> 등록번호(data-tid) 일치하는 내 구매글만 제외</label>
            <div class="hint">제목이 같아도 등록번호가 다르면 경쟁글로 감시합니다. 등록번호를 읽지 못하는 매물은 임의로 내 글로 판단하지 않습니다.</div>
            <div class="muted" id="my-id-status">내 등록번호 확인 중</div>
            <textarea id="my-buy-ids" style="min-height:110px" placeholder="16자리 등록번호를 한 줄에 하나씩 붙여넣기"></textarea>
            <div class="row"><button id="my-id-import">번호 저장</button><button id="my-id-reset">최신 224개 복원</button></div>
          </div>
        </details>
        <details class="section">
          <summary>7. 텔레그램 <span class="summary-note">알림 전송 · 테스트</span></summary>
          <div class="section-body">
            <label><input id="tg-enabled" type="checkbox"> 텔레그램 알림 전송</label>
            <div class="row"><label><input id="tg-digest" type="checkbox"> 일반 가격 알림 1분 통합 (권장)</label><span class="muted" id="tg-digest-state">일반 대기 0건 · 동일가 하락 1시간 대기 0건</span></div>
            <p class="hint">경쟁 구매가가 하락해 <b>내 매입가와 같아지면</b> 처음 감지한 시점부터 1시간 모아 1회 전송합니다. 하락 후에도 <b>내 가격보다 비싸면 즉시 전송</b>합니다. 이 규칙은 위의 1분 통합 설정과 별개로 작동합니다.</p>
            <div class="row"><label><input id="fast-buy-enabled" type="checkbox"> 중요 경쟁 구매글 빠른 전송</label><label class="field-label">내 기준보다 <input id="fast-buy-delta" class="number-input" type="number" min="1000" max="1000000" step="1000"> 원 이상</label></div>
            <p class="hint">기본은 기존과 동일하게 OFF. ON 시 중요 구매글만 60초 대기를 건너뛰며, 동일 서버·레벨·가격의 중복 차단은 유지합니다.</p>
            <div class="hint">봇 토큰과 채팅 ID는 브라우저 설정에 저장됩니다. 다른 사람에게 공유하지 마세요.</div>
            <div class="row"><label class="field-label" style="width:75px">봇 토큰</label><input class="url" style="flex:1;width:auto;min-width:180px" id="tg-token" type="password" autocomplete="off" placeholder="BotFather 토큰"></div>
            <div class="row"><label class="field-label" style="width:75px">채팅 ID</label><input class="url" style="flex:1;width:auto;min-width:150px" id="tg-chat" autocomplete="off" placeholder="개인 채팅 ID"><button id="tg-find">자동 찾기</button></div>
            <div class="row"><button id="tg-test">테스트 전송</button><span class="muted">윈도우 팝업·소리 없음</span></div>
            <div class="row"><button class="primary" id="tg-price-menu">📊 텔레그램 내 가격표 버튼 만들기</button></div>
            <p class="hint">처음 한 번 누르면 텔레그램에 가격표 조회 버튼이 생깁니다. 텔레그램에서 그 버튼을 누르면 현재 기록된 서버별 내 매입가가 <b>사진으로 전송</b>됩니다. 이미 만든 버튼은 중복 생성하지 않고 갱신합니다. PC의 감시 탭은 열어 두세요.</p>
            <div class="hint">같은 서버·레벨·가격의 신규 구매가 알림은 제목·계정·재등록번호가 달라도 한 번만 전송합니다. 실제 가격 또는 서버가 다르면 새 조건으로 판단합니다. 가격표 사진 조회는 구매·판매 감시 탭이 열려 있을 때 작동합니다.</div>
            <div class="status" id="im-easy-telegram-status" aria-live="polite">봇 연결 전</div>
          </div>
        </details>
        <details class="section">
          <summary>8. 시세 및 진단 <span class="summary-note">8·9·10레벨 그래프 · 검사 내역</span></summary>
          <div class="section-body">
            <div class="hint">감시한 목록의 판매 최저 호가와 구매 최고 호가입니다. 실제 체결 가격은 아닙니다.</div>
            <div class="row"><label>보석 <select id="chart-level"><option value="8">8레벨</option><option value="9" selected>9레벨</option><option value="10">10레벨</option></select></label><label>기간 <select id="chart-period"><option value="1">24시간</option><option value="7">7일</option><option value="30">30일</option></select></label></div>
            <div id="im-easy-chart" style="font-size:12px;max-width:100%;overflow:auto">기록 대기 중</div>
            <div class="status" id="scan-auto-diagnostic">검사 후 인식률·제외 사유·오류를 표시합니다.</div>
            <div class="subpanel"><div class="subpanel-title">16자리 등록번호별 알림 판정 조회</div>
              <div class="row"><input class="url" id="post-audit-id" style="flex:1;width:auto;min-width:200px" placeholder="20으로 시작하는 등록번호 16자리" maxlength="16"><button id="post-audit-check">판정 확인</button></div>
              <div class="hint" id="post-audit-status">최근 검사에서 보인 구매글의 필터·발송 기록을 확인합니다. 미관측은 거래 종료를 뜻하지 않습니다.</div>
            </div>
            <div class="row"><button id="visible-audit">🔍 현재 화면 매물 누락 진단</button><span class="hint">구매 목록에서 눌러야 화면의 실제 글을 검사합니다.</span></div>
            <div class="row"><button id="diag-copy">자가진단 결과 복사</button><button id="alert-diag-copy">알림 진단 결과 복사</button><button id="diag">검사 내역 보기</button><button id="groups">거래자/제목 묶음 보기</button></div>
            <textarea id="im-easy-diag" hidden readonly></textarea>
          </div>
        </details>
        <div class="alert-note" style="margin:8px 2px 13px">매물의 수량·가격이 불명확하면 오탐 방지를 위해 알림을 보류합니다. 로그인/보안 확인 요청은 직접 해결해야 합니다. 브라우저 감시 탭이 열려 있어야 동작합니다.</div>
      </div>
      <footer class="action-bar"><button id="save" class="primary">설정 저장하고 검사</button><button id="scan">지금 검사</button><button id="test">가격 알림 테스트</button></footer>
    </div><button class="pill" id="pill">💎 보석 감시 ⚙</button>`;
    document.body.appendChild(overlay);
    // Shadow DOM에서도 getElementById를 쓸 수 있도록 참조를 직접 대입.
    overlay.getElementById=(id)=>root.getElementById(id);
    pill=root.getElementById('pill');windowBox=root.getElementById('panel');
    for(const eventName of ['input','change','pointerdown','keydown']) root.addEventListener(eventName,e=>{
      if(e.isTrusted && windowBox && !windowBox.hidden)runtime.lastPanelEditAt=Date.now();
    },true);
    const q=id=>root.getElementById(id);
    const table=q('thresholds');
    for(const [key,label] of LEVELS){
      const tr=document.createElement('tr');
      const name=document.createElement('td');name.textContent=label;tr.appendChild(name);
      for(const side of ['sell','buy']){
        const td=document.createElement('td'),input=document.createElement('input');input.type='number';input.min='0';input.step='1000';input.inputMode='numeric';input.id='price-'+side+'-'+key;input.value=side==='sell'?settings.sellMax[key]:settings.buyMin[key];td.appendChild(input);tr.appendChild(td);
      }table.appendChild(tr);
    }
    const fill=()=>{q('quiet-restart-alerts').checked=!!settings.quietRestartAlerts;q('own-buy-url').value=settings.ownBuyUrl||'';q('outlier-pct').value=settings.highOutlierPct;q('outlier-min').value=settings.highOutlierMinSamples;q('ui-outlier-pct').textContent=settings.highOutlierPct;q('ui-outlier-min').textContent=settings.highOutlierMinSamples;q('auto-buy-baseline').checked=!!settings.autoBuyPriceByServer;q('auto-fallback-missing').checked=!!settings.autoFallbackWhenMissingOwnPrice;q('stale-basis-heads-up').checked=!!settings.staleOwnPriceHeadsUp;q('exclude-own').checked=!!settings.excludeOwnBuys;q('my-buy-ids').value=(settings.myBuyIds||[]).join('\n');q('my-id-status').textContent='등록된 내 매물번호 '+settings.myBuyIds.length+'개';q('sell-enabled').checked=!!settings.sellEnabled;q('buy-enabled').checked=!!settings.buyEnabled;q('min-qty').value=settings.minAlertQty;q('exclude-servers').value=(settings.excludedServers||[]).join(', ');q('exclude-title').value=(settings.excludedTitleWords||[]).join(', ');q('group-seller').checked=!!settings.groupSameTrader;q('price-drop-enabled').checked=!!settings.generalPriceDropAlerts;q('unknown-level-enabled').checked=!!settings.unknownLevelAlerts;q('tg-digest').checked=!!settings.priceDigestEnabled;q('watch-badges').value=(settings.watchedBuyerBadges||[]).join('\n');q('poll').value=settings.pollSec;q('auto-reload').checked=!!settings.autoReloadEnabled;q('reload-sec').value=settings.reloadSec;q('sell-url').value=settings.sellUrl;q('buy-url').value=settings.buyUrl;
      q('fast-buy-enabled').checked=!!settings.fastBuyAlertsEnabled;q('fast-buy-delta').value=settings.fastBuyDelta;
      q('tg-enabled').checked=!!settings.telegramEnabled;q('tg-token').value=settings.telegramToken||'';q('tg-chat').value=settings.telegramChatId||'';
      for(const [key] of LEVELS){q('price-sell-'+key).value=settings.sellMax[key];q('price-buy-'+key).value=settings.buyMin[key];}};
    function open(){fill();windowBox.hidden=false;updateUi();}
    q('pill').onclick=()=>{if(windowBox.hidden)open();else windowBox.hidden=true;};
    q('close').onclick=()=>windowBox.hidden=true;
    function readFormAndValidate() {
      const sell=q('sell-url').value.trim(),buy=q('buy-url').value.trim(),ownBuy=q('own-buy-url').value.trim();
      if((sell&&!isAllowedUrl(sell))||(buy&&!isAllowedUrl(buy))||(ownBuy&&(!isAllowedUrl(ownBuy)||listPageSide(ownBuy)!=='buy'))) {
        alert('itemmania.com의 HTTPS 주소만 등록할 수 있습니다.');return false;
      }
      if(sell && buy && urlKey(sell)===urlKey(buy)) {
        alert('판매/구매에 같은 주소가 입력되어 있습니다. 판매 목록과 구매 목록 URL을 각각 저장해 주세요.');return false;
      }
      if((sell && inferSide(sell)==='buy') || (buy && inferSide(buy)==='sell')) {
        alert('판매/구매 목록 주소가 서로 뒤바뀐 것 같습니다. 현재 페이지 탭을 확인하세요.');return false;
      }
      settings.ownBuyUrl=ownBuy;
      settings.quietRestartAlerts=q('quiet-restart-alerts').checked;
      settings.autoBuyPriceByServer=q('auto-buy-baseline').checked;
      settings.autoFallbackWhenMissingOwnPrice=q('auto-fallback-missing').checked;
      settings.staleOwnPriceHeadsUp=q('stale-basis-heads-up').checked;
      settings.highOutlierPct=Math.max(5,Math.min(100,Number(q('outlier-pct').value)||20));
      settings.highOutlierMinSamples=Math.max(3,Math.min(30,Math.floor(Number(q('outlier-min').value)||5)));
      q('ui-outlier-pct').textContent=settings.highOutlierPct;
      q('ui-outlier-min').textContent=settings.highOutlierMinSamples;
      settings.minAlertQty=Math.max(1,Math.min(999999,Math.floor(Number(q('min-qty').value)||8)));
      settings.excludedServers=csvList(q('exclude-servers').value,INITIAL.excludedServers);
      settings.excludedTitleWords=csvList(q('exclude-title').value,[]);
      settings.groupSameTrader=q('group-seller').checked;
      settings.generalPriceDropAlerts=q('price-drop-enabled').checked;
      settings.unknownLevelAlerts=q('unknown-level-enabled').checked;
      settings.priceDigestEnabled=q('tg-digest').checked;
      settings.fastBuyAlertsEnabled=q('fast-buy-enabled').checked;
      settings.fastBuyDelta=Math.max(1000,Math.min(1000000,Math.floor(Number(q('fast-buy-delta').value)||5000)));
      settings.watchedBuyerBadges=csvList(q('watch-badges').value,INITIAL.watchedBuyerBadges).slice(0,40);
      settings.excludeOwnBuys=q('exclude-own').checked;
      settings.myBuyIds=normalizeRegIds(q('my-buy-ids').value);
      settings.sellEnabled=q('sell-enabled').checked;
      settings.buyEnabled=q('buy-enabled').checked;
      settings.sellUrl=sell;settings.buyUrl=buy;
      settings.pollSec=Math.max(15,Math.min(300,Number(q('poll').value)||30));
      settings.autoReloadEnabled=q('auto-reload').checked;
      settings.reloadSec=Math.max(30,Math.min(600,Number(q('reload-sec').value)||60));
      settings.telegramEnabled=q('tg-enabled').checked;settings.telegramToken=q('tg-token').value.trim();settings.telegramChatId=q('tg-chat').value.trim();
      for(const [key] of LEVELS) {
        settings.sellMax[key]=Math.max(0,Math.floor(Number(q('price-sell-'+key).value)||0));
        settings.buyMin[key]=Math.max(0,Math.floor(Number(q('price-buy-'+key).value)||0));
      }
      return true;
    }
    windowBox.beforeAutoRefresh=()=>{
      if(!readFormAndValidate())return false;
      return saveSettingsVerified();
    };
    function showSaved(text,ok) {
      q('save-state').textContent=text;
      q('save-state').style.color=ok?'#166534':'#b91c1c';
    }
    function capture(side) {
      const current=urlKey(location.href);
      if(!isAllowedUrl(current)){showSaved('저장 실패: 아이템매니아에서 실행해 주세요',false);return;}
      const known=inferSide(current);
      if(known && known!==side){
        const message=(side==='sell'?'판매':'구매')+' 목록으로 등록하려고 했지만 현재 주소는 '+(known==='sell'?'판매':'구매')+' 목록으로 보입니다. 해당 탭에서 다시 눌러 주세요.';
        showSaved(message,false);alert(message);return;
      }
      if(!known && !confirm('현재 페이지가 '+(side==='sell'?'판매':'구매')+' 매물 목록이 맞나요? (페이지 주소로는 자동 구분되지 않습니다)')) return;
      const urlEl=q(side+'-url'),otherUrl=q((side==='sell'?'buy':'sell')+'-url').value.trim();
      if(otherUrl && urlKey(otherUrl)===current){
        showSaved('저장 실패: 판매와 구매 목록의 주소가 같습니다.',false);
        alert('이미 반대쪽 목록으로 등록된 주소입니다. 실제 판매/구매 목록 탭이 서로 다른지 확인해 주세요.');return;
      }
      urlEl.value=current;
      // 입력 중인 가격도 함께 저장해서 다른 탭으로 이동하더라도 남도록 한다.
      if(!readFormAndValidate()){showSaved('저장 실패: 주소를 확인해 주세요',false);return;}
      if(!saveSettingsVerified()){showSaved('저장 실패: Tampermonkey 저장 권한을 확인해 주세요',false);return;}
      showSaved('✅ '+(side==='sell'?'판매':'구매')+' 목록 주소 즉시 저장 완료 · 새로고침 후에도 유지',true);
      runtime[side]='주소 저장됨 · 검사 중';updateUi();cycle();scheduleAutoReload();
    }
    q('capture-sell').onclick=()=>capture('sell');
    q('capture-buy').onclick=()=>capture('buy');
    q('capture-own-buy').onclick=()=>{
      if(listPageSide(location.href)!=='buy'){alert('아이템매니아 구매 목록에서 눌러주세요.');return;}
      q('own-buy-url').value=urlKey(location.href);
      if(!readFormAndValidate()||!saveSettingsVerified()){showSaved('내 구매 검색 URL 저장 실패',false);return;}
      showSaved('✅ 내 구매글 별도 검색 URL 저장 완료',true);cycle();
    };
    q('save').onclick=()=>{
      if(!readFormAndValidate())return;
      if(!saveSettingsVerified()){showSaved('저장 실패: Tampermonkey 저장 권한을 확인해 주세요',false);return;}
      showSaved('✅ 주소와 가격 설정 저장 완료 · 새로고침해도 유지',true);
      runtime.sell='설정 저장됨 · 검사 중';runtime.buy='설정 저장됨 · 검사 중';cycle();scheduleAutoReload();updateUi();
    };
    q('tg-find').onclick=async()=>{
      const token=q('tg-token').value.trim();
      runtime.telegramStatus='채팅 ID 조회 중…';updateUi();
      try {
        const items=await telegramApi('getUpdates',{},token);
        const chats=new Map();
        for(const update of items){
          const chat=(update.message||update.edited_message||update.callback_query?.message)?.chat;
          if(chat?.type==='private'&&chat.id!=null) chats.set(String(chat.id),chat);
        }
        if(!chats.size) throw new Error('개인 채팅이 안 보입니다. 만든 봇과의 대화에서 /start를 보낸 후 다시 누르세요.');
        if(chats.size>1) throw new Error('개인 채팅이 여러 개입니다. 잘못된 사람에게 보내지 않도록 채팅 ID를 직접 입력하세요.');
        const id=[...chats.keys()][0];q('tg-chat').value=id;
        settings.telegramToken=token;settings.telegramChatId=id;settings.telegramEnabled=true;q('tg-enabled').checked=true;
        if(!readFormAndValidate()||!saveSettingsVerified()) throw new Error('채팅 ID 저장 실패');
        runtime.telegramStatus='✅ 채팅 ID '+id+' 자동 입력 및 저장 완료 · 테스트 전송을 눌러 확인하세요.';
      }catch(e){runtime.telegramStatus='❌ '+e.message;}updateUi();
    };
    q('tg-test').onclick=async()=>{
      if(!readFormAndValidate()||!saveSettingsVerified()) {runtime.telegramStatus='❌ 설정을 저장하지 못했습니다.';updateUi();return;}
      runtime.telegramStatus='텔레그램 테스트 전송 중…';updateUi();
      try {await telegramSend('✅ 아이템매니아 보석 감시 EASY v'+VERSION+'\n텔레그램 연결 테스트 성공!\n8·9·10레벨 판매/구매 가격 조건 감시 알림을 이 채팅으로 받습니다.');
        runtime.telegramStatus='✅ 테스트 메시지 전송 성공! 텔레그램 앱을 확인하세요.';
      }catch(e){runtime.telegramStatus='❌ 테스트 전송 실패: '+e.message;}updateUi();
    };
    q('tg-price-menu').onclick=async()=>{
      if(!readFormAndValidate()||!saveSettingsVerified())return;
      if(!settings.telegramEnabled){
        runtime.telegramStatus='⚠️ 먼저 텔레그램 알림 전송을 켜 주세요.';updateUi();return;
      }
      runtime.telegramStatus='📊 텔레그램 가격표 버튼 준비 중…';updateUi();
      try{
        const result=await publishOwnPriceMenu();
        runtime.telegramStatus='✅ 텔레그램 가격표 버튼 '+(result.reused?'갱신':'생성')+
          ' 완료 · 채팅에서 버튼을 눌러 사진을 받아보세요.';
      }catch(e){runtime.telegramStatus='❌ 가격표 버튼 생성 실패: '+safeError(e.message);}
      updateUi();
    };
    q('scan').onclick=()=>poll();
    q('test').onclick=()=>{if(!readFormAndValidate()||!saveSettingsVerified())return;alertItem('buy',{key:'9',title:'[테스트] 가격 알림 예시',qty:8,alertQty:8,alertQtyKind:'actual',totalPrice:416000,unitPrice:52000,url:location.href},50000);};
    q('diag').onclick=showDiagnostic;
    q('visible-audit').onclick=async()=>{
      const report=visibleBuyAuditReport();
      const area=q('im-easy-diag');area.hidden=false;area.value=report;area.focus();area.select();
      try{if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(report);}catch{}
      runtime.telegramStatus='🔍 현재 화면 판정 결과 표시 · 필요하면 진단 내용을 복사해 확인';updateUi();
    };
    q('diag-copy').onclick=async()=>{
      const report=diagnosticReport();
      const area=q('im-easy-diag');area.hidden=false;area.value=report;
      try{
        if(!navigator.clipboard?.writeText)throw new Error('clipboard API 미지원');
        await navigator.clipboard.writeText(report);
        runtime.telegramStatus='✅ 자가진단 보고서 복사 완료 (토큰 제외)';
      }catch(e){area.focus();area.select();
        try{if(document.execCommand('copy'))runtime.telegramStatus='✅ 자가진단 보고서 복사 완료';else throw new Error('복사 차단');}
        catch{runtime.telegramStatus='ℹ️ 진단 내용을 선택했습니다. Ctrl+C로 복사하세요.';}
      }updateUi();
    };
    q('alert-diag-copy').onclick=async()=>{
      const report=alertDiagnosticReport();
      const area=q('im-easy-diag');area.hidden=false;area.value=report;
      try{
        if(!navigator.clipboard?.writeText)throw new Error('클립보드 API 미지원');
        await navigator.clipboard.writeText(report);
        runtime.telegramStatus='✅ 알림 진단 보고서 복사 완료 (비밀정보 제외)';
      }catch(e){area.focus();area.select();
        try{if(!document.execCommand('copy'))throw new Error('차단');
          runtime.telegramStatus='✅ 알림 진단 보고서 복사 완료';}
        catch{runtime.telegramStatus='ℹ️ 보고서 선택됨 · Ctrl+C로 복사';}
      }
      updateUi();
    };
    q('post-audit-check').onclick=()=>{
      const id=q('post-audit-id').value.trim();
      const report=explainPostAudit(id);
      q('post-audit-status').textContent=report.split('\n').slice(0,3).join(' · ');
      const area=q('im-easy-diag');area.hidden=false;area.value=report;area.focus();area.select();
    };
    q('groups').onclick=()=>{
      const lines=['💎 거래자 묶음 현황 · 동일인 정보 확인된 글만 묶음'];
      for(const side of ['buy','sell']){
        const name=side==='buy'?'구매':'판매';
        const groups=traderGroups(runtime.lastItems[side]||[]);
        lines.push('\n['+name+'] '+(runtime.lastItems[side]||[]).length+'개 글 / '+groups.length+'개 거래자·가격 그룹');
        for(const g of groups.slice(0,80)) lines.push(g.level+'레벨 · '+won(g.price)+' · '+g.name+' · '+g.count+'건'+(!g.sellerVerified?' (거래자 미확인)':''));
      }
      const area=q('im-easy-diag');area.hidden=false;area.value=lines.join('\n');area.focus();area.select();
    };
    const rebuildWatchCandidates=()=>{
      const sel=q('watched-badge-candidates');sel.replaceChildren();
      const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent='최근 인식된 배지 선택';sel.appendChild(placeholder);
      const badges=[...new Set((runtime.lastItems.buy||[]).map(x=>x.badge).filter(Boolean))].slice(0,40);
      for(const badge of badges){const option=document.createElement('option');option.value=badge;option.textContent=badge;sel.appendChild(option);}
      return badges.length;
    };
    q('watch-refresh').onclick=()=>{const n=rebuildWatchCandidates();runtime.watchedTitlesStatus='최근 인식된 실제 배지 '+n+'종류. 없으면 지금 검사를 먼저 누르세요.';updateUi();};
    q('watch-add').onclick=()=>{
      const badge=q('watched-badge-candidates').value;if(!badge)return;
      const list=csvList(q('watch-badges').value,INITIAL.watchedBuyerBadges);
      if(!list.includes(badge))list.push(badge);
      q('watch-badges').value=list.join('\n');
      runtime.watchedTitlesStatus='✅ 배지 추가됨. 설정 저장하고 검사를 눌러주세요.';updateUi();
    };
    rebuildWatchCandidates();
    q('my-id-import').onclick=()=>{
      const before=(q('my-buy-ids').value.match(/(?<!\d)20\d{14}(?!\d)/g)||[]).length;
      const ids=normalizeRegIds(q('my-buy-ids').value);
      q('my-buy-ids').value=ids.join('\n');
      q('exclude-own').checked=true;
      if(!readFormAndValidate()||!saveSettingsVerified()) {
        q('my-id-status').textContent='❌ 저장 실패: 설정 확인 필요';return;
      }
      q('my-id-status').textContent='✅ '+ids.length+'개 등록번호 저장 완료'+(before>ids.length?' · 중복 '+(before-ids.length)+'개 제거':'')+' · 다음 검사부터 적용';
      cycle();
    };
    q('my-id-reset').onclick=()=>{
      if(!confirm('현재 번호 목록을 최신 캡처 224개로 되돌릴까요? 나중에 추가한 번호는 사라집니다.'))return;
      q('my-buy-ids').value=BUNDLED_OWN_IDS.join('\n');
      q('exclude-own').checked=true;
      if(!readFormAndValidate()||!saveSettingsVerified()) {q('my-id-status').textContent='❌ 복원 실패';return;}
      q('my-id-status').textContent='✅ 최신 '+BUNDLED_OWN_IDS.length+'개 번호로 복원 완료';cycle();
    };

    q('chart-level').onchange=renderChart;
    q('chart-period').onchange=renderChart;
    fill();updateUi();renderChart();renderMarket();updateDiagnosticUi();
    if(settings.sellUrl||settings.buyUrl) {
      q('save-state').textContent='✅ 저장된 주소: 판매 '+(settings.sellUrl?'등록':'미등록')+' / 구매 '+(settings.buyUrl?'등록':'미등록');
      q('save-state').style.color='#166534';
    }
    const missing=(settings.buyEnabled&&!settings.buyUrl)||(settings.sellEnabled&&!settings.sellUrl);
    if(missing)windowBox.hidden=false;
  }
  // 브라우저 종료/절전 뒤 복귀 시 전날 알림 대기함을 그대로 보내지 않는 보호장치.
  // 정상 송신 성공/확인/등록번호 기록은 삭제하지 않는다.
  const RESUME_ALIVE_KEY='monitor_heartbeat_v2879';
  const RESUME_STATE_KEY='monitor_resume_state_v2879';
  const RESUME_GAP_MS=30*60000;
  const RESUME_QUIET_MS=90*1000;
  const RESUME_IGNORED_KEY='monitor_restart_baseline_suppressed_v2879';
  function rememberRestartIgnoredAlert(id,now=Date.now()){
    const saved=get(RESUME_IGNORED_KEY,{})||{};
    saved[id]=now;
    const kept=Object.entries(saved).filter(([,t])=>now-Number(t)<7*86400000)
      .sort((a,b)=>Number(b[1])-Number(a[1])).slice(0,6000);
    put(RESUME_IGNORED_KEY,Object.fromEntries(kept));
  }
  function isRestartIgnoredAlert(id,now=Date.now()){
    const at=Number((get(RESUME_IGNORED_KEY,{})||{})[id])||0;
    return at>0 && now-at<7*86400000;
  }
  function checkMonitorResume(){
    const now=Date.now(),previous=Number(get(RESUME_ALIVE_KEY,0))||0;
    if(settings.quietRestartAlerts && (!previous || now-previous>RESUME_GAP_MS || previous>now+60000)){
      const epoch={at:now,quietUntil:now+RESUME_QUIET_MS,baselineDone:false};
      put(RESUME_STATE_KEY,epoch);
      const box=readDigest();let cleared=0;
      // 재시작 전의 미전송 알림만 취소. 이전 송신 성공 기록은 그대로 보존한다.
      for(const [id,row] of Object.entries(box.items||{})){
        if(!Number.isFinite(Number(row?.createdAt)) || Number(row.createdAt)<now){delete box.items[id];cleared++;}
      }
      if(cleared || box.claim){
        box.claim=null;
        box.nextDue=Object.keys(box.items).length?now+RESUME_QUIET_MS:0;
        put(PRICE_DIGEST_KEY,box);
      }
      // 한 시간 모음 역시 밤새 PC 종료 후 과거 알림을 갑자기 보내지 않는다.
      const hourly=readEqualDropHourly(),hourlyCleared=equalDropPending();
      const clearHourly=(!previous || now-previous>EQUAL_DROP_HOUR_MS || previous>now+60000);
      if(clearHourly && (hourlyCleared || hourly.claim)){
        hourly.buckets={};hourly.claim=null;hourly.nextTryAt=0;hourly.retries=0;
        put(EQUAL_DROP_HOURLY_KEY,hourly);
      }
      const general=readGeneralDropHourly(),generalPending=generalDropPending();
      if(clearHourly && (generalPending || general.claim)){
        general.buckets={};general.claim=null;general.nextTryAt=0;general.retries=0;
        put(GENERAL_DROP_HOURLY_KEY,general);
      }
      journalAlert('장시간 재시작 · 묵은 알림 정리','restart-quiet',
        {reason:'30분 넘게 중단 후 복귀 / 일반 대기 '+cleared+'건 취소 / 동일가 하락 모음 '+(clearHourly?hourlyCleared+'건 취소':hourlyCleared+'건 유지')+' / 일반 하락 모음 '+(clearHourly?generalPending+'건 취소':generalPending+'건 유지')+' / 초기 기준선 판독 대기'});
    }
    // 5초 전송 타이머가 이 시각을 갱신해 다음 날 브라우저 복원도 탐지한다.
    if(now-previous>4000 || previous>now+60000)put(RESUME_ALIVE_KEY,now);
  }
  function isRestartQuiet(){
    if(!settings.quietRestartAlerts)return false;
    const state=get(RESUME_STATE_KEY,{})||{},now=Date.now();
    if(!state.at)return false;
    // 첫 실제 정상 판독 전엔 종료 전의 옛 매물을 신규로 분류하지 않는다.
    return now<(Number(state.quietUntil)||0) || !state.baselineDone;
  }
  function markRestartInitialScanComplete(){
    const state=get(RESUME_STATE_KEY,{})||{};
    if(state.at && !state.baselineDone){state.baselineDone=true;state.baselineAt=Date.now();put(RESUME_STATE_KEY,state);}
  }

  // 사용자 설정·기존 알림 기록 유지. 최초 검사보다 먼저 이전 제목 키를 합친다.
  // 구버전 확인 이력은 전송 성공 이력으로 옮겨 중복 알림을 막되 신규 확인을 받지 않는다.
  migrateTimeSuffixTitleHistory();
  preserveLegacyAckReceipts();
  migrateOldBuyServerReceipts();
  migrateOldGeneralDropReceipts();
  migratePendingGeneralDropAlerts();
  checkMonitorResume();
  if(document.body){createUI();cycle();scheduleAutoReload();}
  else document.addEventListener('DOMContentLoaded',()=>{createUI();cycle();scheduleAutoReload();},{once:true});
  setInterval(updateUi,1000);
  setInterval(()=>{flushPriceDigest().catch(e=>console.warn('[IM EASY] 1분 통합 발송 실패',e));},5000);
  setInterval(()=>{flushEqualDropHourly().catch(e=>console.warn('[IM EASY] 동일가 하락 1시간 요약 실패',e));},5000);
  setInterval(()=>{flushGeneralDropHourly().catch(e=>console.warn('[IM EASY] 일반 경쟁가 1시간 모음 실패',e));},5000);
  setInterval(()=>{pollTelegramAcks().catch(e=>console.warn('[IM EASY] 텔레그램 가격표 버튼',e));},5000);
  pollTelegramAcks().catch(e=>console.warn('[IM EASY] 텔레그램 가격표 버튼 초기화',e));
  setInterval(syncSettingsFromOtherTabs,5000);
  try {GM_registerMenuCommand('💎 보석 감시 설정 열기',()=>{if(windowBox)windowBox.hidden=false;});}catch{}
})();
