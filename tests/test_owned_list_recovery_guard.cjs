'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = name => fs.readFileSync(path.join(__dirname, '..', 'AppSource', name), 'utf8');
const runner = source('AutomationForm.cs');
const owned = source('AutomationForm.MyListings.cs');
const split = source('AutomationForm.SplitStatus.cs');

// Empty-looking pages are NOT proof that a listing is missing. The explicit
// unrendered-list error must become a system-level pre-submit cooldown.
assert.match(runner, /result\.Message\.Contains\("관리 목록의 물품 행이 끝내 표시되지 않았습니다"/);
const locate = runner.split('private async Task<OwnedListRepostResult> LocateOwnedListRepostAsync(')[1]
  ?.split('private static bool IsTransientOwnedListPageError(')[0] || '';
assert.match(locate, /if \(IsTransientOwnedListPageError\(row\)\)/);
assert.match(locate, /throw new OwnedListConnectivityPendingException/);
assert.match(locate, /if \(row\.Message\.Contains\("관리 목록에 로그인해야 합니다"/);
assert.match(locate, /throw new OwnedListLoginPendingException/);
const pendingA = runner.split('catch (OwnedListConnectivityPendingException ex) when (!submitted && _system != "B")')[1]
  ?.split('catch (OwnedListConnectivityPendingException ex) when (!submitted && _system == "B")')[0] || '';
assert.match(pendingA, /_ownedListRecoveryUtc = DateTime\.UtcNow\.AddSeconds\(90\)/);
assert.match(pendingA, /job\.NextDueUtc = _ownedListRecoveryUtc/);
assert.match(pendingA, /관리목록 표시 복구 대기 \(미제출\)/);
assert.doesNotMatch(pendingA, /RequiresReview = true|MarkAttempt|\.click\(|ExecuteStepAsync/);

const scheduler = runner.split('private async Task SchedulerTickAsync()')[1]
  ?.split('private async Task VerifyOneHeldListingInBackgroundAsync(')[0] || '';
assert.match(scheduler, /_ownedListRecoveryUtc != DateTime\.MinValue/);
assert.match(scheduler, /_ownedListRecoveryUtc = DateTime\.UtcNow\.AddMinutes\(2\)/);
assert.match(scheduler, /if \(await VerifyOwnedListReadableAsync\(check\.Token\) && _schedulerRunning\)/);
const probe = scheduler.split('private async Task<bool> VerifyOwnedListReadableAsync(')[1] || '';
assert.match(probe, /MyListingsImport\.SellListingsUrl : MyListingsImport\.BuyListingsUrl/);
assert.match(probe, /NavigateOwnedListAsync\(url, token\)/);
assert.match(probe, /MyListingsImport\.DecodePage\(raw\)/);
assert.match(probe, /page\.IsEmptyList/);
assert.match(probe, /저장된 등록번호를 확인할 수 없어 자동 재개하지 않습니다/);
assert.match(probe, /page\.Listings\.Count > 0 \|\| page\.VisibleRegistrationCount > 0/);
assert.match(probe, /if \(page\.LoginRequired\)/);
assert.doesNotMatch(probe, /\.click\(|ExecuteStepAsync|MarkAttempt|\.Submit\(/);
assert(scheduler.indexOf('_ownedListRecoveryUtc != DateTime.MinValue') < scheduler.indexOf('await ExecuteJobAsync(job, false)'),
  'A/C must check recovery before running the next job');
assert.match(runner, /_ownedListRecoveryRun\?\.Cancel\(\)/);
assert.match(owned, /if \(expectOwnedList && sawTransportFailure\)/);
// A complete scan of *exposed* links must not permanently disable a valid
// listing when the site only exposes the first pagination block.
assert.match(runner, /MissingAfterCompleteScan = false/);
assert.match(runner, /throw new OwnedListCoveragePendingException/);
assert.match(runner, /catch \(OwnedListCoveragePendingException ex\) when \(!submitted\)/);
const coverage = runner.split('catch (OwnedListCoveragePendingException ex) when (!submitted)')[1]
  ?.split('catch (OwnedListLoginPendingException ex)')[0] || '';
assert.match(coverage, /job\.NextDueUtc = DateTime\.UtcNow\.AddMinutes\(30\)/);
assert.match(coverage, /관리목록에서 미발견 · 30분 후 재확인 \(미제출\)/);
assert.doesNotMatch(coverage, /job\.Enabled = false|NotifyAutomationIssue|Submit|\.click\(/);
assert.doesNotMatch(runner, /"관리목록에 없음 · 자동 OFF"/);
assert.match(split, /관리목록 복구 대기/);
console.log('PASS system-wide unrendered-list cooldown, B VPN + DOM probe, manual stop and zero-submit recovery');


// Numeric pager fallback is scoped to the authenticated registered list.
// It will only click a unique explicit Next button near page numbers.
{
  const vm=require('node:vm');
  const script=owned.match(/internal const string OwnedListNextPageScript = """([\s\S]*?)""";/)[1];
  let clicks=0;
  const button=text=>({tagName:'BUTTON',textContent:text,isConnected:true,disabled:false,
    getClientRects:()=>[1],getAttribute:()=>null,closest:()=>null,click:()=>{clicks++}});
  const one=button('1'),two=button('2'),next=button('다음'),repost=button('재등록');
  const parent={tagName:'DIV',querySelectorAll:q=>q==='a[href]'?[]:[one,two,next]};
  next.parentElement=parent;
  const document={querySelectorAll:q=>q==='button'?[one,two,next,repost]:[]};
  const run=pathname=>vm.runInNewContext(script,{document,location:{protocol:'https:',hostname:'www.itemmania.com',pathname}});
  assert.equal(run('/myroom/buy/registered'),true);assert.equal(clicks,1);
  assert.equal(run('/myroom/buy/registered/1234567890123456'),false);assert.equal(clicks,1);
  parent.querySelectorAll=q=>q==='a[href]'?[{getAttribute:()=>'/myroom/buy/registered/1234567890123456'}]:[one,two,next];
  assert.equal(run('/myroom/buy/registered'),false);assert.equal(clicks,1);
  parent.querySelectorAll=q=>q==='a[href]'?[next]:[one,two,next];
  next.tagName='A';next.textContent='다음';
  next.getAttribute=k=>({'href':'#','aria-label':'Go to next page','data-slot':'pagination-link'}[k]??null);
  document.querySelectorAll=q=>q==='button'?[repost]:[next];
  assert.equal(run('/myroom/buy/registered'),true);assert.equal(clicks,2);
  console.log('PASS numeric pager alone may advance, including actual SPA anchor; detail pages and listing action container blocked');
}
