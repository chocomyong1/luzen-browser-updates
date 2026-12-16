using System;
using System.Drawing;
using System.Threading.Tasks;
using System.Linq;
using System.Text.Json;
using System.Windows.Forms;

namespace LuzenBrowserReplica;

internal sealed partial class AutomationForm
{
    private bool _visibleSiteLoginOpen;

    // Manual recovery is the missing piece after the 2026-12 ItemMania
    // redesign: the normal WebView is intentionally hidden, so even a real
    // CAPTCHA/new sign-in form cannot be completed by the account owner.
    // Reparent the SAME WebView2 instance, keeping A/B/C profiles, cookies
    // and network routes separate. No credential copy/export occurs.
    public async Task OpenVisibleSiteLoginAsync()
    {
        if (_visibleSiteLoginOpen) return;
        if (_schedulerRunning) PauseScheduler();
        if (_busy || _myListingsImportRunning || _pendingMyListingsImport ||
            _sitePriceBatchRunning || _submissionVerificationPending ||
            _loginRecoveryRecheckRunning || _bConnectionRecheckRunning ||
            _ownedListRecoveryRecheckRunning || _ownedListRecoveryRun is not null)
        {
            MessageBox.Show(this,
                "등록/조회 작업이 아직 끝나지 않았습니다. 작업을 일시정지한 뒤 다시 열어 주세요." +
                "\n미확정 등록 결과는 유지되며 자동 재제출하지 않습니다.",
                "사이트 로그인 화면", MessageBoxButtons.OK, MessageBoxIcon.Information);
            return;
        }

        try
        {
            await _web.EnsureCoreWebView2Async(await ItemManiaWebViewProfile.GetAsync(_system));
        }
        catch (Exception ex)
        {
            AppendLog("사이트 로그인 화면 초기화 실패: " + ex.GetType().Name);
            MessageBox.Show(this, "사이트 브라우저를 시작하지 못했습니다: " + ex.GetType().Name,
                "사이트 로그인 화면");
            return;
        }
        if (_web.CoreWebView2 is null) return;
        var originalParent = _web.Parent;
        var originalBounds = _web.Bounds;
        var originalDock = _web.Dock;
        _visibleSiteLoginOpen = true;
        if (_autoLogin is not null) _autoLogin.ManualSessionControl = true;
        using var dialog = new Form
        {
            Text = "VANTA " + _system + " · 아이템매니아 직접 로그인",
            StartPosition = FormStartPosition.CenterScreen,
            Size = new Size(1180, 830),
            MinimumSize = new Size(780, 540),
            BackColor = Color.White
        };
        var toolbar = new FlowLayoutPanel
        {
            Dock = DockStyle.Top, Height = 45, WrapContents = false,
            Padding = new Padding(6), BackColor = Color.FromArgb(239, 243, 248)
        };
        var openHome = new Button { Text = "공식 사이트 열기", Width = 145, Height = 31 };
        var inspect = new Button { Text = "현재 화면 확인", Width = 115, Height = 31 };
        var saveBuy = new Button { Text = "내 구매글 위치 저장", Width = 155, Height = 31 };
        var saveSell = new Button { Text = "내 판매글 위치 저장", Width = 155, Height = 31 };
        var close = new Button { Text = "완료 · 닫기", Width = 115, Height = 31 };
        var address = new Label
        {
            AutoSize = false, Width = 340, Height = 31,
            TextAlign = ContentAlignment.MiddleLeft, ForeColor = Color.DarkSlateGray
        };
        toolbar.Controls.Add(openHome);
        toolbar.Controls.Add(inspect);
        toolbar.Controls.Add(saveBuy);
        toolbar.Controls.Add(saveSell);
        toolbar.Controls.Add(close);
        toolbar.Controls.Add(address);
        var instructions = new Label
        {
            Text = "공식 사이트에서 실제 내 구매/판매 등록글 목록으로 이동한 다음 해당 [위치 저장]을 누르세요. " +
                   "VANTA는 등록번호가 확인된 화면만 기억하며, 보안 경고가 표시되면 진행하지 마세요.",
            Dock = DockStyle.Top, Height = 42, Padding = new Padding(9, 7, 0, 0),
            BackColor = Color.FromArgb(246, 248, 251)
        };
        var host = new Panel { Dock = DockStyle.Fill };
        dialog.Controls.Add(host);
        dialog.Controls.Add(instructions);
        dialog.Controls.Add(toolbar);

        void ShowCurrentPath()
        {
            address.Text = "현재 화면: " + MyListingsImport.SafeOfficialPath(_web.Source?.AbsoluteUri);
        }
        void RestoreBrowser()
        {
            if (_web.Parent != originalParent)
            {
                _web.Parent?.Controls.Remove(_web);
                _web.Dock = originalDock;
                _web.Bounds = originalBounds;
                if (originalParent is not null) originalParent.Controls.Add(_web);
            }
            _web.Visible = true;
            if (_autoLogin is not null) _autoLogin.ManualSessionControl = false;
            _visibleSiteLoginOpen = false;
        }
        EventHandler<Microsoft.Web.WebView2.Core.CoreWebView2NavigationCompletedEventArgs>? navigation = null;
        navigation = (_, _) => ShowCurrentPath();
        try
        {
            _web.Parent?.Controls.Remove(_web);
            host.Controls.Add(_web);
            _web.Dock = DockStyle.Fill;
            _web.Visible = true;
            _web.NavigationCompleted += navigation;
            openHome.Click += (_, _) =>
                _web.CoreWebView2?.Navigate("https://www.itemmania.com/");
            inspect.Click += async (_, _) =>
            {
                string result = await SiteLayoutProbe.ReadAsync(_web);
                AppendLog(_system + " 수동 로그인 화면 진단: " + result);
                MessageBox.Show(dialog, result + "\n\n확인 전에는 자동등록을 시작하지 않습니다.",
                    "읽기 전용 화면 확인", MessageBoxButtons.OK, MessageBoxIcon.Information);
            };
            async Task CaptureManagedLocationAsync(bool selling)
            {
                if (_web.CoreWebView2 is null ||
                    !ItemManiaAccountStore.IsOfficialSite(_web.Source))
                {
                    MessageBox.Show(dialog, "공식 아이템매니아 화면을 먼저 여세요.",
                        "관리목록 위치 확인");
                    return;
                }
                var numbers = _jobs.Where(job =>
                    ListingIdentity.HasNumber(job.ListingNumber) &&
                    (job.ImportedFromSite || job.InitialCompleted) &&
                    (job.OriginalTradeSide == (selling ? "판매" : "구매") ||
                     string.IsNullOrWhiteSpace(job.OriginalTradeSide)))
                    .Select(job => job.ListingNumber)
                    .Distinct(StringComparer.Ordinal).Take(150).ToArray();
                if (numbers.Length == 0)
                {
                    MessageBox.Show(dialog, "이 시스템에 확인된 기존 등록번호가 없어 관리목록을 검증할 수 없습니다.",
                        "관리목록 위치 확인");
                    return;
                }
                // This script is READ-ONLY and sends only a boolean/count
                // back. No listing titles, secrets, HTML or cookies leave
                // the same-profile browser.
                string javascript = @"((known) => {
                  const official=()=>location.protocol==='https:' &&
                    /(^|\.)itemmania\.(com|net)$/i.test(location.hostname);
                  if(!official())return {ok:false,why:'공식 사이트가 아님',matches:0};
                  const docs=[document],seen=new Set(docs);
                  for(let i=0;i<docs.length&&i<6;i++)
                    for(const f of docs[i].querySelectorAll('iframe,frame')){
                      try {const d=f.contentDocument;
                        if(d && !seen.has(d) && /(^|\.)itemmania\.(com|net)$/i.test(
                          new URL(d.location.href).hostname)){seen.add(d);docs.push(d)}
                      }catch{}
                    }
                  const text=docs.map(d=>String(d.body?.innerText||'').slice(0,350000)).join(' ');
                  if(/페이지를 찾을 수 없습니다|주소가 변경 혹은 삭제|page not found|404 not found/i.test(text))
                    return {ok:false,why:'삭제된 주소(404)',matches:0};
                  if(docs.some(d=>[...d.querySelectorAll('input[type=password]')]
                      .some(x=>x.getClientRects().length)))
                    return {ok:false,why:'로그인 화면',matches:0};
                  const rows=docs.flatMap(d=>[...d.querySelectorAll(
                    'tr,li,article,[data-tid],[data-listing-id],[data-goods-id],[data-trade-id]')]);
                  const numbers=known.filter(id=>{
                    const re=new RegExp('(?:^|\\D)'+id+'(?!\\d)');
                    return rows.some(row=>
                      re.test(String(row.innerText||row.textContent||'').slice(0,3500)) ||
                      [...row.querySelectorAll('[data-tid],[data-listing-id],[data-goods-id],a[href]')]
                        .some(node=>re.test(String(node.getAttribute('href')||
                          node.getAttribute('data-tid')||
                          node.getAttribute('data-listing-id')||
                          node.getAttribute('data-goods-id')||''))));
                  });
                  const managed=/(my|mypage|myroom|manage|registered|register|history|account|trade|transaction|purchase|sale|listing)/i.test(location.pathname);
                  return {ok:numbers.length>0 && managed,why:numbers.length===0?
                    '내 등록번호가 이 화면에서 확인되지 않음':!managed?
                    '관리목록 경로임을 확인할 수 없음':'',matches:numbers.length};
                })(" + JsonSerializer.Serialize(numbers) + ")";
                try
                {
                    string raw = await _web.CoreWebView2.ExecuteScriptAsync(javascript);
                    using var json = JsonDocument.Parse(raw);
                    var root = json.RootElement;
                    bool ok = root.GetProperty("ok").GetBoolean();
                    string reason = root.TryGetProperty("why", out var why) ? why.GetString() ?? "" : "";
                    int matched = root.GetProperty("matches").GetInt32();
                    if (!ok)
                    {
                        MessageBox.Show(dialog, "이 화면은 아직 저장하지 않았습니다. " + reason +
                            "\\n사이트 메뉴에서 실제 내 등록글 목록을 열어 주세요.",
                            "관리목록 위치 확인", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                        return;
                    }
                    if (!SiteOwnedRoutes.SaveVerified(_web.Source!.AbsoluteUri, selling, out reason))
                    {
                        MessageBox.Show(dialog, reason, "관리목록 위치 확인");
                        return;
                    }
                    AppendLog($"{_system} 개편된 {(selling ? "판매" : "구매")} 관리목록 확인 · " +
                        $"본인 등록번호 {matched}건 일치 · " +
                        MyListingsImport.SafeOfficialPath(_web.Source.AbsoluteUri) +
                        " · 읽기 전용 경로 저장");
                    MessageBox.Show(dialog,
                        "확인된 내 등록번호 " + matched + "건을 근거로 새 관리목록 주소를 저장했습니다." +
                        "\\n창을 닫은 뒤 [내 등록글 불러오기]에서 실제 물품·가격을 검증하세요." +
                        "\\n자동등록은 아직 일시정지 상태입니다.",
                        "관리목록 위치 저장 완료", MessageBoxButtons.OK, MessageBoxIcon.Information);
                }
                catch (Exception ex)
                {
                    AppendLog("관리목록 경로 검증 실패: " + ex.GetType().Name);
                    MessageBox.Show(dialog, "현재 화면의 등록번호를 검증하지 못했습니다.",
                        "관리목록 위치 확인");
                }
            }
            saveBuy.Click += async (_, _) => await CaptureManagedLocationAsync(false);
            saveSell.Click += async (_, _) => await CaptureManagedLocationAsync(true);
            close.Click += (_, _) => dialog.Close();
            dialog.Shown += (_, _) =>
            {
                // Do not strand the user on the retired 404 OWN-list page,
                // or on the .net HTTPS certificate warning from v22.3.74.
                var current = _web.Source;
                bool safeExistingPage = ItemManiaAccountStore.IsOfficialSite(current) &&
                    current is not null &&
                    (current.Host.Equals("www.itemmania.com", StringComparison.OrdinalIgnoreCase) ||
                     current.Host.Equals("itemmania.com", StringComparison.OrdinalIgnoreCase)) &&
                    !current.AbsolutePath.EndsWith("/buy_regist.html", StringComparison.OrdinalIgnoreCase) &&
                    !current.AbsolutePath.EndsWith("/sell_regist.html", StringComparison.OrdinalIgnoreCase);
                if (!safeExistingPage)
                    _web.CoreWebView2?.Navigate("https://www.itemmania.com/");
                ShowCurrentPath();
            };
            dialog.ShowDialog();
            AppendLog(_system + " 직접 로그인 창 종료 · 자동등록은 일시정지 유지. " +
                "본인 등록글을 사이트에서 확인한 뒤 읽기 전용 검증 필요.");
        }
        finally
        {
            if (navigation is not null) _web.NavigationCompleted -= navigation;
            RestoreBrowser();
        }
    }
}
