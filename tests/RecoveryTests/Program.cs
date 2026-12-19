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

// Actual shipped date policy: same active ID, old minute and full quiet period.
var attempt = new DateTime(2026, 12, 19, 1, 54, 10, DateTimeKind.Utc);
var row = new OwnedListRepostResult { Status = "found", Stamp = "12-19 10:27" };
Check(!OwnedListRepost.CanScheduleAfterQuietReadback(row, row.Stamp, attempt, attempt.AddMinutes(29), 30), "no immediate replay");
Check(OwnedListRepost.CanScheduleAfterQuietReadback(row, row.Stamp, attempt, attempt.AddHours(6), 30), "old holds eligible");
Check(!OwnedListRepost.CanScheduleAfterQuietReadback(row, row.Stamp, attempt, attempt.AddMinutes(45), 60), "long interval respected");
Check(!OwnedListRepost.CanScheduleAfterQuietReadback(row, "12-19 10:26", attempt, attempt.AddHours(6), 30), "changed stamp not old quiet read");
row.Stamp = "12-19 10:54";
Check(!OwnedListRepost.CanScheduleAfterQuietReadback(row, row.Stamp, attempt, attempt.AddHours(6), 30), "same attempt minute ambiguous");
row.Status = "not-found"; row.Stamp = "12-19 10:27";
Check(!OwnedListRepost.CanScheduleAfterQuietReadback(row, row.Stamp, attempt, attempt.AddHours(6), 30), "missing listing blocked");
row.Status = "found"; row.Stamp = "invalid";
Check(!OwnedListRepost.CanScheduleAfterQuietReadback(row, row.Stamp, attempt, attempt.AddHours(6), 30), "invalid stamp blocked");
Console.WriteLine("PASS actual quiet recurring repost recovery policy");

// Regression from the real Dec 19 log: row was 09:58, clicked at
// 11:19:00 KST, exact same ID read back 11:18 at 11:19:14.
var boundary = new DateTime(2026, 12, 19, 2, 19, 0, DateTimeKind.Utc);
var confirmedRow = new OwnedListRepostResult { Status = "found", Stamp = "12-19 11:18" };
Check(OwnedListRepost.ConfirmsAttempt(confirmedRow, "12-19 09:58", boundary, boundary.AddSeconds(14)), "one-minute website clock lag is a confirmed exact-ID update");
Check(!OwnedListRepost.ConfirmsAttempt(confirmedRow, "12-19 11:18", boundary, boundary.AddSeconds(14)), "unchanged is never success");
Check(!OwnedListRepost.ConfirmsAttempt(confirmedRow, "12-19 11:19", boundary, boundary.AddSeconds(14)), "older than pre-click stamp is not success");
Check(!OwnedListRepost.ConfirmsAttempt(confirmedRow, "12-19 09:58", boundary, boundary.AddSeconds(-1)), "observation before attempt is invalid");
confirmedRow.Stamp = "12-19 11:17";
Check(!OwnedListRepost.ConfirmsAttempt(confirmedRow, "12-19 09:58", boundary, boundary.AddSeconds(14)), "two-minute-old update is not proof");
confirmedRow.Stamp = "12-19 11:19";
Check(OwnedListRepost.ConfirmsAttempt(confirmedRow, "12-19 09:58", boundary, boundary.AddSeconds(14)), "same-minute update remains success");
confirmedRow.Stamp = "12-19 11:20";
Check(!OwnedListRepost.ConfirmsAttempt(confirmedRow, "12-19 09:58", boundary, boundary.AddSeconds(14)), "future display is not proof");
confirmedRow.Status = "not-found"; confirmedRow.Stamp = "12-19 11:18";
Check(!OwnedListRepost.ConfirmsAttempt(confirmedRow, "12-19 09:58", boundary, boundary.AddSeconds(14)), "missing exact row never confirms");
confirmedRow.Status = "found"; confirmedRow.Stamp = "12-31 23:59";
var midnight = new DateTime(2026, 12, 31, 15, 0, 0, DateTimeKind.Utc);
Check(OwnedListRepost.ConfirmsAttempt(confirmedRow, "12-31 22:20", midnight, midnight.AddSeconds(14)), "one-minute boundary across Korean New Year");
Console.WriteLine("PASS exact Dec 19 false-hold reproduction and strict timestamp boundaries");

namespace LuzenBrowserReplica
{
    internal static class SiteOwnedRoutes { public static string[] KnownPaths() => Array.Empty<string>(); }
    internal static class Settings
    {
        public static string UserDirectory => throw new InvalidOperationException("No real settings in unit test");
    }
}
