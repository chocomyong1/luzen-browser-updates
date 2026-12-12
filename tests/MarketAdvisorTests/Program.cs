using LuzenBrowserReplica;

DateTime now = DateTime.UtcNow;
MarketBridgeRow sample = new()
{
    Server = "카마인", Level = "10", MyPrice = 90000,
    Highest = 110000, CompetitorHighest = 110000,
    Median = 98000, NormalMax = 100000,
    Distinct = 12, Total = 16, HighCount = 1, Basis = "자동"
};

void Expect(MarketAdviceKind kind, long? expectedPrice, string scenario,
    MarketBridgeRow? item = null, DateTime? receivedUtc = null)
{
    var advice = MarketPriceAdvisor.Evaluate(item ?? sample, receivedUtc ?? now, now);
    if (advice.Kind != kind || advice.SuggestedPrice != expectedPrice)
        throw new Exception($"{scenario}: expected {kind} {expectedPrice}, got {advice}");
}

Expect(MarketAdviceKind.Increase, 111000, "Ten-level competitor + 1000");
Expect(MarketAdviceKind.Increase, 111000, "One competitor still counts",
    sample.WithValues(distinct: 1, total: 1, highCount: 0));
Expect(MarketAdviceKind.Wait, null, "Stale market", receivedUtc: now.AddSeconds(-121));
Expect(MarketAdviceKind.Wait, null, "Unknown own baseline", sample.WithValues(basis: "미확인", removePrice: true));
Expect(MarketAdviceKind.Wait, null, "Older tracker without owned-post exclusion",
    sample.WithValues(competitorHighest: 0));
Expect(MarketAdviceKind.Wait, null, "Invalid competitor above highest",
    sample.WithValues(competitorHighest: 120000));
Expect(MarketAdviceKind.Hold, 89000, "Manual Discord lowering must remain possible",
    sample.WithValues(competitorHighest: 88000));
Expect(MarketAdviceKind.Increase, 11900, "Eight-level competitor + 100",
    sample.WithValues(level: "8", competitorHighest: 11800, price: 10000));
Expect(MarketAdviceKind.Increase, 35200, "Nine-level competitor + 100",
    sample.WithValues(level: "9", competitorHighest: 35100, price: 30000));

if (!MarketPriceAdvisor.SafeBuyPriceIncrease(90000, 111000) ||
    MarketPriceAdvisor.SafeBuyPriceIncrease(112000, 111000) ||
    MarketPriceAdvisor.SafeBuyPriceIncrease(90000, 111001))
    throw new Exception("An unapproved decrease or malformed price passed the exact listing guard.");

if (!MarketPriceAdvisor.MatchesBuyListing(sample, "로스트아크", "구매", "카마인", "10 10 10 레벨 겁화 구매합니다") ||
    !MarketPriceAdvisor.MatchesBuyListing(sample, "로스트아크", "구매", "카마인", "10레벨 작열 삽니다") ||
    MarketPriceAdvisor.MatchesBuyListing(sample, "로스트아크", "판매", "카마인", "10레벨") ||
    MarketPriceAdvisor.MatchesBuyListing(sample, "메이플스토리", "구매", "카마인", "10레벨") ||
    MarketPriceAdvisor.MatchesBuyListing(sample, "로스트아크", "구매", "루페온", "10레벨") ||
    MarketPriceAdvisor.MatchesBuyListing(sample, "로스트아크", "구매", "카마인", "9레벨") ||
    MarketPriceAdvisor.MatchesBuyListing(sample, "로스트아크", "구매", "카마인", "9레벨 10레벨") ||
    MarketPriceAdvisor.MatchesBuyListing(sample, "로스트아크", "구매", "카마인", "겁화 작열 구매") ||
    MarketPriceAdvisor.MatchesBuyListing(sample, "로스트아크", "구매", "카마인", "10 10 10 구매"))
    throw new Exception("An unrelated or ambiguously leveled listing matched the recommendation.");

Console.WriteLine("PASS exact competitor +100/+1000 advice, own-post version guard, stale check, and human approval");

if (!MarketPriceAdvisor.IsAutoMatchListingNumber("2026112200123456") ||
    MarketPriceAdvisor.IsAutoMatchListingNumber("202611220012345") ||
    MarketPriceAdvisor.IsAutoMatchListingNumber("20261122001234567") ||
    MarketPriceAdvisor.IsAutoMatchListingNumber("202611220012345x"))
    throw new Exception("Automatic matching requires a 16-digit registration number.");

if (!MarketPriceAdvisor.CanMatchPrice(68000, 68100, "10") ||
    !MarketPriceAdvisor.CanMatchPrice(24000, 24100, "9") ||
    !MarketPriceAdvisor.CanMatchPrice(24000, 24500, "9") ||
    MarketPriceAdvisor.CanMatchPrice(24000, 24000, "9") ||
    MarketPriceAdvisor.CanMatchPrice(24000, 24090, "9") ||
    MarketPriceAdvisor.CanMatchPrice(24000, 24510, "9") ||
    MarketPriceAdvisor.CanMatchPrice(24000, 24101, "9") ||
    MarketPriceAdvisor.CanMatchPrice(24000, 23900, "9") ||
    !MarketPriceAdvisor.CanMatchPrice(8400, 8500, "8") ||
    MarketPriceAdvisor.CanMatchPrice(8400, 8510, "8") ||
    MarketPriceAdvisor.CanMatchPrice(8400, 8490, "8") ||
    !MarketPriceAdvisor.CanMatchPrice(73200, 75200, "10") ||
    MarketPriceAdvisor.CanMatchPrice(73200, 75210, "10") ||
    MarketPriceAdvisor.CanMatchPrice(73200, 73290, "10"))
    throw new Exception("Automatic matching must accept exactly the allowed upward price range.");

if (!MarketPriceAdvisor.MatchesAutoMatchListing(sample, "로스트아크", "구매", sample.Server,
        $"{sample.Level}레벨 겁화 구매") ||
    MarketPriceAdvisor.MatchesAutoMatchListing(sample, "로스트아크", "판매", sample.Server,
        $"{sample.Level}레벨 겁화") ||
    MarketPriceAdvisor.MatchesAutoMatchListing(sample, "로스트아크", "구매", "다른서버",
        $"{sample.Level}레벨 겁화") ||
    MarketPriceAdvisor.MatchesAutoMatchListing(sample, "로스트아크", "구매", sample.Server,
        $"{sample.Level}레벨 겁화 8레벨 보석") ||
    MarketPriceAdvisor.MatchesAutoMatchListing(sample, "로스트아크", "구매", sample.Server,
        $"{sample.Level}레벨 아이템"))
    throw new Exception("Automatic matching must require the same server and unambiguous gem level.");

if (!MarketPriceAdvisor.CanUseTrackerCompetitor(sample, 1) ||
    !MarketPriceAdvisor.CanUseTrackerCompetitor(sample, 0) ||
    MarketPriceAdvisor.CanUseTrackerCompetitor(sample.WithValues(basis: "수동"), 0) ||
    MarketPriceAdvisor.CanUseTrackerCompetitor(sample.WithValues(basis: "미확인"), 1) ||
    MarketPriceAdvisor.CanUseTrackerCompetitor(sample.WithValues(competitorHighest: 0), 1))
    throw new Exception("Legacy tracker matching requires an explicit competitor price and verified own baseline.");

foreach (string title in new[] { "10겁작 구매합니다", "10작10겁 구매합니다", "+ 10 + 레벨 겁화작열 삽니다" })
    if (!MarketPriceAdvisor.MatchesAutoMatchListing(sample, "로스트아크", "구매", sample.Server, title))
        throw new Exception($"Supported gem title was skipped: {title}");
foreach (string title in new[] { "10작9겁 구매합니다", "10겁화 7레벨 보석 구매", "10작업 구매합니다" })
    if (MarketPriceAdvisor.MatchesAutoMatchListing(sample, "로스트아크", "구매", sample.Server, title))
        throw new Exception($"Ambiguous or different-level title was selected: {title}");

// Test fixture cloning without changing MarketBridgeRow's mutable wire schema.
static class MarketRowTestExtensions
{
    internal static MarketBridgeRow WithValues(this MarketBridgeRow row,
        int? distinct = null, int? total = null, string? level = null,
        long? competitorHighest = null, long? highest = null,
        int? highCount = null, string? basis = null,
        long? price = null, bool removePrice = false)
    {
        return new MarketBridgeRow
        {
            Server = row.Server, Level = level ?? row.Level, Highest = highest ?? row.Highest,
            CompetitorHighest = competitorHighest ?? row.CompetitorHighest,
            Median = row.Median, NormalMax = row.NormalMax,
            MyPrice = removePrice ? null : price ?? row.MyPrice,
            Distinct = distinct ?? row.Distinct, Total = total ?? row.Total,
            HighCount = highCount ?? row.HighCount, Basis = basis ?? row.Basis
        };
    }
}

