using System;
using System.Drawing;
using System.Threading.Tasks;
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
        var inspect = new Button { Text = "현재 화면 확인", Width = 135, Height = 31 };
        var close = new Button { Text = "완료 · 닫기", Width = 115, Height = 31 };
        var address = new Label
        {
            AutoSize = false, Width = 525, Height = 31,
            TextAlign = ContentAlignment.MiddleLeft, ForeColor = Color.DarkSlateGray
        };
        toolbar.Controls.Add(openHome);
        toolbar.Controls.Add(inspect);
        toolbar.Controls.Add(close);
        toolbar.Controls.Add(address);
        var instructions = new Label
        {
            Text = "사이트에서 직접 로그인한 뒤 [마이룸 → 내 구매/판매 등록글]을 열어 보세요. " +
                   "자동등록은 정지 상태이며 이 창에서는 VANTA가 물품을 제출하지 않습니다.",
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
                _web.CoreWebView2?.Navigate("https://www.itemmania.net/");
            inspect.Click += async (_, _) =>
            {
                string result = await SiteLayoutProbe.ReadAsync(_web);
                AppendLog(_system + " 수동 로그인 화면 진단: " + result);
                MessageBox.Show(dialog, result + "\n\n확인 전에는 자동등록을 시작하지 않습니다.",
                    "읽기 전용 화면 확인", MessageBoxButtons.OK, MessageBoxIcon.Information);
            };
            close.Click += (_, _) => dialog.Close();
            dialog.Shown += (_, _) =>
            {
                if (!ItemManiaAccountStore.IsOfficialSite(_web.Source))
                    _web.CoreWebView2?.Navigate("https://www.itemmania.net/");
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
