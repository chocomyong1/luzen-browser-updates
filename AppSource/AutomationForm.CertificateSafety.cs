using System;
using Microsoft.Web.WebView2.Core;

namespace LuzenBrowserReplica;

internal sealed partial class AutomationForm
{
    // A certificate interstitial is not a login screen. A/C/B must not
    // transmit credentials or submit listings to an unverified connection.
    private bool _officialCertificateFailed;

    private void InstallSiteCertificateGuard()
    {
        if (_web.CoreWebView2 is null) return;
        _web.CoreWebView2.ServerCertificateErrorDetected += (_, e) =>
        {
            // The WebView must never bypass Chromium certificate verification.
            e.Action = CoreWebView2ServerCertificateErrorAction.Cancel;
            if (!MyListingsImport.IsOfficialUrl(e.RequestUri)) return;
            _officialCertificateFailed = true;
            AppendLog($"{_system} 사이트 HTTPS 인증서 오류 · " +
                MyListingsImport.SafeOfficialPath(e.RequestUri) +
                " · 보안 예외 차단, 등록 중지 · 다른 공식 주소로 정상 접속해야 합니다.");
            if (_schedulerRunning) PauseScheduler();
        };
        _web.NavigationCompleted += (_, e) =>
        {
            // Clear ONLY after a valid HTTPS navigation succeeded on the
            // stable .com homepage; a failed .net certificate cannot clear it.
            Uri? current = _web.Source;
            if (e.IsSuccess && current is not null &&
                current.Scheme == Uri.UriSchemeHttps &&
                (current.Host.Equals("www.itemmania.com", StringComparison.OrdinalIgnoreCase) ||
                 current.Host.Equals("itemmania.com", StringComparison.OrdinalIgnoreCase)))
                _officialCertificateFailed = false;
        };
    }
}
