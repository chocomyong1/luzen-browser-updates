using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Text.Json;

namespace LuzenBrowserReplica;

// A recovery restart uses a second instance of this SAME signed executable
// only as a waiting helper. It never submits a listing and never kills a
// running process: the parent closes itself AFTER saving its own jobs.
internal static class RecoveryRelaunch
{
    private static string HistoryPath => Path.Combine(Settings.UserDirectory, "b-login-relaunch-history.json");
    private static readonly TimeSpan MinimumGap = TimeSpan.FromMinutes(15);
    private static readonly TimeSpan Window = TimeSpan.FromHours(1);
    private const int MaxPerHour = 2;

    public static bool IsValidTargets(string? targets) =>
        !string.IsNullOrEmpty(targets) && targets.Length <= 3 &&
        targets.All(c => c is 'A' or 'B' or 'C') &&
        targets.Distinct().Count() == targets.Length;

    public static bool IsValidRecoveryTargets(string? targets) =>
        IsValidTargets(targets) && (targets!.Contains('A') || targets.Contains('B'));

    // Failure to read or save restart history fails CLOSED: no restart storm.
    public static bool TryReserve(out string reason)
    {
        reason = "";
        try
        {
            Directory.CreateDirectory(Settings.UserDirectory);
            var now = DateTime.UtcNow;
            List<DateTime> recorded;
            try
            {
                recorded = JsonSerializer.Deserialize<List<DateTime>>(File.ReadAllText(HistoryPath)) ??
                    throw new InvalidDataException("재실행 기록이 비어 있습니다.");
            }
            catch (FileNotFoundException) { recorded = new(); }
            var recent = recorded.Where(t => t.Kind == DateTimeKind.Utc &&
                t <= now && now - t < Window).OrderBy(t => t).ToList();
            if (recent.Count > 0 && now - recent[^1] < MinimumGap)
            {
                reason = "15분 이내 중복 재실행 차단 · 로그인 복구 재확인 유지";
                return false;
            }
            if (recent.Count >= MaxPerHour)
            {
                reason = "한 시간에 자동 재실행 2회 제한 · 로그인 복구 재확인 유지";
                return false;
            }
            recent.Add(now);
            var temporary = HistoryPath + ".tmp";
            File.WriteAllText(temporary, JsonSerializer.Serialize(recent));
            File.Move(temporary, HistoryPath, overwrite: true);
            return true;
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or JsonException)
        {
            reason = "자동 재실행 안전 기록 오류 (" + ex.GetType().Name + ") · 재실행하지 않음";
            return false;
        }
    }

    public static bool TryStartHelper(string targets, out string reason)
    {
        reason = "";
        if (!IsValidRecoveryTargets(targets))
        {
            reason = "자동 재시작의 실행 대상 정보가 유효하지 않습니다.";
            return false;
        }
        try
        {
            var exe = Environment.ProcessPath ??
                throw new InvalidOperationException("VANTA 실행 파일을 찾을 수 없습니다.");
            if (!File.Exists(exe) ||
                !string.Equals(Path.GetFileName(exe), "LuzenBrowserReplica.exe", StringComparison.OrdinalIgnoreCase))
                throw new InvalidOperationException("VANTA 실행 파일이 아닙니다.");
            var helper = new ProcessStartInfo(exe)
            {
                UseShellExecute = false,
                CreateNoWindow = true,
                WorkingDirectory = Path.GetDirectoryName(exe)!
            };
            helper.ArgumentList.Add("--recovery-relaunch-helper");
            helper.ArgumentList.Add(Environment.ProcessId.ToString(System.Globalization.CultureInfo.InvariantCulture));
            helper.ArgumentList.Add(targets);
            using var process = Process.Start(helper) ??
                throw new InvalidOperationException("재실행 대기 프로세스를 시작하지 못했습니다.");
            return true;
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or InvalidOperationException or System.ComponentModel.Win32Exception)
        {
            reason = "재실행 대기 프로그램 시작 실패: " + ex.GetType().Name;
            return false;
        }
    }

    // This is executed BEFORE the GUI single-instance mutex is acquired.
    // The parent must exit cleanly within 90 seconds; do not force-kill it.
    public static void RunHelper(string[] args)
    {
        if (args.Length != 3 || !int.TryParse(args[1], out int parentId) ||
            parentId <= 0 || !IsValidRecoveryTargets(args[2])) return;
        try
        {
            using var parent = Process.GetProcessById(parentId);
            if (!parent.WaitForExit(90_000)) return;
        }
        catch (ArgumentException) { /* Parent already exited. */ }
        catch (InvalidOperationException) { /* Parent already exited. */ }
        catch (System.ComponentModel.Win32Exception) { return; }

        try
        {
            string exe = Environment.ProcessPath ?? "";
            if (!File.Exists(exe) ||
                !string.Equals(Path.GetFileName(exe), "LuzenBrowserReplica.exe", StringComparison.OrdinalIgnoreCase))
                return;
            var info = new ProcessStartInfo(exe)
            {
                UseShellExecute = false,
                WorkingDirectory = Path.GetDirectoryName(exe)!
            };
            info.ArgumentList.Add("--recovery-resume");
            info.ArgumentList.Add(args[2]);
            using var child = Process.Start(info);
        }
        catch (Exception) { /* Fail closed: no endless launcher loop. */ }
    }
}
