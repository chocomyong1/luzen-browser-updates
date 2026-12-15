using System;
using System.Linq;

namespace LuzenBrowserReplica;

internal sealed partial class AutomationForm
{
    // A row-scoped click and a free confirmation prompt do not prove the
    // server accepted this repost. Keep the persisted pre-submit checkpoint
    // until the SAME owned registration number has a newer site timestamp.
    private static bool IsPendingRepostReadback(ListingJob job) =>
        job.Enabled && job.RequiresReview &&
        EffectiveOperation(job) == "재등록" &&
        ListingIdentity.HasNumber(job.ListingNumber) &&
        MyListingsImport.IsOwnedListUrl(OwnedListUrlFor(job)) &&
        job.PendingRepostAttemptUtc.HasValue &&
        !string.IsNullOrWhiteSpace(job.PendingRepostBeforeStamp) &&
        string.IsNullOrWhiteSpace(job.PendingSitePriceTarget) &&
        string.IsNullOrWhiteSpace(job.PriceEditSiteTitleSnapshot);

    private bool HoldUnverifiedRepostForReadback(ListingJob job)
    {
        if (!IsPendingRepostReadback(job)) return false;
        job.RequiresReview = true;
        job.NextDueUtc = DateTime.MaxValue;
        job.LastStatus = "재등록 결과 미확정 · 조회만 재확인 대기";
        if (_schedulerRunning && _nextPendingReviewUtc == DateTime.MaxValue)
            _nextPendingReviewUtc = DateTime.UtcNow.AddMinutes(1);
        AppendLog($"재등록 미확정 · 같은 등록번호 재제출 금지: {job.Server} · {job.ListingNumber} · " +
            "등록시간 변경 또는 사이트 성공 응답 확인 전에는 다시 누르지 않습니다.");
        return true;
    }

    // v22.3.67 intentionally erased the pre-submit timestamp and scheduled
    // unknown repost outcomes for another POST. Those legacy records have NO
    // trustworthy checkpoint left; quarantine them instead of guessing success.
    private static bool QuarantineLegacyUncertainRepost(ListingJob job)
    {
        if (job.LastStatus != "재등록 결과 미확정 · 다음 순번 대기" ||
            EffectiveOperation(job) != "재등록" ||
            !ListingIdentity.HasNumber(job.ListingNumber)) return false;

        job.RequiresReview = true;
        job.NextDueUtc = DateTime.MaxValue;
        job.LastStatus = "이전 버전 재등록 결과 미확정 · 사이트 확인 필요";
        return true;
    }
}
