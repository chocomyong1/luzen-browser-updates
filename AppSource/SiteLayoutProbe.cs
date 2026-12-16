using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.WinForms;

namespace LuzenBrowserReplica;

// Read-only diagnostics from the SAME signed-in WebView2 profile used by the
// automator. Never copy HTML, passwords, cookies, listing IDs, account IDs,
// full URLs, query parameters, or the contents of a purchased/sold listing.
internal static class SiteLayoutProbe
{
    private sealed class Probe
    {
        public string Path { get; set; } = "";
        public bool PasswordForm { get; set; }
        public bool LoginLink { get; set; }
        public bool LogoutLink { get; set; }
        public int Tables { get; set; }
        public int Rows { get; set; }
        public int IdBoundRows { get; set; }
        public int RepostControls { get; set; }
        public int RegisteredLinks { get; set; }
        public int NumberTextMatches { get; set; }
        public List<string> CardShape { get; set; } = new();
        public List<string> MenuPaths { get; set; } = new();
    }

    public const string Script = """
        (() => {
          const official=u=>{try{
            const x=new URL(u,location.href);
            return x.protocol==='https:' &&
              (x.hostname==='itemmania.com'||x.hostname.endsWith('.itemmania.com')||
               x.hostname==='itemmania.net'||x.hostname.endsWith('.itemmania.net'));
          }catch{return false}};
          if(!official(location.href))return null;
          const safe=u=>{try{
            const x=new URL(u,location.href);
            if(!official(x.href))return '';
            return (x.hostname+x.pathname).slice(0,180)
              .replace(/[0-9]{8,}/g,':number')
              .replace(/[A-Za-z0-9_-]{28,}/g,':token');
          }catch{return ''}};
          const visible=e=>{try{return !!e.getClientRects().length&&!e.disabled}catch{return false}};
          const docs=[document],seen=new Set(docs);
          for(let i=0;i<docs.length&&i<5;i++)
            for(const frame of docs[i].querySelectorAll('iframe,frame')){
              try{
                const d=frame.contentDocument;
                if(visible(frame)&&d&&official(d.location.href)&&!seen.has(d)){
                  seen.add(d);docs.push(d);
                }
              }catch{}
            }
          const controls=docs.flatMap(d=>[...d.querySelectorAll('a,button,input[type="submit"]')]
            .filter(visible));
          const text=e=>String(e.textContent||e.value||'').trim().replace(/\s+/g,' ');
          const loginLink=controls.some(e=>/^(로그인|log\s*in|login|sign\s*in)$/i.test(text(e)));
          const logoutLink=controls.some(e=>/^(로그아웃|log\s*out|logout|sign\s*out)$/i.test(text(e)));
          const passwordForm=docs.some(d=>[...d.querySelectorAll('input[type="password"]')]
            .some(visible));
          const links=docs.flatMap(d=>[...d.querySelectorAll('a[href]')].filter(visible));
          const menuPaths=[...new Set(links.filter(e=>
            /(?:관리|등록물품|구매물품|판매물품|내\s*물품|거래현황)/i.test(text(e))
            || /myroom|manage|mylist|registration/i.test(e.getAttribute('href')||''))
            .map(e=>safe(e.getAttribute('href'))).filter(Boolean))].slice(0,8);
          const rows=docs.flatMap(d=>[...d.querySelectorAll('tr,li[data-tid],article[data-tid], [data-listing-id]')]);
          const registeredLink=e=>{
            try{const u=new URL(e.getAttribute('href'),location.href);
              return official(u.href)&&/^\/myroom\/(buy|sell)\/registered\/\d{8,20}\/?$/i.test(u.pathname);
            }catch{return false}};
          const repostSelector='[data-desc="재등록"],[class*="reregist"],button[aria-label*="재등록"]';
          const reposts=docs.flatMap(d=>[...d.querySelectorAll(repostSelector)]).filter(visible);
          const first=reposts[0],cardShape=[];
          // Only tag names and numeric counts; no raw text, class names,
          // actual registration IDs, DOM attributes or account information.
          for(let e=first,depth=0;e&&depth<7;e=e.parentElement,depth++){
            if(/^(BODY|HTML)$/i.test(e.tagName))break;
            const details=[...e.querySelectorAll('a[href]')].filter(registeredLink).length;
            const idText=(String(e.innerText||'').match(/\b\d{16}\b/g)||[]).length;
            cardShape.push(e.tagName+':link='+details+',num='+idText+',repost='+e.querySelectorAll(repostSelector).length);
          }
          return {path:safe(location.href),passwordForm,loginLink,logoutLink,
            registeredLinks:links.filter(registeredLink).length,
            numberTextMatches:docs.reduce((n,d)=>n+(String(d.body?.innerText||'').match(/\b\d{16}\b/g)||[]).length,0),
            cardShape,
            tables:docs.reduce((n,d)=>n+d.querySelectorAll('table').length,0),
            rows:rows.length,
            idBoundRows:rows.filter(row=>row.hasAttribute?.('data-tid')||
              row.hasAttribute?.('data-listing-id')||
              row.querySelector?.('[data-tid],[data-listing-id]')).length,
            repostControls:docs.reduce((n,d)=>n+d.querySelectorAll(
              '[data-desc="재등록"],[class*="reregist"],button[aria-label*="재등록"]').length,0),
            menuPaths};
        })()
        """;

    public static async Task<string> ReadAsync(WebView2 browser)
    {
        try
        {
            if (browser.IsDisposed || browser.CoreWebView2 is null)
                return "읽기 전용 진단: 브라우저 준비되지 않음";
            string json = await browser.CoreWebView2.ExecuteScriptAsync(Script);
            var data = JsonSerializer.Deserialize<Probe>(json, new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true
            });
            if (data is null || string.IsNullOrWhiteSpace(data.Path))
                return "읽기 전용 진단: 공식 사이트 화면 확인 불가";
            // Restrict to counts and sanitized paths. Never display raw DOM.
            var menu = (data.MenuPaths ?? new List<string>())
                .Where(x => x.Length <= 180).Take(6).ToArray();
            return $"화면 {data.Path} · 로그인폼 {(data.PasswordForm ? 1 : 0)} " +
                $"· 로그인 링크 {(data.LoginLink ? 1 : 0)} · 로그아웃 링크 {(data.LogoutLink ? 1 : 0)} " +
                $"· 표 {Math.Min(data.Tables, 999)} · 행 {Math.Min(data.Rows, 9999)} " +
                $"· 등록번호 속성 행 {Math.Min(data.IdBoundRows, 9999)} " +
                $"· 재등록 컨트롤 {Math.Min(data.RepostControls, 9999)} " +
                $"· 상세 등록번호 링크 {Math.Min(data.RegisteredLinks, 9999)} · 화면 번호형 텍스트 {Math.Min(data.NumberTextMatches, 9999)} " +
                $"· 카드 구조 [{string.Join(" / ", data.CardShape.Take(7))}] " +
                $"· 공식 관리 메뉴 경로 [{string.Join(" / ", menu)}] · 계정/등록번호/비밀번호 미수집";
        }
        catch (Exception ex)
        {
            return "읽기 전용 화면 진단 실패: " + ex.GetType().Name;
        }
    }
}

