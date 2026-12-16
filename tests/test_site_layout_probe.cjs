'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..','AppSource');
const probe=fs.readFileSync(path.join(root,'SiteLayoutProbe.cs'),'utf8');
const nav=fs.readFileSync(path.join(root,'AutomationForm.MyListings.cs'),'utf8');
const match=probe.match(/public const string Script = """\s*\n([\s\S]*?)\n\s*""";/);
assert(match,'Read-only site diagnostic script missing');
const js=match[1];
function scan(url){
  const link={
    getClientRects:()=>[{}],disabled:false,textContent:'구매물품 관리',
    getAttribute:name=>name==='href'?
      '/myroom/buy/manage-v2?userSecret=DO_NOT_LEAK':null
  };
  const login={
    getClientRects:()=>[{}],disabled:false,textContent:'로그인',
    getAttribute:()=>null
  };
  const doc={
    querySelectorAll:q=>
      q==='iframe,frame'?[]:
      q==='a,button,input[type="submit"]'?[login,link]:
      q==='a[href]'?[link]:
      q==='input[type="password"]'?[]:
      q==='table'?[]:
      q==='tr,li[data-tid],article[data-tid], [data-listing-id]'?[]:[],
  };
  return vm.runInNewContext(js,{document:doc,location:{href:url},URL},{timeout:3000});
}
const a=scan('https://www.itemmania.com/main/main.html?session=DO_NOT_LEAK');
assert(a,'official root gives an actionable diagnostic');
assert.equal(a.loginLink,true);
assert.equal(a.logoutLink,false);
assert.equal(a.passwordForm,false);
assert.equal(a.tables,0);
assert.equal(a.rows,0);
assert(a.menuPaths.some(x=>x.includes('/myroom/buy/manage-v2')));
assert(!JSON.stringify(a).includes('DO_NOT_LEAK'),'full URL and query secrets must never leave WebView');
assert.equal(scan('https://www.itemmania.com.evil.test/home'),null,'foreign-domain DOM is never inspected');
assert.match(nav,/await SiteLayoutProbe\.ReadAsync\(_web\)/);
assert.match(probe,/계정\/등록번호\/비밀번호 미수집/);
assert.doesNotMatch(probe,/cookie|localStorage|document\.body\.innerText/i);
console.log('PASS sanitized in-profile MyRoom path/login/DOM diagnostics without private tokens or auto submissions');
