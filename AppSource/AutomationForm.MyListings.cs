using System;
using System.Collections.Generic;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;

namespace LuzenBrowserReplica;

internal enum MyListingsImportPhase { Queued, Running, Completed, Failed, Cancelled }

internal sealed partial class AutomationForm
{
    public event Action<string, MyListingsImportPhase>? MyListingsImportProgress;

    private void ReportMyListingsImport(string status, MyListingsImportPhase phase = MyListingsImportPhase.Running)
        => MyListingsImportProgress?.Invoke(status, phase);

    public void CancelMyListingsImportFromHeader()
    {
        if (_pendingMyListingsImport)
        {
            _pendingMyListingsImport = false;
            AppendLog("사용자 요청으로 대기 중이던 내 등록글 조회를 취소했습니다.");
            ReportMyListingsImport("조회 예약 취소 · 등록 작업은 그대로 유지", MyListingsImportPhase.Cancelled);
            return;
        }
        if (!_myListingsImportRunning) return;
        _myListingsImportCancellation?.Cancel();
        // Only the read-only importer owns the WebView during this phase.
        try { _web.CoreWebView2?.Stop(); } catch { }
        ReportMyListingsImport("조회 취소 중 · 현재 페이지 중단 대기");
    }

    private async Task<bool> CancelImportForManualRunAsync(string purpose = "수동 실행")
    {
        if (!_myListingsImportRunning) return true;
        AppendLog(purpose + ": 진행 중인 읽기 전용 등록글 조회를 취소하고 저장된 물품 목록을 사용합니다.");
        var completion = _myListingsImportCompletion?.Task;
        _myListingsImportCancellation?.Cancel();
        // Stop only the read-only page navigation owned by the importer.
        // Do not interrupt a registration/submission navigation.
        try { _web.CoreWebView2?.Stop(); }
        catch (Exception ex) { AppendLog("등록글 조회 페이지 중단 대기: " + ex.GetType().Name); }
        if (completion is null) return false;
        try { await completion.WaitAsync(TimeSpan.FromSeconds(30)); }
        catch (TimeoutException)
        {
            MessageBox.Show(this, "등록글 조회의 페이지 이동이 아직 끝나지 않았습니다. 잠시 후 다시 실행하세요. 조회 취소는 이미 요청했습니다.", "조회 중단 대기");
            return false;
        }
        if (_busy)
        {
            MessageBox.Show(this, "등록글 조회가 종료되는 중입니다. 잠시 후 다시 실행하세요.", "조회 중단 대기");
            return false;
        }
        return true;
    }

    // This import is read-only. It never invokes a registration or repost action.
    // Imported jobs remain disabled and require explicit review.
    // Requests are idempotent. A running submission owns the shared WebView2, so
    // do not navigate it to the My Room page until that submission finishes.
    // Pausing prevents NEW submissions; an in-flight submission is not interrupted.
    private void DispatchQueuedMyListingsImport()
    {
        if (!_pendingMyListingsImport || _busy || _schedulerRunning ||
            IsDisposed || Disposing || !IsHandleCreated) return;
        _pendingMyListingsImport = false;
        BeginInvoke((MethodInvoker)(() =>
        {
            if (IsDisposed || Disposing) return;
            _ = ImportMyRegisteredListingsAsync();
        }));
    }

    private async Task ImportMyRegisteredListingsAsync()
    {
        if (_myListingsImportRunning)
        {
            AppendLog("내 등록글 조회가 이미 진행 중입니다. 중복 실행하지 않습니다.");
            ReportMyListingsImport("이미 조회 중 · 아래 진행 상태를 확인하세요");
            return;
        }
        // The button is also a safe pause-and-import request.
        if (_schedulerRunning) PauseScheduler();
        if (_busy)
        {
            if (!_pendingMyListingsImport)
            {
                _pendingMyListingsImport = true;
                _state.Text = "목록 조회 예약 (진행 작업 종료 대기)";
                _state.ForeColor = Color.DarkGoldenrod;
                AppendLog("내 등록글 자동 조회 예약: 진행 중인 등록/재등록 작업이 끝나면 자동으로 조회합니다. 다시 누를 필요 없습니다.");
                ReportMyListingsImport("등록 작업 종료 대기 · 끝나면 자동으로 목록 조회", MyListingsImportPhase.Queued);
            }
            else
            {
                AppendLog("내 등록글 자동 조회는 이미 예약되어 있습니다.");
                ReportMyListingsImport("이미 조회 예약됨 · 현재 등록 작업 종료 대기", MyListingsImportPhase.Queued);
            }
            return;
        }
        SaveSelectedJob(false);
        _myListingsImportRunning = true;
        _busy = true;
        var cancellation = new CancellationTokenSource();
        _myListingsImportCancellation = cancellation;
        var completion = new TaskCompletionSource<bool>(TaskCreationOptions.RunContinuationsAsynchronously);
        _myListingsImportCompletion = completion;
        _state.Text = "내 판매·구매 등록글 자동 조회 중";
        _state.ForeColor = Color.DarkBlue;
        ReportMyListingsImport("시작 · 아이템매니아 판매·구매 관리목록 연결 중");
        try
        {
            AppendLog("내 등록글 자동 불러오기 시작: 아이템매니아의 판매·구매 관리 페이지를 직접 조회합니다.");
            var scan = await ReadMyListingsPagesAsync(cancellation.Token);
            ReportMyListingsImport($"목록 {scan.PagesVisited}페이지 확인 · {scan.Records.Count}건 수집 · 상세정보 확인 중");
            await EnrichImportedListingDetailsAsync(scan, cancellation.Token);
            ReportMyListingsImport($"상세 확인 완료 · {scan.Records.Count}건 · 제출 결과 대조 중");
            int reconciled = await ReconcilePendingRepostsAsync(cancellation.Token);
            cancellation.Token.ThrowIfCancellationRequested();
            var records = scan.Records;
            int incomplete = records.Count(r => string.IsNullOrWhiteSpace(r.Game) ||
                string.IsNullOrWhiteSpace(r.Server) || string.IsNullOrWhiteSpace(r.Quantity) ||
                string.IsNullOrWhiteSpace(r.Price));
            if (incomplete > 0)
                AppendLog($"참고: {incomplete}건은 게임·서버·전체수량·가격 중 일부를 사이트에서 표시하지 않습니다. 빈칸을 추측해 채우지 않으며, 내 글의 등록번호·가격이 확인된 경우에도 자동 실행은 꺼 둡니다.");
            if (records.Count == 0)
            {
                var reason = scan.LoginRequired
                    ? "아이템매니아 로그인 세션이 확인되지 않았습니다. '매니아 계정'에서 계정·자동 로그인을 확인한 뒤 다시 눌러주세요."
                    : scan.NavigationFailures > 0
                    ? $"아이템매니아 관리 페이지로 이동하지 못했습니다 ({scan.NavigationFailures}페이지). 내부 브라우저의 로그인 상태와 사이트 접속을 확인한 뒤 다시 시도하세요.\n마지막 이동 오류: {scan.LastNavigationError}"
                    : "아이템매니아 관리 페이지에서 물품 행을 읽지 못했습니다. 사이트 구조가 달라졌거나 현재 계정에 등록글이 없을 수 있습니다.";
                AppendLog("내 등록글 자동 조회 실패: " + reason);
                ReportMyListingsImport("조회 실패 · " + (scan.LoginRequired ? "사이트 로그인 필요" :
                    scan.NavigationFailures > 0 ? "관리 페이지 이동 실패" : "물품 행 확인 불가"), MyListingsImportPhase.Failed);
                MessageBox.Show(this,
                    reason + "\n\n판매·구매 관리 페이지 자동 조회: " + scan.PagesVisited + "페이지" +
                    "\n상세 결과는 아래 실행 로그에서 확인할 수 있습니다." +
                    "\n\nURL을 직접 입력할 필요는 없습니다. 물품을 새로 등록하거나 재등록하지 않았습니다.",
                    "내 등록글 자동 조회", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                return;
            }
            var account = ItemManiaAccountStore.Load(_system);
            var plan = MyListingsImport.Prepare(records, _jobs, _defaultSubId, account.UserId);
            var stale = MyListingsImport.FindStaleImportedJobs(records, _jobs, account.UserId,
                scan.CompletedAllPages && !scan.LoginRequired && scan.NavigationFailures == 0,
                scan.VerifiedTradeSides);
            if (stale.Count > 0)
                AppendLog($"사이트에 없는 기존 등록번호 {stale.Count}건 정리 후보 확인 (아직 삭제하지 않음)");
            var priceChanges = plan.Updates.Where(u => u.UpdateVerifiedPrice).ToList();
            string selectedNumber = _selected?.ListingNumber ?? "";
            var checkedPrices = plan.PriceObservations
                .OrderByDescending(p => p.ListingNumber == selectedNumber)
                .ThenByDescending(p => (p.SavedPrice ?? "").Replace(",", "", StringComparison.Ordinal) !=
                    (p.SitePrice ?? "").Replace(",", "", StringComparison.Ordinal))
                .Take(7).ToList();
            string observedPrices = string.Join("\n", checkedPrices.Select(p =>
                $"  {p.Server} · {p.ListingNumber} : 저장 {p.SavedPrice}원 / 사이트 " +
                $"{(string.IsNullOrWhiteSpace(p.SitePrice) ? "가격 미확인" : p.SitePrice + "원")} ({p.Note})"));
            if (plan.PriceObservations.Count > checkedPrices.Count)
                observedPrices += $"\n  외 {plan.PriceObservations.Count - checkedPrices.Count}건";
            string observedSection = plan.PriceObservations.Count > 0
                ? $"\n\n기존 글 사이트 가격 비교 (선택 글 우선, {plan.PriceObservations.Count}건 중 일부):\n" + observedPrices
                : "\n\n기존 등록번호와 일치하여 가격을 비교한 글이 없습니다.";
            if (plan.NewJobs.Count == 0 && plan.Updates.Count == 0 && stale.Count == 0)
            {
                ReportMyListingsImport($"조회 완료 · {records.Count}건 확인 · 추가/변경 없음", MyListingsImportPhase.Completed);
                MessageBox.Show(this,
                    $"판매·구매 등록글 {records.Count}건 확인\n" +
                    $"이미 목록에 있음: {plan.Duplicates}건 / 정보 부족: {plan.Invalid}건\n\n" +
                    $"추가하거나 보완할 물품이 없습니다. 제출 결과 자동 확인: {reconciled}건\n" +
                    "사이트에서 확인되지 않은 값은 빈칸으로 유지됩니다. 기존 글의 일정이나 제출 보류 상태는 변경하지 않았습니다." +
                    (!scan.CompletedAllPages ? "\n일부 관리 페이지를 확인하지 못해 삭제된 글 정리는 수행하지 않았습니다." : "") +
                    observedSection,
                    "내 등록글 자동 조회");
                return;
            }
            string pricePreview = string.Join("\n", priceChanges.Take(6).Select(u =>
                $"  {u.Target.Server} · {u.Target.ListingNumber}: {u.Target.Price}원 → {u.Price}원"));
            if (priceChanges.Count > 6) pricePreview += $"\n  외 {priceChanges.Count - 6}건";
            string stalePreview = string.Join("\n", stale.Take(10).Select(j =>
                $"  {j.OriginalTradeSide} · {j.Server} · {j.ListingNumber} · {j.Title}"));
            if (stale.Count > 10) stalePreview += $"\n  외 {stale.Count - 10}건";
            string confirm = $"판매·구매 등록글 {records.Count}건 확인 ({scan.PagesVisited}페이지 검사)\n\n" +
                $"새로 가져오기: {plan.NewJobs.Count}건 / 기존 정보 보완·갱신: {plan.Updates.Count}건\n" +
                $"사이트에 없는 예전 등록번호 정리: {stale.Count}건\n" +
                $"사이트 가격으로 갱신: {priceChanges.Count}건\n" +
                $"이미 목록에 있음: {plan.Duplicates}건\n" +
                $"정보 부족: {plan.Invalid}건 / 일부 정보 미표시: {incomplete}건\n" +
                $"개별 상세 URL 없는 글: {plan.WithoutUrl}건 (관리 목록에서 대상 행 확인 후 재등록 시도)\n\n" +
                (priceChanges.Count > 0 ? "가격 변경 미리보기:\n" + pricePreview + "\n\n" : "") +
                (stale.Count > 0 ? "프로그램 목록에서 제거할 예전 글:\n" + stalePreview + "\n\n" +
                    "제거 전 별도의 JSON 복구 파일을 저장합니다. 실제 사이트 글은 삭제하지 않습니다.\n\n" : "") +
                (!scan.CompletedAllPages ? "일부 페이지 조회가 불완전해 예전 글 정리는 보류합니다.\n\n" : "") +
                (plan.PriceObservations.Count > 0 ? "기존 글 사이트 가격 비교:\n" + observedPrices + "\n\n" : "") +
                "새로 가져온 글은 '기존 글 재등록' 대상으로 저장하며 자동실행은 꺼 둡니다.\n" +
                "등록번호·계정·거래 방향이 일치하는 기존 글은 사이트 가격과 표시 제목을 확인합니다.\n" +
                "사이트 제목이 달라도 저장된 원래 제목은 덮어쓰지 않고 목록에 함께 표시합니다.\n" +
                "기존 글의 자동 실행 여부·시간 설정은 유지됩니다.\n" +
                "등록번호·상세 URL·가격이 확인된 글은 불필요한 '확인 필요' 표시를 제거합니다.\n" +
                "사이트에서 확인되지 않은 글과 제출 결과가 불분명한 글의 보류는 유지합니다.\n" +
                "불러오기만으로 사이트에 등록 또는 재등록하지 않습니다.\n\n위 변경을 프로그램 목록에 반영할까요?";
            ReportMyListingsImport($"{records.Count}건 확인 · 추가 {plan.NewJobs.Count} / 갱신 {plan.Updates.Count} · 적용 여부 확인 대기");
            if (MessageBox.Show(this, confirm, "기존 등록글 가져오기", MessageBoxButtons.YesNo,
                MessageBoxIcon.Question) != DialogResult.Yes)
            {
                ReportMyListingsImport("조회 완료 · 사용자 선택으로 변경하지 않음", MyListingsImportPhase.Completed);
                return;
            }
            cancellation.Token.ThrowIfCancellationRequested();
            string backupPath = stale.Count > 0 ? BackupStaleImportedJobs(account.UserId, stale) : "";
            foreach (var update in plan.Updates) update.Apply();
            foreach (var item in plan.NewJobs) _jobs.Add(item);
            var removedIds = new HashSet<string>(stale.Select(j => j.Id), StringComparer.Ordinal);
            // The editor may still contain the PRE-import empty values. Clear
            // its selection before refreshing so SaveSelectedJob cannot undo
            // the just-enriched fields during the refresh.
            _selected = null;
            // Save the new snapshot BEFORE removing old rows from the visible
            // grid. A failed save must not remove records from the UI.
            var priorConfigJobs = _config.Jobs;
            _config.Jobs = _jobs.Where(j => !removedIds.Contains(j.Id)).ToList();
            try { _config.Save(); }
            catch { _config.Jobs = priorConfigJobs; throw; }
            foreach (var old in stale) _jobs.Remove(old);
            ResetFiltersToAll();
            RefreshFilterChoices();
            RefreshFilteredLists(plan.NewJobs.FirstOrDefault()?.Id ??
                plan.Updates.FirstOrDefault()?.Target.Id ?? _jobs.FirstOrDefault()?.Id);
            ShowItemRegistrationView();
            AppendLog($"내 등록글 자동 조회 완료: {plan.NewJobs.Count}건 추가 · {plan.Updates.Count}건 정보 보완·갱신 (가격 {priceChanges.Count}건) · 옛 등록번호 {stale.Count}건 목록 정리 · {plan.Duplicates}건 중복 제외 · 재등록 결과 확인 {reconciled}건");
            if (stale.Count > 0) AppendLog("프로그램 목록에서 제거한 기존 글의 복구 파일: " + backupPath);
            ReportMyListingsImport($"완료 · {plan.NewJobs.Count}건 추가 / {plan.Updates.Count}건 갱신 / 예전 글 {stale.Count}건 정리", MyListingsImportPhase.Completed);
            if (!scan.CompletedAllPages)
                AppendLog("주의: 일부 페이지를 읽지 못했거나 페이지 제한에 도달했습니다. 모든 등록글을 확인했다고 판단하지 마세요.");
        }
        catch (OperationCanceledException) when (cancellation.IsCancellationRequested)
        {
            AppendLog("내 등록글 조회 취소 완료. 진행 중이던 조회만 중단했으며 기존 물품 데이터는 유지됩니다.");
            ReportMyListingsImport("조회 취소 완료 · 저장된 물품 유지", MyListingsImportPhase.Cancelled);
        }
        catch (Exception ex)
        {
            AppendLog("등록글 자동 조회 실패: " + ex.GetType().Name + " / " + ex.Message);
            ReportMyListingsImport("조회 실패 · " + ex.GetType().Name + " · 실행 기록 확인", MyListingsImportPhase.Failed);
            MessageBox.Show(this,
                "등록글 자동 조회에 실패했습니다. 로그인된 아이템매니아 계정 또는 사이트 구조를 확인하세요.\n\n" + ex.Message,
                "내 등록글 자동 조회", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
        finally
        {
            _busy = false;
            _myListingsImportRunning = false;
            _state.Text = "중지/대기";
            _state.ForeColor = Color.Maroon;
            if (ReferenceEquals(_myListingsImportCancellation, cancellation))
                _myListingsImportCancellation = null;
            if (ReferenceEquals(_myListingsImportCompletion, completion))
                _myListingsImportCompletion = null;
            cancellation.Dispose();
            completion.TrySetResult(true);
        }
    }

    // A post can succeed on the server even when the hidden WebView misses its
    // final alert. Never repost it again to find out. Revisit the exact owned
    // row and clear the hold only if its server-rendered timestamp changed
    // since the checkpoint saved BEFORE pressing the repost button.
    private async Task<bool> ReadRepostConfirmationAsync(ListingJob job, string url, CancellationToken token, Action<OwnedListRepostResult>? observedRow = null)
    {
        string firstPage = MyListingsImport.IsSellListUrl(url)
            ? MyListingsImport.SellListingsUrl : MyListingsImport.BuyListingsUrl;
        await NavigateOwnedListAsync(firstPage, token);
        var row = await LocateOwnedListRepostAsync(job, token, requireRepostButton: false);
        observedRow?.Invoke(row);
        bool confirmed = job.PendingRepostAttemptUtc is DateTime attempt &&
            OwnedListRepost.ConfirmsAttempt(row, job.PendingRepostBeforeStamp, attempt, DateTime.UtcNow);
        string stamp = string.IsNullOrWhiteSpace(row.Stamp) ? "확인 불가" : row.Stamp;
        AppendLog($"관리목록 제출 확인: {job.ListingNumber} · 제출 전 {job.PendingRepostBeforeStamp} / 현재 {stamp} · " +
            (confirmed ? "등록시각 갱신 확인" : "결과 보류"));
        return confirmed;
    }

    private async Task<int> ReconcilePendingRepostsAsync(CancellationToken token, ListingJob? onlyJob = null)
    {
        int reconciled = 0;
        var pending = _jobs.Where(j => j.RequiresReview && j.PendingRepostAttemptUtc.HasValue &&
            !string.IsNullOrWhiteSpace(j.PendingRepostBeforeStamp) &&
            ListingIdentity.HasNumber(j.ListingNumber) &&
            (onlyJob is null || ReferenceEquals(j, onlyJob)))
            .Take(onlyJob is null ? 15 : 1).ToList();
        foreach (var job in pending)
        {
            token.ThrowIfCancellationRequested();
            var url = OwnedListUrlFor(job);
            if (!MyListingsImport.IsOwnedListUrl(url)) continue;
            try
            {
                string account = ItemManiaAccountStore.Load(_system).UserId;
                if (string.IsNullOrWhiteSpace(account) ||
                    !string.Equals(account, job.SiteId, StringComparison.OrdinalIgnoreCase)) continue;
                OwnedListRepostResult? observed = null;
                bool confirmed = await ReadRepostConfirmationAsync(job, url, token, row => observed = row);
                token.ThrowIfCancellationRequested();
                if (!confirmed)
                {
                    // A fresh read is not permission to repeat an uncertain
                    // POST. Only a regular existing-ID job, two independent
                    // stable reads after the full interval, and a future normal
                    // slot may resume (never mark the previous attempt successful).
                    var now = DateTime.UtcNow;
                    if (!job.CanAutoCheckRepost || observed is null ||
                        job.PendingRepostAttemptUtc is not DateTime attempt ||
                        !OwnedListRepost.CanScheduleAfterQuietReadback(observed, job.PendingRepostBeforeStamp,
                            attempt, now, job.IntervalMinutes))
                    {
                        _quietRepostReads.Remove(job.Id);
                        continue;
                    }
                    if (!_quietRepostReads.TryGetValue(job.Id, out var prior) ||
                        prior.Attempt != attempt || prior.Stamp != observed.Stamp)
                    {
                        _quietRepostReads[job.Id] = (attempt, observed.Stamp, now);
                        continue;
                    }
                    if (now - prior.SeenUtc < TimeSpan.FromMinutes(2)) continue;
                    _quietRepostReads.Remove(job.Id);
                    job.RequiresReview = false;
                    job.NextDueUtc = job.Enabled ? now.AddMinutes(Math.Max(30, job.IntervalMinutes)) : DateTime.MaxValue;
                    job.LastStatus = "기존 등록글 유지 확인 · 다음 정상 순번 예약";
                    job.PendingRepostBeforeStamp = "";
                    job.PendingRepostAttemptUtc = null;
                    _config.Save();
                    ClearSubmissionReviewAlert(job);
                    reconciled++;
                    AppendLog("보류 자동 해제 (기존 글 2회 조회·이전 제출 성공 미기록·새 제출 없음): " + job.ListingNumber);
                    continue;
                }
                _quietRepostReads.Remove(job.Id);
                ClearSubmissionReviewAlert(job);
                job.RequiresReview = false;
                job.InitialCompleted = true;
                job.LastSucceededUtc = DateTime.UtcNow;
                job.LastSiteAuditUtc = null;
                job.SiteAuditMismatchCount = 0;
                // Keep a conservative quiet period after confirming a repost;
                // the site's update may have happened moments before our read.
                job.NextDueUtc = job.Enabled ?
                    DateTime.UtcNow.AddSeconds(Math.Max(60, _config.MinimumServerSeconds)) : DateTime.MaxValue;
                job.LastStatus = "재등록 시각 변경 확인 · 보류 자동 해제";
                job.PendingRepostBeforeStamp = "";
                job.PendingRepostAttemptUtc = null;
                reconciled++;
                _config.Save();
                AppendLog("보류 자동 해제: 정확한 등록번호 " + job.ListingNumber + "의 사이트 재등록 시각 변경 확인");
            }
            catch (OperationCanceledException) when (token.IsCancellationRequested) { throw; }
            catch (OwnedListLoginPendingException)
            {
                _autoLogin?.ObserveOwnedListLoginRedirect();
                _loginRecoveryPauseUntilUtc = DateTime.UtcNow.AddSeconds(30);
                BeginConnectionRecovery("login");
                AppendLog($"{_system} 보류 재검증 중 로그인 전환 감지 · 로그인 복구 후 관리목록을 다시 확인합니다.");
            }
            catch (Exception ex) { AppendLog("보류 재검증 실패: " + job.ListingNumber + " / " + ex.GetType().Name); }
        }
        if (reconciled > 0) { _jobsGrid.Refresh(); _autoGrid.Refresh(); RefreshAutoSummary(); }
        return reconciled;
    }

    private sealed class MyListingsScan
    {
        public List<ExistingListingRecord> Records { get; } = new();
        public HashSet<string> VerifiedTradeSides { get; } = new(StringComparer.Ordinal);
        public bool LoginRequired { get; set; }
        public bool CompletedAllPages { get; set; } = true;
        public int PagesVisited { get; set; }
        public int NavigationFailures { get; set; }
        public string LastNavigationError { get; set; } = "";
    }

    private async Task<MyListingsScan> ReadMyListingsPagesAsync(CancellationToken token)
    {
        token.ThrowIfCancellationRequested();
        await _web.EnsureCoreWebView2Async(await ItemManiaWebViewProfile.GetAsync(_system));
        if (_web.CoreWebView2 is null) throw new InvalidOperationException("내부 아이템매니아 사이트 엔진을 시작할 수 없습니다.");

        var result = new MyListingsScan();
        // These URLs are the verified SELL/BUY links in the official homepage's
        // '마이룸' menu. No guessing, no public search page, no manual URL dialog.
        var urls = new Queue<string>(new[] { MyListingsImport.SellListingsUrl, MyListingsImport.BuyListingsUrl });
        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var ids = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var retriedLogin = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        const int maxPages = 60;
        while (urls.Count > 0 && result.PagesVisited < maxPages)
        {
            token.ThrowIfCancellationRequested();
            var url = urls.Dequeue();
            if (!MyListingsImport.IsDirectOwnedListPageUrl(url) || !seen.Add(url)) continue;
            result.PagesVisited++;
            bool navigated = false;
            try
            {
                AppendLog("내 등록글 조회: " + (MyListingsImport.IsSellListUrl(url) ? "판매" : "구매") + " 목록 " + result.PagesVisited + "페이지");
                _state.Text = $"내 등록글 조회 중 · {result.PagesVisited}페이지";
                ReportMyListingsImport($"{(MyListingsImport.IsSellListUrl(url) ? "판매" : "구매")} 목록 {result.PagesVisited}페이지 연결 중 · 누적 {result.Records.Count}건");
                await NavigateOwnedListAsync(url, token);
                navigated = true;
                ExistingListingPage page = new();
                // Async rendering is common: give a list a few chances to appear.
                // Read only. Avoid clicking registration/deletion/confirmation buttons.
                for (int attempt = 0; attempt < 4; attempt++)
                {
                    await Task.Delay(attempt == 0 ? 500 : 900, token);
                    if (_web.CoreWebView2 is null) throw new InvalidOperationException("사이트 연결이 종료됐습니다.");
                    string raw = await _web.CoreWebView2.ExecuteScriptAsync(MyListingsImport.BuildExtractPageScript());
                    page = MyListingsImport.DecodePage(raw);
                    if (page.Listings.Count > 0 || page.IsEmptyList || page.LoginRequired) break;
                }
                if (page.LoginRequired)
                {
                    result.LoginRequired = true;
                    result.CompletedAllPages = false;
                    AppendLog("관리 페이지에 로그인 필요 표시가 있습니다. 자동 로그인 상태를 한 번 더 확인합니다.");
                    ReportMyListingsImport("사이트 로그인 확인 대기 · 연결 후 다시 조회");
                    if (retriedLogin.Add(url))
                    {
                        // Auto-login listens for page navigation; allow its
                        // first attempt to finish, then revisit this OWN page.
                        await Task.Delay(3000, token);
                        seen.Remove(url);
                        urls.Enqueue(url);
                    }
                    continue;
                }
                if (!MyListingsImport.IsOwnedListUrl(page.PageUrl) ||
                    MyListingsImport.IsSellListUrl(page.PageUrl) != MyListingsImport.IsSellListUrl(url))
                {
                    result.CompletedAllPages = false;
                    AppendLog("목록을 읽지 않음: 로그인 전환 또는 구매·판매 방향과 다른 경로로 이동함");
                    continue;
                }
                if (page.Listings.Count == 0 && !page.IsEmptyList)
                {
                    result.CompletedAllPages = false;
                    AppendLog("목록을 읽지 않음: 빈 목록이라는 증거 없이 물품 행이 표시되지 않았습니다.");
                    continue;
                }
                result.VerifiedTradeSides.Add(MyListingsImport.IsSellListUrl(url) ? "판매" : "구매");
                AppendLog($"조회 결과: {page.Listings.Count}건" +
                    (string.IsNullOrWhiteSpace(page.Error) ? "" : " / " + page.Error));
                foreach (var record in page.Listings.Take(1000))
                {
                    // Do not let two pages with the same record create duplicates.
                    var id = !string.IsNullOrWhiteSpace(record.ListingNumber)
                        ? record.ListingNumber.Trim()
                        : record.ListingUrl.Trim();
                    if (id.Length > 0 && ids.Add(id)) result.Records.Add(record);
                }
                ReportMyListingsImport($"목록 {result.PagesVisited}페이지 검사 · 누적 {result.Records.Count}건 수집");
                foreach (var next in page.NextPageUrls.Take(30))
                    if (MyListingsImport.IsDirectOwnedListPageUrl(next) && !seen.Contains(next)) urls.Enqueue(next);
                if (page.HasUnresolvedPagination && page.NextPageUrls.Count == 0 && page.HasReadableListings)
                {
                    // Only the actual numeric next-page control can navigate
                    // a '#' pager. Collect changed ID sets, never follow '#'.
                    bool selling = MyListingsImport.IsSellListUrl(page.PageUrl);
                    var signatures = new HashSet<string>(StringComparer.Ordinal) {
                        string.Join(",", page.VisibleRegistrationNumbers.OrderBy(x => x, StringComparer.Ordinal)) };
                    result.CompletedAllPages = false; // no authoritative full-coverage proof
                    while (result.PagesVisited < maxPages)
                    {
                        var nextPage = await TryReadNextOwnedListPageAsync(page, selling, token);
                        if (nextPage is null) break;
                        string signature = string.Join(",", nextPage.VisibleRegistrationNumbers.OrderBy(x => x, StringComparer.Ordinal));
                        if (signature.Length == 0 || !signatures.Add(signature)) break;
                        page = nextPage;
                        result.PagesVisited++;
                        foreach (var record in page.Listings.Take(1000))
                        {
                            string id = !string.IsNullOrWhiteSpace(record.ListingNumber) ?
                                record.ListingNumber.Trim() : record.ListingUrl.Trim();
                            if (id.Length > 0 && ids.Add(id)) result.Records.Add(record);
                        }
                        ReportMyListingsImport($"페이지 이동 버튼으로 {result.PagesVisited}페이지 검사 · 누적 {result.Records.Count}건");
                    }
                }
            }
            catch (OperationCanceledException) when (token.IsCancellationRequested) { throw; }
            catch (Exception ex)
            {
                result.CompletedAllPages = false;
                if (!navigated)
                {
                    result.NavigationFailures++;
                    result.LastNavigationError = ex.Message;
                }
                AppendLog("내 등록글 페이지 조회 오류: " + ex.GetType().Name + " / " + ex.Message);
                ReportMyListingsImport($"페이지 {result.PagesVisited} 조회 오류 · 다음 목록 계속 확인 중");
            }
        }
        if (urls.Count > 0)
        {
            result.CompletedAllPages = false;
            AppendLog($"목록 조회를 {maxPages}페이지에서 중단했습니다. 일부 페이지는 누락될 수 있습니다.");
        }
        return result;
    }

    // Keep a separate permanent snapshot before removing obsolete local jobs.
    // automation.json.bak can be replaced by future saves, so it is not a
    // sufficient recovery copy for an intentional large cleanup.
    private string BackupStaleImportedJobs(string siteId, IReadOnlyList<ListingJob> stale)
    {
        string directory = Path.Combine(_config.StorageDirectory, "RemovedListings");
        Directory.CreateDirectory(directory);
        string path = Path.Combine(directory,
            "removed-" + DateTime.UtcNow.ToString("yyyyMMdd-HHmmss") + "-" + Guid.NewGuid().ToString("N") + ".json");
        using var file = new FileStream(path, FileMode.CreateNew, FileAccess.Write, FileShare.None);
        JsonSerializer.Serialize(file, new
        {
            SavedUtc = DateTime.UtcNow,
            System = _system,
            SiteId = siteId,
            Reason = "Signed-in OWN-list full-scan stale ID cleanup",
            Jobs = stale
        }, new JsonSerializerOptions { WriteIndented = true });
        return path;
    }

    private void RestoreStaleImportedJobs()
    {
        if (_busy || _schedulerRunning || _myListingsImportRunning)
        {
            MessageBox.Show(this, "자동등록과 조회를 중지한 뒤 복구하세요.", "이전 목록 복구");
            return;
        }
        string directory = Path.Combine(_config.StorageDirectory, "RemovedListings");
        if (!Directory.Exists(directory))
        {
            MessageBox.Show(this, "이 시스템에서 이전에 정리한 게시글 백업이 없습니다.", "이전 목록 복구");
            return;
        }
        using var picker = new OpenFileDialog
        {
            InitialDirectory = directory,
            Filter = "정리 백업 (*.json)|*.json",
            Title = "복구할 이전 목록 백업 선택"
        };
        if (picker.ShowDialog(this) != DialogResult.OK) return;
        try
        {
            using var document = JsonDocument.Parse(File.ReadAllText(picker.FileName));
            var root = document.RootElement;
            string savedSystem = root.GetProperty("System").GetString() ?? "";
            string savedAccount = root.GetProperty("SiteId").GetString() ?? "";
            string currentAccount = ItemManiaAccountStore.Load(_system).UserId;
            if (!string.Equals(savedSystem, _system, StringComparison.Ordinal) ||
                string.IsNullOrWhiteSpace(currentAccount) ||
                !string.Equals(savedAccount, currentAccount, StringComparison.OrdinalIgnoreCase))
                throw new InvalidDataException("백업의 시스템 또는 아이템매니아 계정이 현재 설정과 다릅니다.");
            var savedJobs = JsonSerializer.Deserialize<List<ListingJob>>(
                root.GetProperty("Jobs").GetRawText()) ?? new List<ListingJob>();
            var knownIds = new HashSet<string>(_jobs.Select(j => j.Id), StringComparer.Ordinal);
            var restored = savedJobs.Where(j => j.ImportedFromSite &&
                string.Equals(j.SiteId, currentAccount, StringComparison.OrdinalIgnoreCase) &&
                ListingIdentity.HasNumber(j.ListingNumber) &&
                MyListingsImport.IsOwnedListUrl(j.SourceListUrl) &&
                knownIds.Add(j.Id)).ToList();
            if (restored.Count == 0)
            {
                MessageBox.Show(this, "복구 가능한 항목이 없거나 이미 목록에 있습니다.", "이전 목록 복구");
                return;
            }
            if (MessageBox.Show(this,
                $"기존 등록글 {restored.Count}건을 프로그램 목록에 복구할까요?\n\n" +
                "안전을 위해 모두 자동 OFF·확인 대기 상태로 복구합니다. 사이트에는 아무것도 제출하지 않습니다.",
                "이전 목록 복구", MessageBoxButtons.YesNo, MessageBoxIcon.Question,
                MessageBoxDefaultButton.Button2) != DialogResult.Yes) return;
            foreach (var job in restored)
            {
                job.Enabled = false;
                job.RequiresReview = true;
                job.NextDueUtc = DateTime.MaxValue;
                job.PendingSitePriceTarget = "";
                job.LastStatus = "정리 백업에서 복구함: 사이트 등록번호 확인 필요";
            }
            var previous = _config.Jobs;
            _config.Jobs = _jobs.Concat(restored).ToList();
            try { _config.Save(); }
            catch { _config.Jobs = previous; throw; }
            foreach (var job in restored) _jobs.Add(job);
            _selected = null;
            ResetFiltersToAll();
            RefreshFilterChoices();
            RefreshFilteredLists(restored[0].Id);
            AppendLog($"예전 목록 복구 완료: {restored.Count}건 · 자동 OFF · 사이트 제출 없음");
        }
        catch (Exception ex)
        {
            MessageBox.Show(this, "이전 목록 복구에 실패했습니다. 기존 목록은 삭제하지 않았습니다.\n" + ex.Message,
                "복구 실패", MessageBoxButtons.OK, MessageBoxIcon.Warning);
        }
    }


    // Optional read-only enrichment from confirmed detail links. A list may
    // contain only title+registration number while the actual unit price,
    // game, server, quantity, character or description are on the detail page.
    private async Task EnrichImportedListingDetailsAsync(MyListingsScan scan, CancellationToken token)
    {
        if (_web.CoreWebView2 is null) return;
        var needing = scan.Records.Where(r =>
            (string.IsNullOrWhiteSpace(r.Game) || string.IsNullOrWhiteSpace(r.Server) ||
             string.IsNullOrWhiteSpace(r.Quantity) || string.IsNullOrWhiteSpace(r.Unit) ||
             string.IsNullOrWhiteSpace(r.Price) ||
             string.IsNullOrWhiteSpace(r.ItemCategory) || string.IsNullOrWhiteSpace(r.TradingMethod) ||
             string.IsNullOrWhiteSpace(r.Character) || string.IsNullOrWhiteSpace(r.Description) ||
             string.IsNullOrWhiteSpace(r.MinQuantity) || string.IsNullOrWhiteSpace(r.MaxQuantity)) &&
            (MyListingsImport.IsSafeDetailUrl(r.ListingUrl, r.ListingNumber) ||
             MyListingsImport.IsSafeDetailUrl(r.EditUrl, r.ListingNumber))).ToList();
        const int maxDetailPages = 80;
        if (needing.Count == 0)
        {
            int missing = scan.Records.Count(r =>
                (string.IsNullOrWhiteSpace(r.Character) || string.IsNullOrWhiteSpace(r.Description)) &&
                !MyListingsImport.IsSafeDetailUrl(r.ListingUrl, r.ListingNumber) &&
                !MyListingsImport.IsSafeDetailUrl(r.EditUrl, r.ListingNumber));
            if (missing > 0) AppendLog($"캐릭터·상세설명 미수집 {missing}건: 관리 목록에 해당 등록번호가 포함된 안전한 상세 링크가 없어 내용을 열 수 없습니다.");
            return;
        }
        // Do not fetch the same first 80 rows forever when the account has
        // hundreds of listings. Continue from the last checked offset.
        int start = Math.Max(0, _config.DetailEnrichmentCursor) % needing.Count;
        int batchSize = Math.Min(needing.Count, maxDetailPages);
        int visits = 0, editVisits = 0, updated = 0, characters = 0, descriptions = 0, matched = 0;
        for (int offset = 0; offset < batchSize; offset++)
        {
            var record = needing[(start + offset) % needing.Count];
            token.ThrowIfCancellationRequested();
            try
            {
                _state.Text = $"내 등록글 상세 확인 중 · {offset + 1}/{batchSize}";
                ReportMyListingsImport($"상세정보 확인 {offset + 1}/{batchSize}건 · 수집 {scan.Records.Count}건");
                var detail = new ExistingListingRecord();
                bool identityMatched = false;
                // A visible detail page often omits the character/description
                // inputs. If this exact OWN row has an explicit edit link,
                // inspect that form READ-ONLY first, then the view page as fallback.
                var urls = new[] { record.EditUrl, record.ListingUrl }
                    .Where(url => MyListingsImport.IsSafeDetailUrl(url, record.ListingNumber))
                    .Distinct(StringComparer.OrdinalIgnoreCase);
                foreach (var url in urls)
                {
                    token.ThrowIfCancellationRequested();
                    visits++;
                    if (url == record.EditUrl) editVisits++;
                    try
                    {
                        await NavigateOwnedListAsync(url, token);
                        await Task.Delay(450, token);
                        var raw = await _web.CoreWebView2.ExecuteScriptAsync(
                            MyListingsImport.BuildDetailScript(record.ListingNumber));
                        var part = MyListingsImport.DecodeDetail(raw);
                        if (!string.Equals(part.ListingNumber, record.ListingNumber, StringComparison.Ordinal))
                        {
                            await Task.Delay(750, token);
                            raw = await _web.CoreWebView2.ExecuteScriptAsync(
                                MyListingsImport.BuildDetailScript(record.ListingNumber));
                            part = MyListingsImport.DecodeDetail(raw);
                        }
                        if (!string.Equals(part.ListingNumber, record.ListingNumber, StringComparison.Ordinal))
                            continue;
                        identityMatched = true;
                        if (string.IsNullOrWhiteSpace(detail.Game)) detail.Game = part.Game;
                        if (string.IsNullOrWhiteSpace(detail.Server)) detail.Server = part.Server;
                        if (string.IsNullOrWhiteSpace(detail.Quantity)) detail.Quantity = part.Quantity;
                        if (string.IsNullOrWhiteSpace(detail.Unit)) detail.Unit = part.Unit;
                        if (string.IsNullOrWhiteSpace(detail.Price)) detail.Price = part.Price;
                        if (string.IsNullOrWhiteSpace(detail.ItemCategory)) detail.ItemCategory = part.ItemCategory;
                        if (string.IsNullOrWhiteSpace(detail.TradingMethod)) detail.TradingMethod = part.TradingMethod;
                        if (string.IsNullOrWhiteSpace(detail.MinQuantity)) detail.MinQuantity = part.MinQuantity;
                        if (string.IsNullOrWhiteSpace(detail.MaxQuantity)) detail.MaxQuantity = part.MaxQuantity;
                        if (string.IsNullOrWhiteSpace(detail.Character)) detail.Character = part.Character;
                        if (string.IsNullOrWhiteSpace(detail.Description)) detail.Description = part.Description;
                        if (!string.IsNullOrWhiteSpace(detail.Character) &&
                            !string.IsNullOrWhiteSpace(detail.Description)) break;
                    }
                    catch (OperationCanceledException) when (token.IsCancellationRequested) { throw; }
                    catch (Exception ex)
                    {
                        AppendLog("상세/수정 링크 조회 실패: 등록번호 " + record.ListingNumber +
                            " / " + ex.GetType().Name);
                    }
                }
                // Do not mistake another item's page for this listing.
                if (!identityMatched) continue;
                matched++;
                int before = new[] { record.Game, record.Server, record.Quantity, record.Unit, record.Price,
                    record.ItemCategory, record.TradingMethod, record.MinQuantity, record.MaxQuantity,
                    record.Character, record.Description }
                    .Count(string.IsNullOrWhiteSpace);
                if (string.IsNullOrWhiteSpace(record.Game)) record.Game = detail.Game;
                if (string.IsNullOrWhiteSpace(record.Server)) record.Server = detail.Server;
                if (string.IsNullOrWhiteSpace(record.Quantity) ||
                    (record.Quantity == "1" && !string.IsNullOrWhiteSpace(detail.Quantity) && detail.Quantity != "1"))
                    record.Quantity = detail.Quantity;
                if (string.IsNullOrWhiteSpace(record.Unit)) record.Unit = detail.Unit;
                if (string.IsNullOrWhiteSpace(record.Price) ||
                    (record.Price == "1" && !string.IsNullOrWhiteSpace(detail.Price) && detail.Price != "1"))
                    record.Price = detail.Price;
                if (string.IsNullOrWhiteSpace(record.ItemCategory)) record.ItemCategory = detail.ItemCategory;
                if (string.IsNullOrWhiteSpace(record.TradingMethod)) record.TradingMethod = detail.TradingMethod;
                if (string.IsNullOrWhiteSpace(record.MinQuantity)) record.MinQuantity = detail.MinQuantity;
                if (string.IsNullOrWhiteSpace(record.MaxQuantity)) record.MaxQuantity = detail.MaxQuantity;
                if (string.IsNullOrWhiteSpace(record.Character)) record.Character = detail.Character;
                if (string.IsNullOrWhiteSpace(record.Description)) record.Description = detail.Description;
                if (!string.IsNullOrWhiteSpace(detail.Character)) characters++;
                if (!string.IsNullOrWhiteSpace(detail.Description)) descriptions++;
                int after = new[] { record.Game, record.Server, record.Quantity, record.Unit, record.Price,
                    record.ItemCategory, record.TradingMethod, record.MinQuantity, record.MaxQuantity,
                    record.Character, record.Description }
                    .Count(string.IsNullOrWhiteSpace);
                if (after < before) updated++;
            }
            catch (OperationCanceledException) when (token.IsCancellationRequested) { throw; }
            catch (Exception ex)
            {
                AppendLog("기존 글 상세정보 조회 건너뜀: 등록번호 " + record.ListingNumber +
                    " / " + ex.GetType().Name);
            }
        }
        _config.DetailEnrichmentCursor = (start + batchSize) % needing.Count;
        _config.Save();
        if (visits > 0)
        {
            AppendLog($"등록글 상세/수정 화면 방문 {visits}건 (수정 {editVisits}건) · 등록번호 일치 {matched}건 · " +
                $"정보 보완 {updated}건 · 캐릭터 확인 {characters}건 · 상세설명 확인 {descriptions}건");
            if (matched == 0)
                AppendLog("상세 링크를 방문했지만 등록번호가 일치하는 실제 물품 화면이 열리지 않았습니다. 로그인 전환·리다이렉트 또는 화면 변경 여부를 확인해야 합니다.");
            if (matched > 0 && characters == 0 && descriptions == 0)
                AppendLog("캐릭터·상세설명은 조회한 상세화면에서 확인되지 않았습니다. 사이트가 표시하지 않는 값은 추정하지 않습니다.");
        }
        if (needing.Count > maxDetailPages)
            AppendLog($"상세정보 조회는 한번에 최대 {maxDetailPages}건까지 수행합니다. " +
                "나머지 등록글은 재등록 전에 직접 확인하세요.");
    }

    // A site-controlled redirect to a login/home screen means the target was
    // never opened and, crucially, no repost action has been submitted.
    private sealed class OwnedListLoginPendingException : Exception
    {
        public OwnedListLoginPendingException(string message) : base(message) { }
    }

    // A listing missing from the pages currently exposed by My Room is not
    // proof it was deleted. Older/hidden/trading rows or another pager group
    // may be outside the scanned window. Do not submit or permanently disable.
    private sealed class OwnedListCoveragePendingException : Exception
    {
        public OwnedListCoveragePendingException(string message) : base(message) { }
    }

    // A management page that cannot be reached is a pre-submit network
    // condition, not evidence that the listing ID/title is wrong. B gets a
    // circuit-breaker and an independent proxy/IP recheck before more jobs.
    private sealed class OwnedListConnectivityPendingException : Exception
    {
        public bool TransportFailure { get; }
        public bool SiteStructureChanged { get; }
        public OwnedListConnectivityPendingException(string message,
            bool transportFailure = false, bool siteStructureChanged = false) : base(message)
        {
            TransportFailure = transportFailure;
            SiteStructureChanged = siteStructureChanged;
        }
    }

    // The redesigned pager sometimes uses client-side buttons without a URL.
    // Click only the unique explicit Next page control in a numeric pager,
    // never a listing action; confirm a new set of exact IDs before proceeding.
    internal const string OwnedListNextPageScript = """
        (() => {
          if(location.protocol!=='https:' || !/^(www\.)?itemmania\.com$/i.test(location.hostname) ||
            !/^\/myroom\/(buy|sell)\/registered$/i.test(location.pathname))return false;
          const label=e=>String(e.innerText||e.textContent||'').trim();
          const named=e=>[label(e),e.getAttribute('aria-label'),e.getAttribute('title')]
            .some(t=>/^(다음|다음 페이지|next|next page|go to next page)$/i.test(String(t||'').trim()));
          const visible=e=>e.isConnected && e.getClientRects().length>0 && !e.disabled &&
            e.getAttribute('aria-disabled')!=='true'&&e.getAttribute('data-disabled')!=='true';
          const links=[...document.querySelectorAll('a[data-slot="pagination-link"][aria-label="Go to next page"][href="#"]')];
          const candidates=[...document.querySelectorAll('button'),...links].filter(e=>visible(e)&&named(e)&&
            e.getAttribute('type')!=='submit' && (!e.closest('form')||e.getAttribute('type')==='button'));
          const safe=candidates.filter(e=>{
            for(let p=e.parentElement,i=0;p&&i<5;p=p.parentElement,i++){
              if(/^(BODY|HTML|MAIN)$/i.test(p.tagName)||p.querySelectorAll('*').length>100)break;
              if([...p.querySelectorAll('a[href]')].some(a=>/\/myroom\/(buy|sell)\/registered\/\d{8,20}/i.test(a.getAttribute('href')||'')))break;
              const buttons=[...p.querySelectorAll('button,a')];
              const numbers=buttons.filter(b=>/^\d{1,3}$/.test(label(b)));
              const next=buttons.filter(named);
              if(numbers.length>=2&&next.length===1&&next[0]===e)return true;
            }
            return false;
          });
          if(safe.length!==1)return false;
          safe[0].click();return true;
        })()
        """;

    private async Task<ExistingListingPage?> TryReadNextOwnedListPageAsync(
        ExistingListingPage previous, bool selling, CancellationToken token)
    {
        if (!previous.HasReadableListings || previous.VisibleRegistrationCount == 0 ||
            _web.CoreWebView2 is null) return null;
        var before = previous.VisibleRegistrationNumbers.ToHashSet(StringComparer.Ordinal);
        if (await _web.CoreWebView2.ExecuteScriptAsync(OwnedListNextPageScript) != "true") return null;
        string previousChangedSignature = "";
        for (int attempt = 0; attempt < 16; attempt++)
        {
            token.ThrowIfCancellationRequested();
            await Task.Delay(400, token);
            var raw = await _web.CoreWebView2.ExecuteScriptAsync(MyListingsImport.BuildExtractPageScript());
            var page = MyListingsImport.DecodePage(raw);
            if (page.LoginRequired)
                throw new OwnedListLoginPendingException("페이지 이동 중 로그인 화면이 나타났습니다. 제출하지 않았습니다.");
            if (!MyListingsImport.IsOwnedListUrl(page.PageUrl) ||
                MyListingsImport.IsSellListUrl(page.PageUrl) != selling) return null;
            // No progress, loading screen, or identical set is not a new page.
            if (page.VisibleRegistrationCount > 0 && !before.SetEquals(page.VisibleRegistrationNumbers))
            {
                string signature = string.Join(",", page.VisibleRegistrationNumbers.OrderBy(x => x, StringComparer.Ordinal));
                if (signature == previousChangedSignature) return page;
                previousChangedSignature = signature;
            }
            else previousChangedSignature = "";
        }
        return null;
    }

    // WebView2 navigation completion proves only that a document navigated.
    // The site's managed-list DOM can still be loading or redirecting to
    // login. Never treat the URL alone as a verified account/listing page.
    private enum OwnedListPageReadiness { Ready, Redirected, NotRendered }

    private async Task<OwnedListPageReadiness> WaitForOwnedListPageReadinessAsync(string url, CancellationToken token)
    {
        int verifiedReads = 0, wrongPageReads = 0;
        for (int probe = 0; probe < 9; probe++)
        {
            token.ThrowIfCancellationRequested();
            await Task.Delay(550, token);
            if (_autoLogin?.IsLoginNavigationBusy == true)
                await _autoLogin.WaitForLoginNavigationAsync(token);
            try
            {
                string raw = await _web.CoreWebView2!.ExecuteScriptAsync(MyListingsImport.BuildExtractPageScript());
                var page = MyListingsImport.DecodePage(raw);
                bool correctPage = MyListingsImport.IsOwnedListUrl(page.PageUrl) &&
                    MyListingsImport.IsSellListUrl(page.PageUrl) == MyListingsImport.IsSellListUrl(url);
                if (page.LoginRequired) return OwnedListPageReadiness.Redirected;
                if (!correctPage)
                {
                    verifiedReads = 0;
                    if (++wrongPageReads >= 2)
                    {
                        // A changed SPA route is NOT a login redirect.
                        // Never log its query (may contain account tokens).
                        AppendLog($"{_system} 관리목록 경로 변경 감지 · 예상: " +
                            MyListingsImport.SafeOfficialPath(url) + " · 표시: " +
                            MyListingsImport.SafeOfficialPath(page.PageUrl) +
                            " · 자동등록 미제출");
                        return OwnedListPageReadiness.NotRendered;
                    }
                    continue;
                }
                wrongPageReads = 0;
                if (page.Listings.Count > 0 || page.IsEmptyList || page.VisibleRegistrationCount > 0)
                {
                    // Require two consecutive DOM proofs; a short-lived URL
                    // match during login navigation must never release a post.
                    if (++verifiedReads >= 2) return OwnedListPageReadiness.Ready;
                }
                else verifiedReads = 0;
            }
            catch (OperationCanceledException) when (token.IsCancellationRequested) { throw; }
            catch (Exception)
            {
                // A page transition can interrupt ExecuteScriptAsync. Wait
                // for a stable document instead of treating it as VPN loss.
                verifiedReads = 0;
            }
        }
        return OwnedListPageReadiness.NotRendered;
    }

    private async Task NavigateOwnedListAsync(string url, CancellationToken token)
    {
        token.ThrowIfCancellationRequested();
        if (!MyListingsImport.IsOfficialUrl(url) || _web.CoreWebView2 is null)
            throw new InvalidOperationException("공식 아이템매니아 주소가 아닙니다.");
        bool expectOwnedList = MyListingsImport.IsOwnedListUrl(url);
        if (expectOwnedList && url.Contains('#'))
        {
            // A leftover saved fragment can never identify a separate page.
            // Strip it only for a fresh document read, never synthesize a page.
            url = url.Split('#')[0];
        }
        if (MyListingsImport.IsRetiredOwnedListUrl(url))
            throw new OwnedListConnectivityPendingException(
                "삭제된 구 관리목록 주소는 조회하지 않습니다: " + MyListingsImport.SafeOfficialPath(url),
                siteStructureChanged: true);
        string lastError = "확인되지 않음";
        bool sawOfficialRedirect = false;
        bool sawSiteStructureMismatch = false;
        string observedSitePath = "";
        bool sawTransportFailure = false;
        bool sawUnrenderedList = false;
        // A different navigation (for example a login redirect) may finish
        // while the importer is waiting. Match Starting/Completed NavigationId
        // rather than accepting the first completion event from the WebView.
        // Opening a signed-out homepage may trigger a login link followed by
        // an automatic form submit. These are separate navigations that can
        // interrupt the first management-page request. Retries only navigate;
        // they never click a register/repost button.
        const int maxAttempts = 3;
        for (int attempt = 1; attempt <= maxAttempts; attempt++)
        {
            token.ThrowIfCancellationRequested();
            var done = new TaskCompletionSource<Microsoft.Web.WebView2.Core.CoreWebView2NavigationCompletedEventArgs>(
                TaskCreationOptions.RunContinuationsAsynchronously);
            ulong? targetId = null;
            EventHandler<Microsoft.Web.WebView2.Core.CoreWebView2NavigationStartingEventArgs>? starting = null;
            EventHandler<Microsoft.Web.WebView2.Core.CoreWebView2NavigationCompletedEventArgs>? completed = null;
            starting = (_, e) =>
            {
                if (targetId is null && (string.Equals(e.Uri, url, StringComparison.OrdinalIgnoreCase) ||
                    (expectOwnedList && MyListingsImport.SameOwnedListDocument(e.Uri, url))))
                    targetId = e.NavigationId;
            };
            completed = (_, e) =>
            {
                if (targetId.HasValue && e.NavigationId == targetId.Value)
                    done.TrySetResult(e);
            };
            _web.NavigationStarting += starting;
            _web.NavigationCompleted += completed;
            try
            {
                if (expectOwnedList && MyListingsImport.SameOwnedListDocument(_web.Source?.AbsoluteUri, url))
                    _web.CoreWebView2.Reload();
                else _web.CoreWebView2.Navigate(url);
                var response = await done.Task.WaitAsync(TimeSpan.FromSeconds(25), token);
                if (response.IsSuccess)
                {
                    // NavigationCompleted may precede the site-controlled
                    // redirect and table rendering. Allow brief settling.
                    await Task.Delay(400, token);
                    string arrived = _web.Source?.AbsoluteUri ?? "";
                    if (!MyListingsImport.IsOfficialUrl(arrived))
                        throw new InvalidOperationException("조회 도중 공식 사이트를 벗어났습니다.");
                    if (expectOwnedList && MyListingsImport.IsOwnedListUrl(arrived) &&
                        MyListingsImport.IsSellListUrl(arrived) == MyListingsImport.IsSellListUrl(url))
                    {
                        var readiness = await WaitForOwnedListPageReadinessAsync(url, token);
                        if (readiness == OwnedListPageReadiness.Ready) return;
                        if (readiness == OwnedListPageReadiness.Redirected)
                        {
                            sawOfficialRedirect = true;
                            lastError = "관리목록이 로그인·시작 화면으로 전환됨 (미제출)";
                        }
                        else
                        {
                            sawUnrenderedList = true;
                            sawOfficialRedirect = false; // Latest evidence reached the own-list route.
                            lastError = "관리목록 주소는 열렸지만 물품 목록 표시가 완료되지 않음 (미제출)";
                        }
                    }
                    // A read-only detail probe needs to return to its exact
                    // official URL, not to a generic management/list page.
                    else if (!expectOwnedList && Uri.TryCreate(arrived, UriKind.Absolute, out var arrivedUri) &&
                        Uri.TryCreate(url, UriKind.Absolute, out var requestedUri) &&
                        string.Equals(arrivedUri.GetLeftPart(UriPartial.Path), requestedUri.GetLeftPart(UriPartial.Path),
                            StringComparison.OrdinalIgnoreCase) &&
                        string.Equals(arrivedUri.Query, requestedUri.Query, StringComparison.Ordinal)) return;
                    else
                    {
                        // A site redesign may redirect a legacy MyRoom path
                        // to a different first-party route. That is NOT proof
                        // of logout. Only a genuine visible login form may
                        // enter the credential recovery lane.
                        bool actualLogin = false;
                        try
                        {
                            string raw = await _web.CoreWebView2.ExecuteScriptAsync(
                                MyListingsImport.BuildExtractPageScript());
                            actualLogin = MyListingsImport.DecodePage(raw).LoginRequired;
                        }
                        catch (Exception) { /* unknown page remains no-submit */ }
                        if (actualLogin)
                        {
                            sawOfficialRedirect = true;
                            lastError = "공식 로그인폼 확인됨 · 제출하지 않음";
                        }
                        else
                        {
                            sawSiteStructureMismatch = true;
                            observedSitePath = MyListingsImport.SafeOfficialPath(arrived);
                            lastError = "공식 관리목록 주소 변경/화면 구조 미확인: " +
                                observedSitePath + " (제출하지 않음)";
                        }
                    }
                }
                else
                {
                    lastError = $"{response.WebErrorStatus} (HTTP {response.HttpStatusCode})";
                    if (expectOwnedList && response.HttpStatusCode == 404)
                    {
                        // 404 is a missing management route, not an authentication
                        // or VPN failure. Do not attempt the same URL three times.
                        string path = MyListingsImport.SafeOfficialPath(url);
                        AppendLog($"{_system} 관리목록 HTTP 404 · {path} · 동일 주소 추가 조회 중단 (미제출)");
                        throw new OwnedListConnectivityPendingException(
                            "관리목록 주소 없음 (HTTP 404): " + path,
                            siteStructureChanged: true);
                    }
                    if (response.HttpStatusCode == 0 ||
                        response.WebErrorStatus == Microsoft.Web.WebView2.Core.CoreWebView2WebErrorStatus.ErrorHttpInvalidServerResponse)
                        sawTransportFailure = true;
                }
            }
            catch (TimeoutException)
            {
                lastError = "관리 페이지 이동 완료 대기 25초 초과";
            }
            finally
            {
                _web.NavigationStarting -= starting;
                _web.NavigationCompleted -= completed;
            }
            AppendLog($"관리 페이지 이동 {attempt}/{maxAttempts} 실패: {lastError}" +
                (attempt < maxAttempts ? " / 로그인·페이지 이동 완료 후 재시도" : ""));
            if (attempt < maxAttempts)
            {
                if (sawOfficialRedirect && _autoLogin is not null)
                {
                    // On slower B/C profiles the automatic login can start
                    // *after* the first owned-list request was redirected.
                    // Let it submit and settle before navigating this WebView
                    // again; each retry stays strictly read-only.
                    AppendLog($"{_system} 로그인 전환 안정화 대기 (재등록 미제출)");
                    _autoLogin.ObserveOwnedListLoginRedirect();
                    await _autoLogin.TryLoginAsync();
                    await Task.Delay(TimeSpan.FromSeconds(4), token);
                    try { await _autoLogin.WaitForLoginNavigationAsync(token); }
                    catch (InvalidOperationException)
                    {
                        // An unfinished login remains a transient pre-submit
                        // condition; the job runner will reschedule it safely.
                        lastError = "아이템매니아 로그인 전환이 아직 진행 중";
                        break;
                    }
                }
                await Task.Delay(attempt == 1 ? 1200 : 2200, token);
            }
        }
        if (expectOwnedList && (sawOfficialRedirect || sawSiteStructureMismatch || sawUnrenderedList))
        {
            // Collect the actual logged-in WebView DOM shape at the point of
            // failure; counts and first-party paths ONLY, never user content.
            // This lets site changes be diagnosed without blind retries.
            AppendLog($"{_system} 아이템매니아 읽기 전용 현장 진단: " +
                await SiteLayoutProbe.ReadAsync(_web));
        }
        if (sawOfficialRedirect)
            throw new OwnedListLoginPendingException(
                "실제 로그인폼이 표시되어 관리목록 접근이 차단됐습니다. 제출하지 않았습니다.");
        if (expectOwnedList && sawSiteStructureMismatch)
            throw new OwnedListConnectivityPendingException(
                "공식 관리목록 주소/화면 변경이 의심됩니다. 요청: " +
                MyListingsImport.SafeOfficialPath(url) + " · 표시: " + observedSitePath +
                " · 등록·재등록 제출 중단", siteStructureChanged: true);
        if (expectOwnedList && sawUnrenderedList && !sawTransportFailure)
            throw new OwnedListConnectivityPendingException(
                "공식 관리목록 주소는 열렸지만 변경된 화면에서 등록번호 행을 인식하지 못했습니다. " +
                "등록하지 않으며 읽기 전용 화면 확인이 필요합니다.",
                siteStructureChanged: true);
        if (expectOwnedList && sawTransportFailure)
            throw new OwnedListConnectivityPendingException(
                (_system == "B" ? "B VPN을 통한 " : _system + "의 ") +
                "아이템매니아 관리목록 연결에 실패했습니다: " + lastError, transportFailure: true);
        if (expectOwnedList)
            throw new OwnedListConnectivityPendingException(
                sawUnrenderedList ? "관리목록 내용 표시가 안정되지 않았습니다 (미제출)" :
                "관리목록 접속을 끝내 확인하지 못했습니다: " + lastError);
        throw new InvalidOperationException($"관리 페이지 이동을 {maxAttempts}번 시도했지만 실패했습니다. " + lastError);
    }
}
