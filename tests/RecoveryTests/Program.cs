using LuzenBrowserReplica;

static void Check(bool ok, string label)
{
    if (!ok) throw new Exception(label);
}

var tracker = new LoginRecoveryAttemptTracker();
var first = new DateTime(2026, 12, 16, 0, 0, 0, DateTimeKind.Utc);
Check(!tracker.Record(DateTime.MinValue), "no recovery attempt");
Check(tracker.Record(first) && tracker.Count == 1 && !tracker.ShouldRestart, "first attempt never restarts");
Check(!tracker.Record(first) && tracker.Count == 1, "duplicate readback not counted");
Check(!tracker.Record(first.AddSeconds(-1)) && tracker.Count == 1, "stale readback not counted");
Check(tracker.Record(first.AddMinutes(2)) && tracker.ShouldRestart, "second distinct settled attempt requests restart");
tracker.Reset();
Check(tracker.Count == 0 && !tracker.ShouldRestart, "authenticated success or manual stop clears failures");
Check(tracker.Record(first) && !tracker.ShouldRestart, "fresh incident starts at one");

foreach (var targets in new[] { "A", "B", "AB", "AC", "BC", "ABC" })
    Check(RecoveryRelaunch.IsValidRecoveryTargets(targets), "resume valid " + targets);
foreach (var targets in new string?[] { null, "", "C", "AA", "BB", "AX", "ABCD", "a", "--resume" })
    Check(!RecoveryRelaunch.IsValidRecoveryTargets(targets), "reject invalid " + targets);

// Required by the real helper; no process launch or user filesystem access.
Console.WriteLine("PASS actual recovery attempt tracker and exact A/B/C target validation");

namespace LuzenBrowserReplica
{
    internal static class Settings
    {
        public static string UserDirectory => throw new InvalidOperationException("No real settings in unit test");
    }
}
