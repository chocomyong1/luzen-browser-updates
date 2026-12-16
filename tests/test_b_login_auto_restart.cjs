'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const src = n => fs.readFileSync(path.join(__dirname,'../AppSource',n),'utf8').replace(/\r\n/g,'\n');
const alert = src('AutomationForm.HourlyQuota.cs');
const safety = src('AutomationForm.cs');
const relaunch = src('RecoveryRelaunch.cs');
const restart = src('MainForm.RecoveryRestart.cs');
const program = src('Program.cs');
const boot = src('MainForm.WindowsStartup.cs');
const split = src('MainForm.SplitView.cs');
const host = src('MainForm.cs');

// Generic management-page failures still never trigger a restart.
// Settled explicit login rejection after separate repair attempts may.
const event = alert.split('private void ConnectionRecoveryProbeFailed(')[1]
  .split('private void NotifyAutomationIssue(')[0];
assert.match(event, /_schedulerRunning && _failedConnectionRecoveryProbes >= 2/);
assert.match(event, /NotifyAutomationIssue\(category, details\)/);
assert.match(event, /kind == "browser-hang"/);
assert.match(event, /if \(browserHung\)/);
assert.doesNotMatch(event, /repeatedOwnListFailure|kind == "login" \|\| kind == "B VPN"/);
const official = src('MyListingsImport.cs'), auth = src('ItemManiaLogin.cs');
assert.match(official, /uri\.Host\.Equals\("itemmania\.net"/);
assert.match(official, /uri\.Host\.Equals\("itemmania\.com"/);
assert.match(auth, /uri\.Host\.Equals\("itemmania\.net"/);
assert.doesNotMatch(event, /repeatedOwnListFailure|kind == "login" \|\| kind == "B VPN"/);
assert.match(event, /if \(browserHung\)/);
assert.match(event, /_failedConnectionRecoveryProbes >= 6/);
assert.match(event, /PersistentLoginRecoveryFailed\?\.Invoke\(\)/);
assert.doesNotMatch(event, /제출 결과 확인 필요|사이트 재제출 보류/);
assert.match(host, /InitializeRecoveryRestart\(\)/);
assert.match(restart, /_moduleA\.PersistentLoginRecoveryFailed \+= \(\) => OnPersistentLoginRecoveryFailed\("A"\)/);
assert.match(restart, /_moduleB\.PersistentLoginRecoveryFailed \+= \(\) => OnPersistentLoginRecoveryFailed\("B"\)/);
assert.doesNotMatch(restart, /"제출 결과 확인 필요".*PersistentLoginRecoveryFailed/);

// Never restart in the middle of an ambiguous submit. Preserve review flags
// and exact site listing IDs across a clean process close.
assert.match(safety, /internal bool CanSafelyRestartAfterRecovery =>/);
assert.match(safety, /!_submissionVerificationPending/);
assert.match(safety, /_currentlyExecutingJob is null/);
assert.match(safety, /_activeSitePriceJob is null/);
assert.match(safety, /_ownedListRecoveryRun is null/);
assert.match(restart, /_moduleA\.PauseAutomationFromHeader\(\)/);
assert.match(restart, /_moduleB\.PauseAutomationFromHeader\(\)/);
assert.match(restart, /_moduleC\.PauseAutomationFromHeader\(\)/);
assert.match(restart, /!_moduleA\.CanSafelyRestartAfterRecovery/);
assert.match(restart, /!_moduleB\.CanSafelyRestartAfterRecovery/);
assert.match(restart, /!_moduleC\.CanSafelyRestartAfterRecovery/);
assert.match(restart, /_moduleA\.SaveListings\(\)/);
assert.match(restart, /_moduleB\.SaveListings\(\)/);
assert.match(restart, /_moduleC\.SaveListings\(\)/);
assert.match(restart, /RecoveryRelaunch\.TryStartHelper\(_recoveryRestartTargets/);
assert.match(restart, /Close\(\)/);
assert.doesNotMatch(restart, /job\.RequiresReview = false|job\.ListingNumber =|Process\.Kill\(/);

// A separate helper waits for the *old* process to exit; no mutex collision,
// shell injection, forced kill, or restart storm.
assert.match(program, /--recovery-relaunch-helper/);
assert(program.indexOf('--recovery-relaunch-helper') < program.indexOf('new Mutex('));
assert.match(program, /--recovery-resume/);
assert.match(relaunch, /MinimumGap = TimeSpan\.FromMinutes\(15\)/);
assert.match(relaunch, /Window = TimeSpan\.FromHours\(1\)/);
assert.match(relaunch, /MaxPerHour = 2/);
assert.match(relaunch, /File\.Move\(temporary, HistoryPath, overwrite: true\)/);
assert.match(relaunch, /!parent\.WaitForExit\(90_000\)/);
assert.match(relaunch, /helper\.ArgumentList\.Add\("--recovery-relaunch-helper"\)/);
assert.match(relaunch, /info\.ArgumentList\.Add\("--recovery-resume"\)/);
assert.doesNotMatch(relaunch, /Process\.Kill\(|cmd\.exe|powershell\.exe|UseShellExecute = true/);

// Relaunch only systems that WERE actually running; verify B's independent
// IP again. Keep an unreadable B route paused instead of falling back to A.
assert.match(restart, /_moduleA\.IsAutomationRunning \? "A" : ""/);
assert.match(restart, /_moduleB\.IsAutomationRunning \? "B" : ""/);
assert.match(restart, /_moduleC\.IsAutomationRunning \? "C" : ""/);
assert.match(restart, /if \(targets\.Contains\('A'\)\) _moduleA\.StartAutomationAfterRecovery\(\)/);
assert.match(restart, /bReady = await EnsureBReadyAsync\(silentStartup: true\)/);
assert.match(restart, /else ScheduleBootBRetry\(\)/);
assert.match(boot, /if \(RecoveryRelaunch\.IsValidRecoveryTargets\(_recoveryResumeTargets\)\)/);
assert.match(boot, /if \(IsRecoveryResumeTarget\("B"\)\) _moduleB\.StartAutomationAfterRecovery\(\)/);
assert.match(split, /IsRecoveryResumeTarget\("B"\)/);
const settled = alert.split('private void RecordSettledLoginRepairFailure()')[1].split('private static string SubmissionReviewAlertKey')[0];
for (const guard of ['_siteStructureSuspected', '_officialCertificateFailed', '_visibleSiteLoginOpen', 'RequiresManualVerification', 'HasConfiguredAutoLogin', 'HasAttemptedRecoveryHomepage', 'RecoveryHomepageCoolingDown', 'IsRouteVerified("B")']) assert(settled.includes(guard), guard);
assert.match(settled, /!_loginRepairFailures\.Record\(_autoLogin\.RecoveryAttemptUtc\)\) return/);
assert.match(settled, /_loginRepairFailures\.ShouldRestart/);
assert.match(settled, /PersistentLoginRecoveryFailed\?\.Invoke\(\)/);
const rejection = safety.split('catch (OwnedListLoginPendingException ex) when (_schedulerRunning)')[1].split('catch (OperationCanceledException) when (loginCheck.IsCancellationRequested)')[0];
assert(rejection.indexOf('RecordSettledLoginRepairFailure()') >= 0);
assert(rejection.indexOf('RecordSettledLoginRepairFailure()') < rejection.indexOf('RecoverOfficialSessionAsync('));
assert.match(rejection, /if \(!_schedulerRunning\) return/);
assert.match(relaunch, /targets!\.Contains\('A'\) \|\| targets\.Contains\('B'\)/);
assert.match(program, /RecoveryRelaunch\.IsValidRecoveryTargets\(args\[1\]\)/);
assert.match(host, /RecoveryRelaunch\.IsValidRecoveryTargets\(recoveryResumeTargets\)/);
assert.match(safety, /StartAutomationAfterRecovery\(\)[\s\S]*?_loginRecoveryPauseUntilUtc = DateTime.UtcNow.AddSeconds\(5\)/);
assert.match(restart, /_recoveryRestartDeadlineUtc = DateTime.UtcNow.AddMinutes\(3\)/);
console.log('PASS A/B settled explicit login rejection, restart gates, saved targets, verified route and zero-submit recovery');

