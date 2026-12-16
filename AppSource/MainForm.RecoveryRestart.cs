using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using System.Windows.Forms;

namespace LuzenBrowserReplica;

internal sealed partial class MainForm
{
    private string? _recoveryResumeTargets;
    private readonly System.Windows.Forms.Timer _recoveryRestartTimer = new() { Interval = 1000 };
    private bool _recoveryRestartRequested;
    private string _recoveryRestartTargets = "";
    private DateTime _recoveryRestartDeadlineUtc;

    private void InitializeRecoveryRestart()
    {
        // Only settled explicit A/B login failures (or a proven browser hang)
        // produce this event; generic site layout errors are excluded.
        // Ambiguous submit results are deliberately NOT a trigger.
        _moduleA.PersistentLoginRecoveryFailed += () => OnPersistentLoginRecoveryFailed("A");
        _moduleB.PersistentLoginRecoveryFailed += () => OnPersistentLoginRecoveryFailed("B");
        _recoveryRestartTimer.Tick += (_, _) => FinishRecoveryRestartIfSafe();
        FormClosing += (_, _) => _recoveryRestartTimer.Stop();
    }

    private void OnPersistentLoginRecoveryFailed(string system)
    {
        if (_recoveryRestartRequested || IsDisposed || Disposing || _installingUpdate || _bootCancelledByUser ||
            !(system == "A" ? _moduleA.IsAutomationRunning : _moduleB.IsAutomationRunning)) return;

        if (!RecoveryRelaunch.TryReserve(out string limited))
        {
            _status.Text = $"  {system} 로그인 복구 지연 · " + limited;
            return;
        }

        // Capture exactly the running systems before stopping new work.
        // C is never turned on merely because A/B were running.
        _recoveryRestartTargets =
            (_moduleA.IsAutomationRunning ? "A" : "") +
            (_moduleB.IsAutomationRunning ? "B" : "") +
            (_moduleC.IsAutomationRunning ? "C" : "");

        if (!RecoveryRelaunch.IsValidRecoveryTargets(_recoveryRestartTargets)) return;
        _recoveryRestartRequested = true;
        _recoveryRestartDeadlineUtc = DateTime.UtcNow.AddMinutes(3);
        _status.Text = $"  {system} 로그인 복구 반복 실패 · 작업 저장 후 VANTA 안전 재실행";
        // Pause, rather than Stop: DO NOT cancel a submitted registration or
        // its independent readback. Each module's own finally block persists
        // RequiresReview for a result that remains ambiguous.
        if (_moduleA.IsAutomationRunning) _moduleA.PauseAutomationFromHeader();
        if (_moduleB.IsAutomationRunning) _moduleB.PauseAutomationFromHeader();
        if (_moduleC.IsAutomationRunning) _moduleC.PauseAutomationFromHeader();
        _updateTimer.Stop(); // Avoid competing with a software update.
        _recoveryRestartTimer.Start();
    }

    private void FinishRecoveryRestartIfSafe()
    {
        if (!_recoveryRestartRequested || IsDisposed || Disposing || _installingUpdate) return;
        if (_bootCancelledByUser)
        {
            _recoveryRestartRequested = false;
            _recoveryRestartTimer.Stop();
            _updateTimer.Start();
            _status.Text = "  사용자가 중지했습니다 · 자동 재실행 취소";
            return;
        }
        // Do NOT close while any system may still be submitting or checking
        // the server's result; async completion must release its WebView first.
        if (_integratedPriceQueueRunning || _checkingUpdate || _checkingProxyConnection ||
            _startingBoth || _bootBRetryChecking ||
            !_moduleA.CanSafelyRestartAfterRecovery ||
            !_moduleB.CanSafelyRestartAfterRecovery ||
            !_moduleC.CanSafelyRestartAfterRecovery)
        {
            if (DateTime.UtcNow >= _recoveryRestartDeadlineUtc)
            {
                _recoveryRestartRequested = false;
                _recoveryRestartTimer.Stop();
                _updateTimer.Start();
                _status.Text = "  자동 재실행 중단 · 진행 중인 작업 확인 필요 (강제 종료하지 않음)";
            }
            return;
        }

        try
        {
            _moduleA.SaveListings();
            _moduleB.SaveListings();
            _moduleC.SaveListings();
        }
        catch (Exception ex)
        {
            _recoveryRestartRequested = false;
            _recoveryRestartTimer.Stop();
            _updateTimer.Start();
            _status.Text = "  자동 재실행 중단 · 물품 보류 상태 저장 실패 (" +
                ex.GetType().Name + ")";
            return;
        }

        if (!RecoveryRelaunch.TryStartHelper(_recoveryRestartTargets, out string reason))
        {
            _recoveryRestartRequested = false;
            _recoveryRestartTimer.Stop();
            _updateTimer.Start();
            _status.Text = "  자동 재실행 중단 · " + reason;
            return;
        }

        _status.Text = "  보류 물품 기록 저장 완료 · VANTA를 종료한 뒤 이전 실행 시스템으로 자동 재시작";
        _recoveryRestartTimer.Stop();
        Close(); // Self-helper only launches the new process AFTER this exits.
    }

    // --recovery-resume is accepted only from a validated local process
    // argument; no website request is sent until the usual account/IP checks.
    private async Task ResumeAfterRecoveryRestartAsync()
    {
        string targets = _recoveryResumeTargets ?? "";
        if (!RecoveryRelaunch.IsValidRecoveryTargets(targets)) return;
        await Task.Delay(TimeSpan.FromSeconds(5));
        if (IsDisposed || Disposing || _installingUpdate || _bootCancelledByUser) return;

        if (targets.Contains('A')) _moduleA.StartAutomationAfterRecovery();

        if (targets.Contains('B'))
        {
            bool bReady = false;
            try { bReady = await EnsureBReadyAsync(silentStartup: true); }
            catch (Exception ex)
            {
                _status.Text = "  B 로그인 복구 후 IP 확인 지연 (" + ex.GetType().Name + ")";
            }
            if (IsDisposed || Disposing || _bootCancelledByUser) return;
            if (bReady) _moduleB.StartAutomationAfterRecovery();
            else ScheduleBootBRetry();
        }

        if (targets.Contains('C'))
        {
            try
            {
                if (!DualSystemNetwork.IsRouteVerified("C"))
                    await DualSystemNetwork.VerifyCRouteAsync();
                if (DualSystemNetwork.IsRouteVerified("C") && !IsDisposed && !Disposing &&
                    !_bootCancelledByUser)
                {
                    if (!_systemCShown)
                    {
                        _moduleC.Show();
                        _moduleC.ShowAutomationView();
                        _systemCShown = true;
                    }
                    _moduleC.StartAutomationAfterRecovery();
                }
            }
            catch (Exception ex)
            {
                _status.Text = "  C 독립 IP 확인 실패 · C 자동등록 미재개 (" + ex.GetType().Name + ")";
            }
        }

        if (!IsDisposed && !Disposing && !_bootCancelledByUser)
            _status.Text = "  VANTA 복구 재실행 · A/B/C 기존 실행 대상만 재개 · 보류 등록번호 유지";
    }

    private bool IsRecoveryResumeTarget(string system) =>
        _recoveryResumeTargets?.Contains(system, StringComparison.Ordinal) == true;
}

