'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname, '..', 'AppSource', name), 'utf8');
const state = read('AutomationModels.cs');
const alerts = read('AutomationForm.HourlyQuota.cs');
const scheduler = read('AutomationForm.cs');

// A/B/C have separate automation.json settings. Persistent bool survives
// automatic B relaunches; no 15-minute resend of the same incident.
assert.match(state, /public bool ConnectionOutageAlertSent \{ get; set; \}/);
const send = alerts.slice(alerts.indexOf('private void NotifyAutomationIssue('),
    alerts.indexOf('private static bool IsTransientConnectionIssue('));
assert.match(send, /if \(IsTransientConnectionIssue\(category\)\)[\s\S]*?if \(_config\.ConnectionOutageAlertSent\) return;[\s\S]*?_config\.ConnectionOutageAlertSent = true;[\s\S]*?_config\.Save\(\)/);
assert(send.indexOf('_config.Save();') < send.indexOf('_ = SendAutomationIssueAsync(message)'),
    'persist suppression before attempting to send');
assert.match(send, /_lastTelegramIssueUtc.TryGetValue\(key, out var last\)/);

const reset = alerts.slice(alerts.indexOf('private void ResetConnectionRecoveryProbes()'),
    alerts.indexOf('private void ConnectionRecoveryProbeFailed('));
assert.match(reset, /private void ResetConnectionRecoveryProbes\(\)/);
assert.match(reset, /if \(!_config.ConnectionOutageAlertSent\) return;[\s\S]*?_config.ConnectionOutageAlertSent = false;[\s\S]*?_config.Save\(\)/);
const tick = scheduler.slice(scheduler.indexOf('private async Task SchedulerTickAsync()'),
    scheduler.indexOf('private async Task ExecuteJobAsync('));
assert.match(tick, /ConnectionRecoverySucceeded\(\)/);
assert.match(tick, /VerifyOwnedListReadableAsync\([^)]+\) && _schedulerRunning/);
assert.match(tick, /ConnectionRecoveryProbeFailed\(/);
const beginning = scheduler.slice(scheduler.indexOf('private void StartScheduler('),
    scheduler.indexOf('private bool CanRunNow('));
assert.match(beginning, /ResetConnectionRecoveryProbes\(\)/);
assert.doesNotMatch(beginning, /ConnectionRecoverySucceeded\(\)/);
assert.match(alerts, /if \(!_config.ConnectionOutageAlertSent\)\s*NotifyAutomationIssue\(category, details\)/);
assert.match(alerts, /_failedConnectionRecoveryProbes >= 2/);
assert.match(alerts, /PersistentLoginRecoveryFailed\?\.Invoke\(\)/);
console.log('PASS persisted per-system connection incident alert: only once until verified own-list readback, including after relaunch');
