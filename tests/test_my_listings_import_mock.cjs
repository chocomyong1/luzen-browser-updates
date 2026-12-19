const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const src = fs.readFileSync(__dirname + '/../AppSource/MyListingsImport.cs', 'utf8');
const importer = fs.readFileSync(__dirname + '/../AppSource/AutomationForm.MyListings.cs', 'utf8');
// Navigation completion from another operation must never be mistaken for the
// signed-in management page we actually requested. Read-only retry is allowed.
assert.match(importer, /e\.NavigationId == targetId\.Value/);
assert.match(importer, /_web\.NavigationStarting \+= starting/);
assert.match(importer, /_web\.NavigationCompleted \+= completed/);
assert.match(importer, /for \(int attempt = 1; attempt <= maxAttempts; attempt\+\+\)/);
assert.match(importer, /const int maxAttempts = 3/);
assert.match(importer, /scan\.NavigationFailures > 0/);
const match = src.match(/public const string ExtractPageScript = """\s*\n([\s\S]*?)\n\s*""";/);
assert.ok(match, 'Missing embedded import extractor');

const url = 'https://www.itemmania.com/myroom/buy/buy_regist.html';
const fakeEl = (tagName, value, attrs = {}, children = []) => ({
  tagName, textContent: value, innerText: value, children,
  getAttribute: name => attrs[name] ?? null,
  querySelectorAll: () => [], querySelector: () => null,
});

function listing(number, max, price, titleIncludesRange = false) {
  const categoryLink = fakeEl('A', '로스트아크 카마인', {
    href: `/buy/list_search.html?search_game_text=${encodeURIComponent('로스트아크')}&search_server_text=${encodeURIComponent('카마인')}`,
  });
  const detail = fakeEl('A', '상세 보기', {href: `buy_regist_view.html?id=${number}&page=`});
  const edit = fakeEl('A', '수정', {href: `buy_regist_edit.html?id=${number}&page=`});
  const repost = fakeEl('A', '', {onclick: `reInsert('${number}','2696');`});
  const range = fakeEl('SPAN', `[1개~${max.toLocaleString('en-US')}개]`);
  const title = fakeEl('DIV',
    (titleIncludesRange ? range.textContent + ' ' : '') + '10레벨 겁화 보석 구매합니다');
  const span = fakeEl('SPAN', '1당');
  const cells = [
    fakeEl('TD', '로스트아크 카마인', {}, [categoryLink]),
    fakeEl('TD', '아이템'),
    fakeEl('TD', `${range.textContent} ${title.textContent}`, {}, [detail,edit,range,title]),
    fakeEl('TD', `1당 ${price.toLocaleString('en-US')}원`, {}, [span]),
    fakeEl('TD', '11-16 10:53', {}, [repost]),
  ];
  cells[2].querySelector = selector => selector === '.sub_trade_title' ? range :
    selector === '.trade_title' ? title : null;
  cells[3].querySelector = selector => selector.includes('span') ? span : null;
  const row = fakeEl('TR', cells.map(x => x.textContent).join(' '), {}, cells);
  row.querySelector = selector => selector === 'td' ? cells[0] : null;
  row.querySelectorAll = selector => {
    if (selector === '*') return [...cells, categoryLink, detail, edit, range, title, span, repost];
    if (selector === 'a[href]') return [categoryLink, detail, edit];
    if (selector === 'a[href],a[onclick],button[onclick],input[name]') return [categoryLink, detail, edit, repost];
    if (selector === 'a,button,[data-url],[data-href]') return [categoryLink, detail, edit, repost];
    if (selector === '[class],[id]' || selector.startsWith('[data-')) return [];
    return [];
  };
  return row;
}

const rows = [
  listing('2026070701992028', 999, 34100),
  listing('2026070701991860', 9995, 29900, true),
];
const table = {className:'g_green_table tb_list buy_list',querySelectorAll:s => s==='tr'?rows:[]};
const doc = {
  title:'내 구매 등록물품', body:{innerText:'구매 등록 물품 목록'},
  querySelectorAll: selector => selector==='table'?[table]:[],
  querySelector: () => null,
};
const location = new URL(url);
const result = vm.runInNewContext(match[1],{document:doc,location,URL},{timeout:5000});
const items = JSON.parse(JSON.stringify(result.listings));
assert.equal(result.error, '',result.error);
assert.equal(items.length, 2, 'First row in a headerless table must NOT be dropped');
assert.equal(items[0].listingNumber,'2026070701992028');
assert.equal(items[0].itemCategory,'아이템');
assert.equal(items[0].tradingMethod,'분할');
assert.equal(items[0].unit,'개');
assert.equal(items[0].minQuantity,'1');
assert.equal(items[0].maxQuantity,'999');
assert.equal(items[1].maxQuantity,'9995');
assert.equal(items[0].price,'34,100');
assert.equal(items[0].game,'로스트아크');
assert.equal(items[0].server,'카마인');
assert.equal(items[0].title,'10레벨 겁화 보석 구매합니다');
assert.equal(items[1].title,'10레벨 겁화 보석 구매합니다',
  'Quantity range rendered inside .trade_title must NOT become part of the product title');
assert.match(src, /const stripQuantityRange = s => norm\(s\)/);
const noBrackets = match[1].match(/const stripQuantityRange = s => norm\(s\)[\s\S]*?;\r?\n/);
assert(noBrackets, 'Imported title must strip common unbracketed quantity prefixes');
assert.match(src,/public static string CleanImportedTitle\(string\? text\)/,
  'Already-imported titles need the same quantity-range cleanup at load time');
assert.ok(items[0].listingUrl.includes('id=2026070701992028'));
assert.ok(items[0].listingUrl.includes('buy_regist_view.html'), 'An exact View link wins over a different Edit link for same ID');
assert.ok(items[0].editUrl.includes('buy_regist_edit.html'), 'Keep the exact own-row Edit URL for read-only detail enrichment');
assert.ok(items[0].editUrl.includes('id=2026070701992028'), 'Edit link must point to the same verified listing');
assert.equal(items[0].quantity, '', 'The per-unit label must NOT be mistaken for total stock');
// The site may render only the first ten numbers plus an icon-only
// 'next group' anchor. Its accessible title must count as a real, same-site
// pagination link. JavaScript-only pagers must be reported as unresolved.
const nextAnchor = {
  className:'paging-next', innerText:'', textContent:'',
  getAttribute: name => name==='href' ? '/myroom/buy/buy_regist.html?page=11'
    : name==='aria-label' ? '다음 페이지' : null,
  closest: selector => selector.includes('paging') ? {} : null,
};
const nextJs = {
  className:'paging-next', innerText:'', textContent:'',
  getAttribute: name => name==='href' ? 'javascript:void(0)'
    : name==='onclick' ? 'goPage(21)' : name==='title' ? '다음 페이지' : null,
  closest: selector => selector.includes('paging') ? {} : null,
};
doc.querySelectorAll = selector => selector==='table' ? [table]
  : selector==='a[href],area[href]' ? [nextAnchor,nextJs]
  : selector==='a[onclick],button[onclick],a[href]' ? [nextAnchor,nextJs] : [];
const pagination = vm.runInNewContext(match[1],{document:doc,location,URL},{timeout:5000});
assert.deepEqual(Array.from(pagination.nextPageUrls),
  [url+'?page=11'], 'The accessible next-page anchor must expose page 11');
assert.equal(pagination.hasUnresolvedPagination,true,
  'A JavaScript-only next group must not be silently considered a complete scan');
console.log('PASS ItemMania imported rows + accessible pagination link and unresolved JS next group');

// Actual Dec 19 SPA pager: all numbers and Next expose href="#".
// Direct WebView navigation to that URL only changes the fragment and
// produces no document NavigationCompleted event. Never enqueue it.
{
  const mkPager=(label,href,aria=null)=>({
    className:'',innerText:label,textContent:label,
    getAttribute:k=>({"href":href,"aria-label":aria,"data-slot":"pagination-link"}[k]??null),
    closest:()=>null
  });
  const links=[mkPager('1','#'),mkPager('2','#'),mkPager('다음','#','Go to next page'),
    mkPager('3','/myroom/buy/registered?page=3'),mkPager('4','#main-content')];
  const pageDoc={title:'구매 등록 상품',body:{innerText:'구매 등록 물품 목록'},
    querySelector:()=>null,querySelectorAll:sel=>sel==='a[href],area[href]'||sel==='a[onclick],button[onclick],a[href]'?links:[]};
  const script=match[1].replace('const approvedManagedPaths=[]','const approvedManagedPaths=["/myroom/buy/registered"]');
  const result=vm.runInNewContext(script,{document:pageDoc,location:new URL('https://www.itemmania.com/myroom/buy/registered?page=2'),URL},{timeout:5000});
  assert.deepEqual(Array.from(result.nextPageUrls),['https://www.itemmania.com/myroom/buy/registered?page=3']);
  assert.equal(result.hasUnresolvedPagination,true);
  assert.match(src,/IsDirectOwnedListPageUrl[\s\S]*?!url\.Contains\('#'\)/);
  assert.match(importer,/MyListingsImport\.SameOwnedListDocument\(_web\.Source\?\.AbsoluteUri, url\)[\s\S]*?_web\.CoreWebView2\.Reload\(\)/);
  assert.match(importer,/TryReadNextOwnedListPageAsync\(page, selling, token\)/);
  const runner=fs.readFileSync(__dirname+'/../AppSource/AutomationForm.cs','utf8');
  assert.match(runner,/knownPages = _jobs\.Select[\s\S]*?MyListingsImport\.IsDirectOwnedListPageUrl\(u\)/);
  assert.match(runner,/IsDirectOwnedListPageUrl\(next\)/);
  console.log('PASS real href="#" SPA paginator excluded from direct URL queue, valid query retained');
}

// New list is a plain DIV card with an exact detail URL and one action, not a table.
{
  const route='/myroom/buy/registered', id='2026112100123456';
  const a=fakeEl('A','9레벨 보석 구매',{href:route+'/'+id});
  const action=fakeEl('BUTTON','',{ 'aria-label':'재등록' });
  const card=fakeEl('DIV','9레벨 보석 구매',{},[a,action]);
  a.closest=()=>null;a.parentElement=card;
  card.querySelectorAll=q=>q==='*'?[a,action]:q==='a[href]'?[a]:
    q==='button,a,[role="button"],[data-desc],[aria-label],[class*="reregist"]'?[a,action]:
    q==='a[href],a[onclick],button[onclick],input[name]'?[a]:q==='a,button,[data-url],[data-href]'?[a,action]:[];
  const d={title:'등록목록',body:{innerText:card.innerText},querySelector:()=>null,
    querySelectorAll:q=>q==='a[href]'?[a]:[]};
  const script=match[1].replace('const approvedManagedPaths=[]','const approvedManagedPaths=['+JSON.stringify(route)+']');
  const run=()=>vm.runInNewContext(script,{document:d,location:new URL('https://www.itemmania.com'+route),URL});
  assert.equal(run().listings[0].listingNumber,id);
  assert.equal(run().listings[0].tradeSide,'구매');
  const other=fakeEl('A','다른 글',{href:route+'/2026112100999999'});
  const original=card.querySelectorAll;
  card.querySelectorAll=q=>q==='a[href]'?[a,other]:original(q);
  assert.equal(run().listings.length,0);
  console.log('PASS plain DIV card exact registered detail ID and one repost control; mixed IDs rejected');
}

// Live diagnostic on Dec 16: each LI contains exactly one registered detail
// link, no plain number text, and two nodes counted by the diagnostic.
// An icon-only or empty title must not block registration-number readiness.
{
  const route='/myroom/buy/registered', ids=Array.from({length:10},(_,i)=>'20261121001234'+String(i).padStart(2,'0'));
  const anchors=ids.map(id=>{
    const a=fakeEl('A','',{href:route+'/'+id});
    const card=fakeEl('LI','로스트아크 카마인 아이템 20,000원 12-15 21:32',{},[a]);
    a.closest=()=>card;a.parentElement=card;
    card.querySelectorAll=q=>q==='a[href]'||q==='*'?[a]:[];
    return a;
  });
  const doc={title:'구매 등록',body:{innerText:'등록 84'},querySelector:()=>null,
    querySelectorAll:q=>q==='a[href]'?anchors:[]};
  const script=match[1].replace('const approvedManagedPaths=[]','const approvedManagedPaths=['+JSON.stringify(route)+']');
  const r=vm.runInNewContext(script,{document:doc,location:new URL('https://www.itemmania.com'+route),URL});
  assert.equal(r.error,'');
  assert.equal(r.listings.length,0,'no invented title or price');
  assert.deepEqual(Array.from(r.verifiedRegistrationNumbers),ids);
  assert.equal(r.loginRequired,false);
  console.log('PASS observed ten LI card links with no titles still yield exact IDs without fabricated records');
}


// Live responsive card: empty overlay anchor gets its full title from aria-label,
// mobile copy is hidden, one unit-price block is visible.
{
  const route='/myroom/buy/registered',id='2026112100123456';
  const title='10 레벨 겁화 삽니다 24 시';
  const a=fakeEl('A','',{href:route+'/'+id,'aria-label':title+' 상세 보기'});
  const price=fakeEl('DIV','1개당72,000원');
  price.getClientRects=()=>[1];
  const hidden=fakeEl('DIV','1개당72,000원');hidden.getClientRects=()=>[];
  const card=fakeEl('LI','로스트아크 카마인 '+title+' 1개당72,000원',{},[a,price,hidden]);
  a.closest=()=>card;
  let nodes=[a,price,hidden];
  card.querySelectorAll=q=>q==='*'?nodes:q==='a[href]'||q==='a,button,[data-url],[data-href]'?[a]:[];
  const d={title:'구매 등록',body:{innerText:card.innerText},querySelector:()=>null,
    querySelectorAll:q=>q==='a[href]'?[a]:[]};
  const script=match[1].replace('const approvedManagedPaths=[]','const approvedManagedPaths=["'+route+'"]');
  const run=()=>vm.runInNewContext(script,{document:d,location:new URL('https://www.itemmania.com'+route),URL});
  assert.equal(run().listings[0].title,title);
  assert.equal(run().listings[0].price,'72,000');
  assert.equal(run().verifiedRegistrationPrices[id],'72,000');
  price.textContent=price.innerText='총 72,000원';
  assert.equal(run().verifiedRegistrationPrices[id],undefined);
  assert.equal(run().listings[0].price,'');
  price.textContent=price.innerText='1개당72,000원';
  hidden.getClientRects=()=>[1];
  assert.equal(run().verifiedRegistrationPrices[id],undefined,'duplicate visible prices blocked');
  console.log('PASS actual responsive card aria-label, unique unit amount, total and duplicate rejection');
}
