using System;
using System.IO;
using System.Linq;
using System.Text.Json;

namespace LuzenBrowserReplica;

// The 2026-12 redesign retired the legacy buy_regist.html URL. Capture a
// replacement ONLY from a user-opened authenticated OWN listing page containing
// an exact local registration number. Never infer or invent a new site URL.
internal static class SiteOwnedRoutes
{
    private sealed class Saved
    {
        public string Buy { get; set; } = "";
        public string Sell { get; set; } = "";
    }

    private static string StorePath =>
        Path.Combine(Settings.UserDirectory, "itemmania-verified-managed-list-routes.json");

    private static bool Valid(string? address)
    {
        if (!MyListingsImport.IsOfficialUrl(address) ||
            !Uri.TryCreate(address, UriKind.Absolute, out var uri) ||
            !string.IsNullOrEmpty(uri.Query) || !string.IsNullOrEmpty(uri.Fragment)) return false;
        string p = uri.AbsolutePath;
        return p.Length > 1 && p.Length <= 180 &&
            !p.Contains("/login", StringComparison.OrdinalIgnoreCase) &&
            !p.Contains("/auth", StringComparison.OrdinalIgnoreCase) &&
            !p.Contains("/member", StringComparison.OrdinalIgnoreCase) &&
            !p.Contains("/error", StringComparison.OrdinalIgnoreCase) &&
            !p.Contains("/404", StringComparison.OrdinalIgnoreCase) &&
            !p.Equals("/myroom/", StringComparison.OrdinalIgnoreCase);
    }

    private static Saved Read()
    {
        try
        {
            if (!File.Exists(StorePath)) return new Saved();
            var read = JsonSerializer.Deserialize<Saved>(File.ReadAllText(StorePath)) ?? new Saved();
            if (!Valid(read.Buy)) read.Buy = "";
            if (!Valid(read.Sell)) read.Sell = "";
            return read;
        }
        catch { return new Saved(); }
    }

    private static string Canonical(string? value) =>
        Uri.TryCreate(value, UriKind.Absolute, out var uri) && Valid(value)
            ? uri.GetLeftPart(UriPartial.Path) : "";

    public static string BuyUrl => Read().Buy;
    public static string SellUrl => Read().Sell;
    public static string Get(bool selling) => selling ? SellUrl : BuyUrl;
    public static string[] KnownPaths()
    {
        var data = Read();
        return new[] { data.Buy, data.Sell }.Where(Valid)
            .Select(x => new Uri(x).AbsolutePath)
            .Distinct(StringComparer.OrdinalIgnoreCase).ToArray();
    }
    public static string BuyPath => string.IsNullOrEmpty(BuyUrl) ? "" : new Uri(BuyUrl).AbsolutePath;
    public static string SellPath => string.IsNullOrEmpty(SellUrl) ? "" : new Uri(SellUrl).AbsolutePath;

    public static bool Matches(string? url, bool selling)
    {
        if (!MyListingsImport.IsOfficialUrl(url)) return false;
        var saved = Get(selling);
        return saved.Length > 0 &&
            Uri.Compare(new Uri(saved), new Uri(url!), UriComponents.SchemeAndServer | UriComponents.Path,
                UriFormat.Unescaped, StringComparison.OrdinalIgnoreCase) == 0;
    }

    public static bool SaveVerified(string url, bool selling, out string reason)
    {
        reason = "";
        string canonical = Canonical(url);
        if (canonical.Length == 0)
        {
            reason = "공식 HTTPS의 고유한 관리목록 경로만 저장할 수 있습니다. 로그인·홈·오류 화면이나 쿼리/해시 경로는 제외됩니다.";
            return false;
        }
        var data = Read();
        string other = selling ? data.Buy : data.Sell;
        if (string.Equals(canonical, other, StringComparison.OrdinalIgnoreCase))
        {
            reason = "구매와 판매 관리목록이 같은 경로입니다. 구분 가능한 실제 주소를 확인해야 합니다.";
            return false;
        }
        if (selling) data.Sell = canonical;
        else data.Buy = canonical;
        try
        {
            Directory.CreateDirectory(Settings.UserDirectory);
            string temp = StorePath + ".tmp";
            File.WriteAllText(temp, JsonSerializer.Serialize(data));
            File.Move(temp, StorePath, overwrite: true);
            return true;
        }
        catch (Exception ex)
        {
            reason = "사이트 경로 저장 실패: " + ex.GetType().Name;
            return false;
        }
    }
}
