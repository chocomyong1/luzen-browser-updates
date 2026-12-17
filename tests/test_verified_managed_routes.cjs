'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const src=x=>fs.readFileSync(path.join(__dirname,'..','AppSource',x),'utf8');
const routes=src('SiteOwnedRoutes.cs');
const importer=src('MyListingsImport.cs');
const repost=src('OwnedListRepost.cs');
const manual=src('AutomationForm.VisibleSiteLogin.cs');
const main=src('AutomationForm.cs');
const owned=src('AutomationForm.MyListings.cs');
const marker=manual.match(/string javascript = @"([\s\S]*?)" \+ JsonSerializer\.Serialize\(numbers\) \+ "\)";/);
assert(marker,'No same-profile read-only URL capture');
const script=marker[1];
const id='2026112100133440';
const htmlRow={innerText:'내 구매등록 '+id, textContent:id, querySelectorAll:()=>[]};
function capture(url,{missing=false,wrongId=false}={}){
  const u=new URL(url);
  const row={...htmlRow,innerText:wrongId?'2026112100009999':id};
  const doc={body:{innerText:missing?'페이지를 찾을 수 없습니다.':'내 구매등록물품 목록'},
    querySelectorAll:q=>q==='iframe,frame'?[]:q==='input[type=password]'?[]:
      q.startsWith('tr,li,article,')?[row]:[]};
  const ctx={location:{protocol:u.protocol,hostname:u.hostname,pathname:u.pathname,href:u.href},document:doc,URL};
  return vm.runInNewContext(script+JSON.stringify([id])+')',ctx,{timeout:3000});
}
assert.equal(capture('https://www.itemmania.com/account/buy/manage').ok,true);
assert.equal(capture('https://www.itemmania.com/myroom/buy/buy_regist.html',{missing:true}).ok,false);
assert.equal(capture('https://www.itemmania.com/account/buy/manage',{wrongId:true}).ok,false);
assert.equal(capture('https://itemmania.com.evil.example/account/buy/manage').ok,false);
assert.equal(capture('https://www.itemmania.com/').ok,false);
assert.match(routes,/public static bool SaveVerified/);
assert.match(routes,/string\.IsNullOrEmpty\(uri\.Query\)/);
assert.match(routes,/!string\.IsNullOrEmpty\(uri\.Fragment\)/);
assert.match(routes,/Directory\.CreateDirectory\(Settings\.UserDirectory\)/);
assert.match(importer,/SiteOwnedRoutes\.Matches\(url, false\)/);
assert.match(importer,/SiteOwnedRoutes\.Matches\(url, true\)/);
assert.match(importer,/public static string BuildExtractPageScript/);
assert.match(importer,/APPROVED_MANAGED_PATHS/);
assert.match(importer,/approvedBuyPath===location\.pathname/);
assert.match(repost,/SiteOwnedRoutes\.KnownPaths\(\)/);
assert.match(repost,/approvedManagedPaths\.includes\(location\.pathname\)/);
assert.match(owned,/MyListingsImport\.BuildExtractPageScript\(\)/);
assert.match(main,/string live = SiteOwnedRoutes\.Get\(selling\);/);
assert.match(main,/if \(live\.Length > 0\) return live;/);
assert.match(manual,/SiteOwnedRoutes\.SaveVerified\(_web\.Source!\.AbsoluteUri, selling, out reason\)/);
assert.match(manual,/ListingIdentity\.HasNumber\(job\.ListingNumber\)/);
assert.match(manual,/등록번호가 확인된 화면만 기억/);
assert.doesNotMatch(manual,/SubmitAsync\(|ExecuteJobAsync\(/);
console.log('PASS capture new own-list URL from actual verified item ID; never learn 404, non-owner or foreign site; no blind posts');

assert.match(routes,/CurrentBuyUrl = "https:\/\/www\.itemmania\.com\/myroom\/buy\/registered/);
assert.match(routes,/CurrentSellUrl = "https:\/\/www\.itemmania\.com\/myroom\/sell/);
assert.match(routes,/MyListingsImport\.IsRetiredOwnedListUrl\(address\)/);
assert.match(owned,/response\.HttpStatusCode == 404[\s\S]{0,900}siteStructureChanged: true/);
assert.match(main,/!MyListingsImport\.IsRetiredOwnedListUrl\(u\)/);
assert.match(main,/page\.VisibleRegistrationNumbers\.Any\(knownIds\.Contains\)/);
console.log('PASS new official management routes; 404 classified as structure change; exact saved ID required to resume');
