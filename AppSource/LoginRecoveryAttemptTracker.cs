using System;

namespace LuzenBrowserReplica;

// The caller must establish explicit login-required evidence after the
// recovery homepage cooldown. A readback may see the same failed attempt
// multiple times; it can never spend two slots for that one attempt.
internal sealed class LoginRecoveryAttemptTracker
{
    private DateTime _lastCountedUtc;
    public int Count { get; private set; }
    public bool ShouldRestart => Count >= 2;

    public bool Record(DateTime attemptUtc)
    {
        if (attemptUtc == DateTime.MinValue || attemptUtc <= _lastCountedUtc)
            return false;
        _lastCountedUtc = attemptUtc;
        Count++;
        return true;
    }

    public void Reset()
    {
        Count = 0;
        _lastCountedUtc = DateTime.MinValue;
    }
}
