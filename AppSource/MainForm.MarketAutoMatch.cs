using System.Text.Json;

namespace LuzenBrowserReplica;

internal sealed partial class MainForm
{
    private static readonly string[] MarketSystems = ["A", "B", "C"];
    private CheckBox? _marketAutoMatchToggle;
    // The user requested price matching whenever a confirmed BUY alert arrives.
    // Persist the toggle so restarting VANTA does not silently turn it off.
    private bool _autoMatchMarketPrices = LoadAutoMatchPreference();
    private static string AutoMatchPreferencePath =>
        Path.Combine(Settings.UserDirectory, "vanta-market-auto-match.json");
    private static bool LoadAutoMatchPreference()
    {
        try
        {
            if (File.Exists(AutoMatchPreferencePath))
                return JsonSerializer.Deserialize<bool>(File.ReadAllText(AutoMatchPreferencePath));
        }
        catch { /* Invalid preferences do not prevent startup. */ }
        return true; // Explicit opt-in workflow requested by this VANTA user.
    }
    private static void SaveAutoMatchPreference(bool enabled)
    {
        Directory.CreateDirectory(Settings.UserDirectory);
        File.WriteAllText(AutoMatchPreferencePath, JsonSerializer.Serialize(enabled));
    }
    private bool _marketMatchRunning;
    private readonly Dictionary<string, MarketMatchRound> _marketMatchRounds = new(StringComparer.Ordinal);

    private sealed class MarketMatchRound
    {
        public required long TargetPrice { get; init; }
        public required string AlertId { get; init; }
        public required DateTime ExpiresUtc { get; init; }
        public required HashSet<(string System, string JobId)> Remaining { get; init; }
        public bool Started { get; set; }
    }
    private readonly Dictionary<string, DateTime> _marketLastListingAttemptUtc = new(StringComparer.Ordinal);

    // Price matching is event-driven: only actually DELIVERED BUY alerts
    // enter this path. 95,000 highest is display-only; 68,100 alert => 68,100.
    private bool IsCurrentDeliveredAlert(MarketBridgeSnapshot snapshot, MarketPriceAlert alert)
    {
        long age = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds() - alert.SentAt;
        if (age is < -15000 or > 30 * 60_000 ||
            !MarketPriceAdvisor.IsAutoMatchListingNumber(alert.ListingNumber) ||
            alert.Price <= alert.OwnPrice) return false;
        return !MarketSystems.SelectMany(system => IntegratedOwner(system).IntegratedEditJobs)
            .Any(job => job.ListingNumber == alert.ListingNumber);
    }

    private async Task MatchMarketPricesAsync(MarketBridgeSnapshot snapshot, AutomationForm? availableOwner = null)
    {
        if (!_autoMatchMarketPrices || _marketMatchRunning) return;
        _marketMatchRunning = true;
        try
        {
            foreach (var alert in snapshot.PriceAlerts
                .GroupBy(x => x.Server.Trim() + "|" + x.Level, StringComparer.Ordinal)
                .Select(group => group.OrderByDescending(x => x.SentAt).First())
                .OrderByDescending(x => x.SentAt))
            {
                if (!_autoMatchMarketPrices || _marketSnapshot != snapshot) break;
                if (!IsCurrentDeliveredAlert(snapshot, alert)) continue;
                // Reuse the existing exact-ID, BUY, server/level checks without
                // propagating the market-highest competitor value.
                var row = new MarketBridgeRow
                {
                    Server = alert.Server, Level = alert.Level,
                    CompetitorHighest = alert.Price,
                    CompetitorListingNumber = alert.ListingNumber
                };
                DateTime now = DateTime.UtcNow;
                string key = row.Server.Trim() + "|" + row.Level;
                if (_marketMatchRounds.TryGetValue(key, out var round) &&
                    (round.TargetPrice != alert.Price || round.AlertId != alert.Id || round.ExpiresUtc <= now))
                {
                    _marketMatchRounds.Remove(key);
                    round = null;
                }
                if (round is not null && round.Remaining.Count == 0) continue;
                var candidates = MarketSystems.SelectMany(system =>
                {
                    var owner = IntegratedOwner(system);
                    return owner.IntegratedEditJobs
                        .Where(job => AutomationForm.IsMarketPriceMatchTarget(job, row))
                        .Select(job => (System: system, Owner: owner, Job: job));
                }).ToList();
                if (candidates.Count == 0 || (round is null && !CheckMarketMatchLimit(key, alert.Id, reserve: false)))
                    continue;
                if (round is null)
                {
                    round = new MarketMatchRound
                    {
                        TargetPrice = alert.Price, AlertId = alert.Id,
                        ExpiresUtc = now.AddMinutes(30),
                        Remaining = candidates.Select(x => (x.System, x.Job.Id)).ToHashSet()
                    };
                    _marketMatchRounds[key] = round;
                }
                var candidate = candidates
                    .Where(x => (availableOwner is null || x.Owner == availableOwner) &&
                        round.Remaining.Contains((x.System, x.Job.Id)) &&
                        _marketLastListingAttemptUtc.GetValueOrDefault(x.Job.ListingNumber) <= now.AddMinutes(-2) &&
                        x.Owner.CanAutoMatchMarketPrice(x.Job, row))
                    .OrderBy(x => x.Job.VerifiedSitePriceUtc).FirstOrDefault();
                if (candidate.Job is null) continue;
                _marketLastListingAttemptUtc[candidate.Job.ListingNumber] = DateTime.UtcNow;
                await candidate.Owner.MatchMarketPriceAsync(candidate.Job, row, () =>
                {
                    var latest = _marketSnapshot;
                    if (!_autoMatchMarketPrices || IsDisposed || Disposing || latest is null ||
                        !latest.PriceAlerts.Any(current =>
                            current.Id == alert.Id && current.Server == alert.Server &&
                            current.Level == alert.Level && current.Price == alert.Price &&
                            current.ListingNumber == alert.ListingNumber &&
                            IsCurrentDeliveredAlert(latest, current)))
                        throw new InvalidOperationException("자동 가격 맞춤이 꺼졌거나 구매가 알림이 만료되었습니다.");
                    if (round.ExpiresUtc <= DateTime.UtcNow || _marketMatchRounds.GetValueOrDefault(key) != round)
                        throw new InvalidOperationException("서버·레벨별 자동 가격 맞춤 작업이 종료됐습니다.");
                    if (!round.Started)
                    {
                        if (!CheckMarketMatchLimit(key, alert.Id, reserve: true))
                            throw new InvalidOperationException("서버·레벨별 자동 가격 맞춤 한도에 도달했습니다.");
                        round.Started = true;
                    }
                    round.Remaining.Remove((candidate.System, candidate.Job.Id));
                });
            }
        }
        catch (Exception ex)
        {
            _status.Text = "  알림 기준 자동 가격 맞춤 보류 · " + ex.Message;
        }
        finally { _marketMatchRunning = false; }
    }

    // Idempotence is per delivered alert, not per 10-minute server price:
    // a NEW 68,100 alert must not be hidden by an earlier 95,000 observation.
    // HourlyServerQuota/CanRunNow still own the actual site submission rate.
    private static bool CheckMarketMatchLimit(string key, string alertId, bool reserve)
    {
        string path = Path.Combine(Settings.UserDirectory, "vanta-market-match-attempts.json");
        DateTime now = DateTime.UtcNow;
        var attempts = File.Exists(path)
            ? JsonSerializer.Deserialize<Dictionary<string, List<DateTime>>>(File.ReadAllText(path))
                ?? throw new InvalidDataException("자동 가격 맞춤 기록을 읽을 수 없습니다.")
            : new Dictionary<string, List<DateTime>>(StringComparer.Ordinal);
        string receiptKey = key + "|alert|" + alertId;
        if (attempts.TryGetValue(receiptKey, out var prior) &&
            prior.Any(time => time > now.AddDays(-1))) return false;
        if (!reserve) return true;
        attempts[receiptKey] = [now];
        foreach (string expired in attempts.Where(entry =>
            entry.Value.All(time => time <= now.AddDays(-1))).Select(entry => entry.Key).ToArray())
            attempts.Remove(expired);
        string temporary = path + ".tmp";
        File.WriteAllText(temporary, JsonSerializer.Serialize(attempts));
        File.Move(temporary, path, overwrite: true);
        return true;
    }
}

internal sealed partial class AutomationForm
{
    internal Action? MarketPriceSlotAvailable { get; set; }

    internal bool CanAutoMatchMarketPrice(ListingJob job, MarketBridgeRow row) =>
        !_busy && !_myListingsImportRunning && !_sitePriceBatchRunning && !_siteRequestTraceActive &&
        !_loginRecoveryRecheckRunning && _loginRecoveryPauseUntilUtc <= DateTime.UtcNow &&
        (_system is not ("B" or "C") || DualSystemNetwork.IsRouteVerified(_system)) &&
        IsMarketPriceMatchTarget(job, row) && CanRunNow(job, out _);

    internal static bool IsMarketPriceMatchTarget(ListingJob job, MarketBridgeRow row) =>
        MarketPriceAdvisor.IsAutoMatchListingNumber(job.ListingNumber) &&
        IsRegisteredOwnedBuyPriceTarget(job) && !job.RequiresReview &&
        string.IsNullOrEmpty(job.PendingSitePriceTarget) &&
        MarketPriceAdvisor.MatchesAutoMatchListing(row, job.Game, job.OriginalTradeSide, job.Server, job.Title) &&
        TrySitePrice(string.IsNullOrEmpty(job.VerifiedSitePrice) ? job.Price : job.VerifiedSitePrice, out long price) &&
        MarketPriceAdvisor.CanMatchPrice(price, row.CompetitorHighest, row.Level);

    internal async Task MatchMarketPriceAsync(ListingJob job, MarketBridgeRow row, Action beforeSubmit)
    {
        if (!_jobs.Contains(job) || !CanAutoMatchMarketPrice(job, row)) return;
        AppendLog($"자동 가격 맞춤 확인 · {job.Server} {row.Level}레벨 · {job.ListingNumber} · {row.CompetitorHighest:N0}원");
        bool verified = await ApplySitePriceAsync(job, bulkApproval: true, nativeSingleApproval: true,
            manuallyApprovedPrice: row.CompetitorHighest, backgroundApproved: true,
            marketMatch: row, beforeMarketSubmit: () =>
            {
                if (!_jobs.Contains(job) || job.RequiresReview || !string.IsNullOrEmpty(job.PendingSitePriceTarget))
                    throw new InvalidOperationException("물품이 제거되었거나 수동 가격 요청이 있는 상태입니다.");
                beforeSubmit();
            });
        AppendLog(verified
            ? $"자동 가격 맞춤 성공 · {job.ListingNumber} · 사이트 {row.CompetitorHighest:N0}원 확인"
            : $"자동 가격 맞춤 보류 또는 실패 · {job.ListingNumber} · {_lastSitePriceEditFailure}");
    }
}

