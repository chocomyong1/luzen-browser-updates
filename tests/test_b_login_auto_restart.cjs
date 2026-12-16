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

// Ordinary login redirects do not restart immediately. After two failed
// read-only checks on B's verified route the safe recovery helper may restart.
// Manual authentication and unverified VPN routes must remain paused.
const event = alert.split('private void ConnectionRecoveryProbeFailed(')[1]
  .split('private void NotifyAutomationIssue(')[0];
assert.match(event, /_schedulerRunning && _failedConnectionRecoveryProbes >= 2/);
assert.match(event, /NotifyAutomationIssue\(category, details\)/);
assert.match(event, /kind == "login" \|\| kind == "B VPN"/);
assert.match(event, /verifiedRoute && !manualAuthRequired/);
assert.match(event, /accountReady && authNavigationSettled/);
assert.match(event, /_autoLogin\?\.HasConfiguredAutoLogin == true/);
assert.match(event, /_autoLogin\?\.RecoveryHomepageCoolingDown != true/);
assert.match(event, /DualSystemNetwork\.IsRouteVerified\("B"\)/);
assert.match(event, /_autoLogin\?\.RequiresManualVerification == true/);
assert.match(event, /kind == "browser-hang"/);
assert.match(event, /_failedConnectionRecoveryProbes >= 6/);
assert.match(event, /if \(repeatedOwnListFailure \|\| browserHung\)/);
assert.match(event, /PersistentLoginRecoveryFailed\?\.Invoke\(\)/);
assert.doesNotMatch(event, /제출 결과 확인 필요|사이트 재제출 보류/);
assert.match(host, /InitializeRecoveryRestart\(\)/);
assert.match(restart, /_moduleB\.PersistentLoginRecoveryFailed \+= OnBPersistentLoginRecoveryFailed/);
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
assert.match(restart, /if \(targets\.Contains\('A'\)\) _moduleA\.StartAutomationOnBoot\(\)/);
assert.match(restart, /bReady = await EnsureBReadyAsync\(silentStartup: true\)/);
assert.match(restart, /else ScheduleBootBRetry\(\)/);
assert.match(boot, /if \(IsRecoveryResumeTarget\("B"\)\)/);
assert.match(split, /IsRecoveryResumeTarget\("B"\)/);
console.log('PASS B verified route repeated own-list failure triggers safe bounded relaunch; manual auth and unverified VPN do not');
