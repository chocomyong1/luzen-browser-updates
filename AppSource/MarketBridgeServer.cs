using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.Sockets;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;

namespace LuzenBrowserReplica;

// Only read-only market observations cross this boundary.
// ItemMania credentials, Telegram tokens and submission actions
// never enter the bridge. The HTTP listener binds to 127.0.0.1 only.
internal sealed class MarketBridgeSnapshot
{
    public int Schema { get; set; }
    public long ObservedAt { get; set; }
    public int EligiblePosts { get; set; }
    public int OwnPosts { get; set; }
    public List<MarketBridgeRow> Rows { get; set; } = new();
    // Telegram-confirmed per-post alerts. Historic market highs do not
    // authorize automatic site price changes.
    public List<MarketPriceAlert> PriceAlerts { get; set; } = new();
}

internal sealed class MarketPriceAlert
{
    public string Id { get; set; } = "";
    public string Server { get; set; } = "";
    public string Level { get; set; } = "";
    public long Price { get; set; }
    public long OwnPrice { get; set; }
    public string ListingNumber { get; set; } = "";
    public long SentAt { get; set; }
}

internal sealed class MarketBridgeRow
{
    public string Server { get; set; } = "";
    public string Level { get; set; } = "";
    public long Highest { get; set; }
    // Explicitly populated by Gem Tracker v2.8.9.5+. Unlike the legacy
    // Highest field, this proves the tracker excluded known owned listing IDs.
    // Zero for older scripts: do not infer a competitor price from them.
    public long CompetitorHighest { get; set; }
    public string CompetitorListingNumber { get; set; } = "";
    public long Median { get; set; }
    public long? NormalMax { get; set; }
    public long? MyPrice { get; set; }
    public int Distinct { get; set; }
    public int Total { get; set; }
    public int HighCount { get; set; }
    public string Basis { get; set; } = "";
}

internal sealed class MarketBridgeServer : IDisposable
{
    public const int DefaultPort = 47831;
    private const int MaxHeaderBytes = 8192;
    private const int MaxBodyBytes = 65536;
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    private readonly string _token;
    private readonly int _port;
    private readonly CancellationTokenSource _stop = new();
    private TcpListener? _listener;
    private Task? _acceptTask;
    public int ListeningPort { get; private set; }
    public event Action<MarketBridgeSnapshot>? SnapshotReceived;

    public MarketBridgeServer(string token, int port = DefaultPort)
    {
        if (token.Length != 64 || !token.All(Uri.IsHexDigit))
            throw new ArgumentException("유효한 연결 코드를 입력해 주세요.", nameof(token));
        _token = token;
        _port = port;
    }

    public static string LoadOrCreateToken(string path)
    {
        if (File.Exists(path))
        {
            string previous = File.ReadAllText(path).Trim();
            if (previous.Length == 64 && previous.All(Uri.IsHexDigit)) return previous;
        }
        string value = Convert.ToHexString(RandomNumberGenerator.GetBytes(32)).ToLowerInvariant();
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        File.WriteAllText(path, value);
        return value;
    }

    public void Start()
    {
        if (_listener is not null) return;
        var listener = new TcpListener(IPAddress.Loopback, _port);
        listener.Start(8);
        _listener = listener;
        ListeningPort = ((IPEndPoint)listener.LocalEndpoint).Port;
        _acceptTask = AcceptLoopAsync(listener, _stop.Token);
    }

    private async Task AcceptLoopAsync(TcpListener listener, CancellationToken stop)
    {
        while (!stop.IsCancellationRequested)
        {
            try
            {
                TcpClient client = await listener.AcceptTcpClientAsync(stop);
                _ = ServeAsync(client, stop); // Never block the UI or the accept loop.
            }
            catch (OperationCanceledException) when (stop.IsCancellationRequested) { break; }
            catch (ObjectDisposedException) when (stop.IsCancellationRequested) { break; }
            catch (SocketException) when (stop.IsCancellationRequested) { break; }
            catch (SocketException)
            {
                try { await Task.Delay(500, stop); }
                catch (OperationCanceledException) { break; }
            }
        }
    }

    private async Task ServeAsync(TcpClient client, CancellationToken stop)
    {
        using (client)
        using (var deadline = CancellationTokenSource.CreateLinkedTokenSource(stop))
        {
            deadline.CancelAfter(TimeSpan.FromSeconds(5));
            try
            {
                using NetworkStream stream = client.GetStream();
                byte[] buffer = new byte[MaxHeaderBytes + MaxBodyBytes + 4];
                int count = 0;
                int headerEnd = -1;
                while (headerEnd < 0 && count <= MaxHeaderBytes)
                {
                    int n = await stream.ReadAsync(buffer.AsMemory(count, buffer.Length - count), deadline.Token);
                    if (n == 0) return;
                    count += n;
                    headerEnd = FindHeaderEnd(buffer, count);
                }
                if (headerEnd < 0 || headerEnd > MaxHeaderBytes)
                { await RespondAsync(stream, 431, "Headers Too Large", deadline.Token); return; }

                string[] lines = Encoding.ASCII.GetString(buffer, 0, headerEnd).Split("\r\n");
                // Tampermonkey pairs itself with the already-running VANTA instance.
                // A custom header prevents ordinary websites from reading the secret:
                // browser fetch would need a CORS preflight, which we never allow.
                // Only the loopback host is accepted (also protects against DNS rebinding).
                if (lines.Length > 0 && lines[0] == "GET /pair HTTP/1.1")
                {
                    if (Header(lines, "X-Vanta-Client") != "gem-tracker" ||
                        Header(lines, "Host") != $"127.0.0.1:{ListeningPort}")
                    { await RespondAsync(stream, 403, "Forbidden", deadline.Token); return; }
                    byte[] body = JsonSerializer.SerializeToUtf8Bytes(new { protocol = 1, token = _token });
                    byte[] response = Encoding.ASCII.GetBytes(
                        $"HTTP/1.1 200 OK\r\nContent-Type: application/json; charset=utf-8\r\n" +
                        $"Content-Length: {body.Length}\r\nConnection: close\r\nCache-Control: no-store\r\n\r\n");
                    await stream.WriteAsync(response.AsMemory(), deadline.Token);
                    await stream.WriteAsync(body.AsMemory(), deadline.Token);
                    return;
                }
                if (lines.Length == 0 || lines[0] != "POST /market HTTP/1.1")
                { await RespondAsync(stream, 404, "Not Found", deadline.Token); return; }
                string? lengthHeader = Header(lines, "Content-Length");
                if (!int.TryParse(lengthHeader, out int length) || length < 2 || length > MaxBodyBytes)
                { await RespondAsync(stream, 413, "Invalid Length", deadline.Token); return; }
                string? supplied = Header(lines, "X-Vanta-Token");
                if (!ValidToken(supplied))
                { await RespondAsync(stream, 401, "Unauthorized", deadline.Token); return; }

                int bodyStart = headerEnd + 4;
                while (count - bodyStart < length)
                {
                    int remaining = length - (count - bodyStart);
                    int n = await stream.ReadAsync(buffer.AsMemory(count, remaining), deadline.Token);
                    if (n == 0) return;
                    count += n;
                }
                MarketBridgeSnapshot? snapshot;
                try
                {
                    snapshot = JsonSerializer.Deserialize<MarketBridgeSnapshot>(
                        buffer.AsSpan(bodyStart, length), JsonOptions);
                }
                catch (JsonException) { snapshot = null; }
                if (!ValidSnapshot(snapshot))
                { await RespondAsync(stream, 422, "Invalid Market Snapshot", deadline.Token); return; }

                SnapshotReceived?.Invoke(snapshot!);
                await RespondAsync(stream, 204, "No Content", deadline.Token);
            }
            catch (OperationCanceledException) { } // Closed, slow or incomplete local request.
            catch (IOException) { }
            catch (SocketException) { }
            catch (ObjectDisposedException) { }
            catch (Exception) { } // Malformed localhost traffic must never stop registration.
        }
    }

    private bool ValidToken(string? supplied)
    {
        if (supplied is null || supplied.Length != _token.Length) return false;
        return CryptographicOperations.FixedTimeEquals(
            Encoding.ASCII.GetBytes(supplied), Encoding.ASCII.GetBytes(_token));
    }

    private static bool ValidSnapshot(MarketBridgeSnapshot? snapshot)
    {
        if (snapshot is null || snapshot.Schema != 1 || snapshot.Rows is null ||
            snapshot.PriceAlerts is null || snapshot.PriceAlerts.Count > 100 ||
            snapshot.Rows.Count > 300 || snapshot.EligiblePosts is < 0 or > 100000 ||
            snapshot.OwnPosts is < 0 or > 100000) return false;
        long now = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
        if (snapshot.ObservedAt < now - 5 * 60_000 || snapshot.ObservedAt > now + 2 * 60_000) return false;
        foreach (var row in snapshot.Rows)
        {
            if (row is null || string.IsNullOrWhiteSpace(row.Server) || row.Server.Length > 40 ||
                row.Level is not ("8" or "9" or "10") ||
                row.Highest is <= 0 or > 1_000_000_000 ||
                row.CompetitorHighest is < 0 or > 1_000_000_000 ||
                row.CompetitorHighest > row.Highest ||
                row.CompetitorListingNumber is null ||
                (row.CompetitorListingNumber.Length != 0 && (row.CompetitorHighest == 0 ||
                    row.CompetitorListingNumber.Length != 16 ||
                    row.CompetitorListingNumber.Any(c => c is < '0' or > '9'))) ||
                row.Median is < 0 or > 1_000_000_000 ||
                row.NormalMax is < 0 or > 1_000_000_000 ||
                row.MyPrice is < 0 or > 1_000_000_000 ||
                row.Distinct is < 0 or > 100000 || row.Total is < 0 or > 100000 ||
                row.HighCount is < 0 or > 100000 || row.Basis is null || row.Basis.Length > 40) return false;
        }
        // A displayed "highest" (e.g. 95,000) is NOT an alert price
        // (e.g. 68,100). Enforce fresh source event + exact competitor ID.
        foreach (var alert in snapshot.PriceAlerts)
        {
            if (alert is null || alert.Id is null || alert.Id.Length is < 1 or > 96 ||
                !alert.Id.All(c => char.IsAsciiLetterOrDigit(c) || c is '-' or '_') ||
                string.IsNullOrWhiteSpace(alert.Server) || alert.Server.Length > 40 ||
                alert.Level is not ("8" or "9" or "10") ||
                alert.Price is < 1000 or > 1_000_000_000 || alert.Price % 10 != 0 ||
                alert.OwnPrice is < 1000 or > 1_000_000_000 || alert.Price <= alert.OwnPrice ||
                alert.ListingNumber is not { Length: 16 } ||
                alert.ListingNumber.Any(c => c is < '0' or > '9') ||
                alert.SentAt < now - 30 * 60_000 || alert.SentAt > now + 15_000)
                return false;
        }
        return true;
    }

    private static string? Header(string[] lines, string name)
    {
        foreach (string line in lines.Skip(1))
        {
            int split = line.IndexOf(':');
            if (split > 0 && line[..split].Equals(name, StringComparison.OrdinalIgnoreCase))
                return line[(split + 1)..].Trim();
        }
        return null;
    }

    private static int FindHeaderEnd(byte[] data, int count)
    {
        for (int i = 0; i < count - 3; i++)
            if (data[i] == 13 && data[i + 1] == 10 && data[i + 2] == 13 && data[i + 3] == 10)
                return i;
        return -1;
    }

    private static Task RespondAsync(NetworkStream stream, int code, string reason, CancellationToken token)
    {
        byte[] bytes = Encoding.ASCII.GetBytes($"HTTP/1.1 {code} {reason}\r\nContent-Length: 0\r\nConnection: close\r\nCache-Control: no-store\r\n\r\n");
        return stream.WriteAsync(bytes.AsMemory(), token).AsTask();
    }

    public void Dispose()
    {
        if (_stop.IsCancellationRequested) return;
        _stop.Cancel();
        _listener?.Stop();
        _stop.Dispose();
    }
}
