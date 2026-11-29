using System.Text.Json;

namespace LuzenBrowserReplica;

internal sealed partial class MainForm
{
    private static readonly string[] MarketSystems = ["A", "B", "C"];
    private CheckBox? _marketAutoMatchToggle;
    private bool _autoMatchMarketPrices;
    private bool _marketMatchRunning;
    private readonly Dictionary<string, DateTime> _marketLastListingAttemptUtc = new(StringComparer.Ordinal);

    private bool IsCurrentCompetitor(MarketBridgeSnapshot snapshot, MarketBridgeRow row)
    {
        long age = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds() - snapshot.ObservedAt;
        if (age is < -15000 or > 120000 || row.CompetitorHighest <= 0) return false;
        if (string.IsNullOrEmpty(row.CompetitorListingNumber))
            return MarketPriceAdvisor.CanUseTrackerCompetitor(row, snapshot.OwnPosts);
        return MarketPriceAdvisor.IsAutoMatchListingNumber(row.CompetitorListingNumber) &&
            !MarketSystems.SelectMany(system => IntegratedOwner(system).IntegratedEditJobs)
                .Any(job => job.ListingNumber == row.CompetitorListingNumber);
    }

    private async Task MatchMarketPricesAsync(MarketBridgeSnapshot snapshot)
    {
        if (!_autoMatchMarketPrices || _marketMatchRunning) return;
        _marketMatchRunning = true;
        try
        {
            foreach (var row in snapshot.Rows)
            {
                if (!_autoMatchMarketPrices || _marketSnapshot != snapshot) break;
                if (!IsCurrentCompetitor(snapshot, row)) continue;
                DateTime retryBeforeUtc = DateTime.UtcNow.AddMinutes(-2);
                var candidates = MarketSystems.SelectMany(system =>
                {
                    var owner = IntegratedOwner(system);
                    return owner.IntegratedEditJobs
                        .Where(job => _marketLastListingAttemptUtc.GetValueOrDefault(job.ListingNumber) <= retryBeforeUtc &&
                            owner.CanAutoMatchMarketPrice(job, row))
                        .Select(job => (Owner: owner, Job: job));
                }).ToList();

                // The limit is shared across accounts. Try one eligible listing per market.
                if (candidates.Count == 0) continue;
                string key = row.Server.Trim() + "|" + row.Level;
                if (!CheckMarketMatchLimit(key, reserve: false)) continue;
                var candidate = candidates.OrderBy(x => x.Job.VerifiedSitePriceUtc).First();
                _marketLastListingAttemptUtc[candidate.Job.ListingNumber] = DateTime.UtcNow;
                await candidate.Owner.MatchMarketPriceAsync(candidate.Job, row, () =>
                {
                    var latest = _marketSnapshot;
                    if (!_autoMatchMarketPrices || IsDisposed || Disposing || latest is null ||
                        !latest.Rows.Any(current =>
                            current.Server == row.Server && current.Level == row.Level &&
                            current.CompetitorListingNumber == row.CompetitorListingNumber &&
                            current.CompetitorHighest == row.CompetitorHighest &&
                            IsCurrentCompetitor(latest, current)))
                        throw new InvalidOperationException("자동 가격 맞춤이 꺼졌거나 최신 경쟁가가 변경되었습니다.");
                    if (!CheckMarketMatchLimit(key, reserve: true))
                        throw new InvalidOperationException("서버·레벨별 자동 가격 맞춤 한도에 도달했습니다.");
                });
            }
        }
        catch (Exception ex)
        {
            _status.Text = "  자동 가격 맞춤 중단 · " + ex.Message;
        }
        finally { _marketMatchRunning = false; }
    }

    private static bool CheckMarketMatchLimit(string key, bool reserve)
    {
        string path = Path.Combine(Settings.UserDirectory, "vanta-market-match-attempts.json");
        DateTime now = DateTime.UtcNow;
        var attempts = File.Exists(path)
            ? JsonSerializer.Deserialize<Dictionary<string, List<DateTime>>>(File.ReadAllText(path))
                ?? throw new InvalidDataException("자동 가격 맞춤 기록을 읽을 수 없습니다.")
            : new Dictionary<string, List<DateTime>>(StringComparer.Ordinal);
        var recent = attempts.GetValueOrDefault(key)?
            .Where(time => time > now.AddHours(-1)).ToList() ?? [];
        if (recent.Count >= 3 || recent.Any(time => time > now.AddMinutes(-10))) return false;

        if (!reserve) return true;
        recent.Add(now);
        attempts[key] = recent;
        foreach (string expired in attempts.Where(entry =>
            entry.Value.All(time => time <= now.AddHours(-1))).Select(entry => entry.Key).ToArray())
            attempts.Remove(expired);
        string temporary = path + ".tmp";
        File.WriteAllText(temporary, JsonSerializer.Serialize(attempts));
        File.Move(temporary, path, overwrite: true);
        return true;
    }
}

internal sealed partial class AutomationForm
{
    internal bool CanAutoMatchMarketPrice(ListingJob job, MarketBridgeRow row) =>
        !_busy && !_myListingsImportRunning && !_sitePriceBatchRunning && !_siteRequestTraceActive &&
        !_loginRecoveryRecheckRunning && _loginRecoveryPauseUntilUtc <= DateTime.UtcNow &&
        (_system is not ("B" or "C") || DualSystemNetwork.IsRouteVerified(_system)) &&
        MarketPriceAdvisor.IsAutoMatchListingNumber(job.ListingNumber) &&
        IsRegisteredOwnedBuyPriceTarget(job) && !job.RequiresReview && CanRunNow(job, out _) &&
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

