'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..','AppSource');
const load=p=>fs.readFileSync(path.join(root,p),'utf8');
const extract=load('MyListingsImport.cs');
const nav=load('AutomationForm.MyListings.cs');
const runner=load('AutomationForm.cs');
const incidents=load('AutomationForm.HourlyQuota.cs');
const indicator=load('AutomationForm.SplitStatus.cs');
const anchor='public const string ExtractPageScript = """';
const i=extract.indexOf(anchor);
assert(i>=0,'page extractor script missing');
const j=extract.indexOf('""";',i+anchor.length);
assert(j>i,'extractor script boundary missing');
const script=extract.slice(i+anchor.length,j).trim();
function examine(raw,{visiblePassword=false,hiddenLoginFrame=false,signedOutNav=false}={}){
  const url=new URL(raw);
  const password={getClientRects:()=>[{}],disabled:false};
  const button={getClientRects:()=>[{}],textContent:'로그인',value:'로그인'};
  const child={
    querySelectorAll:(q)=>q==='input[type="password"]'?[password]:
      q==='button,input[type="submit"]'?[button]:[],
    location:{href:'https://www.itemmania.com/member/login',pathname:'/member/login'}
  };
  const frame={getClientRects:()=>[],contentDocument:child};
  const loginNav={getClientRects:()=>[{}],disabled:false,textContent:'로그인'};
  const doc={
    querySelectorAll:(q)=>q==='iframe,frame'?(hiddenLoginFrame?[frame]:[]):
      q==='input[type="password"]'?(visiblePassword?[password]:[]):
      q==='button,input[type="submit"]'?(visiblePassword?[button]:[]):
      q==='a,button'?(signedOutNav?[loginNav]:[]):[]
  };
  const ctx={location:{href:url.href,pathname:url.pathname},document:doc,URL};
  return vm.runInNewContext(script,ctx,{timeout:2000});
}
const changed=examine('https://www.itemmania.com/myroom/buy/managed-v2?auth=private');
assert.equal(changed.loginRequired,false,'new official MyRoom route is not a logout');
assert.match(changed.error,/경로가 변경/);
assert.equal(examine('https://www.itemmania.com/main/main.html').loginRequired,false);
assert.equal(examine('https://www.itemmania.com/main/main.html',{signedOutNav:true}).loginRequired,true,
  'An official homepage exposing only 로그인 should not be marked as site structure drift');
assert.equal(examine('https://www.itemmania.com/myroom/buy/managed-v2',{signedOutNav:true}).loginRequired,false,
  'A logged-in SPA management page with generic navigation is not necessarily signed out');
assert.equal(examine('https://www.itemmania.com/main/main.html',{hiddenLoginFrame:true}).loginRequired,false);
assert.equal(examine('https://www.itemmania.com/main/main.html',{visiblePassword:true}).loginRequired,true);
assert.equal(examine('https://www.itemmania.com/member/login_form').loginRequired,true);
assert.equal(examine('https://itemmania.com.evil.example/member/login').loginRequired,false);
assert.equal(examine('https://www.itemmania.net/myroom/buy/managed-v2?state=private').loginRequired,false);
assert.equal(examine('https://itemmania.net.evil.example/member/login').loginRequired,false);
// Never substitute an unverified replacement URL or bypass exact-ID checks.
assert.match(extract,/public static string SafeOfficialPath/);
assert.match(extract,/return uri.Host \+ uri.AbsolutePath/);
assert.match(nav,/sawSiteStructureMismatch = true/);
assert.match(nav,/actualLogin = MyListingsImport.DecodePage\(raw\).LoginRequired/);
assert.match(nav,/siteStructureChanged: true/);
assert.match(runner,/catch \(OwnedListConnectivityPendingException ex\) when \(ex.SiteStructureChanged/);
assert.match(runner,/if \(ex.SiteStructureChanged\) _siteStructureSuspected = true/);
assert.match(runner,/IsUnexpectedOwnedListPageError\(row\)/);
assert.match(runner,/SafeOfficialPath\(page.PageUrl\)/);
assert.doesNotMatch(incidents,/repeatedOwnListFailure/);
assert.match(incidents,/_siteStructureSuspected = false;/);
assert.match(indicator,/사이트 관리목록 구조 확인 필요/);
assert.doesNotMatch(nav,/if \(sawSiteStructureMismatch\)[\s\S]*?\.click\(/);
console.log('PASS official changed route != login; actual visible first-party auth requires login; no site-change submit/relaunch');
