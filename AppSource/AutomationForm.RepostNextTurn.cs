using System;
using System.Linq;

namespace LuzenBrowserReplica;

internal sealed partial class AutomationForm
{
    // A repost updates an already verified 16-digit registration number.
    // It is NOT safe to treat a NEW listing or a pending PRICE edit the same
    // way: either one could create a duplicate or change unintended data.
    private static bool IsRetryableExistingRepostHold(ListingJob job)
    {
        if (!job.Enabled || !job.RequiresReview ||
            (!job.InitialCompleted && !job.ImportedFromSite) ||
            EffectiveOperation(job) != "재등록" ||
            !ListingIdentity.HasNumber(job.ListingNumber) ||
            !MyListingsImport.IsOwnedListUrl(OwnedListUrlFor(job)) ||
            !string.IsNullOrWhiteSpace(job.PendingSitePriceTarget) ||
            !string.IsNullOrWhiteSpace(job.PriceEditSiteTitleSnapshot))
            return false;

        return job.LastStatus is "제출 중: 결과 확인 필요"
            or "제출 결과 확인 필요"
            or "중지됨 (사이트 확인 필요)"
            or "사이트 재등록 시각 재확인 필요";
    }

    // Never claim that the uncertain POST succeeded. Only release the
    // legacy indefinite HOLD; the ordinary scheduler must locate the SAME
    // authenticated owned-list ID again before it may click its repost
    // control. Missing ID/login/incorrect account still blocks submission.
    private bool MoveUncertainRepostToNextTurn(ListingJob job, bool startup = false)
    {
        if (!IsRetryableExistingRepostHold(job)) return false;

        DateTime now = DateTime.UtcNow;
        DateTime attempt = job.PendingRepostAttemptUtc ?? now;
        DateTime minNext = now.AddSeconds(Math.Max(60, _config.MinimumServerSeconds));
        DateTime scheduled = attempt.AddMinutes(Math.Max(1, job.IntervalMinutes));

        job.RequiresReview = false;
        job.PendingRepostBeforeStamp = "";
        job.PendingRepostAttemptUtc = null;
        job.NextDueUtc = scheduled > minNext ? scheduled : minNext;
        job.LastStatus = "재등록 결과 미확정 · 다음 순번 대기";
        ClearSubmissionReviewAlert(job);
        if (!startup)
        {
            _config.Jobs = _jobs.ToList();
            _config.Save();
            AppendLog($"기존글 보류 대신 다음 재등록 예약: {job.Server} · {job.ListingNumber} · {job.NextDueLocal} · 성공 여부 미확정");
        }
        return true;
    }
}
