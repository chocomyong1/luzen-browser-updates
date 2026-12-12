'use strict';
// Exact Telegram BUY alert is the only automatic price source. Historical
// market highest remains available for display/advice but must not drive POST.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const load=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const tracker=load('GemTracker/ItemMania_Gem_Tracker_v2_8_10_0.user.js');
const matcher=load('AppSource/MainForm.MarketAutoMatch.cs');
const bridge=load('AppSource/MarketBridgeServer.cs');
const site=load('AppSource/AutomationForm.SitePriceEdit.cs');
assert.match(tracker,/recordDeliveredVantaBuyAlerts\(picked,sentAt\)/);
assert.match(tracker,/telegramSend\(digestMessage\(picked\)/);
assert.match(tracker,/type:'buy_bundle'/);
assert.match(tracker,/observedBasis:buyThresholdFor\(x\)\.value/);
assert.match(tracker,/type:'watched_price_rise'/);
assert.match(tracker,/priceAlerts:readDeliveredVantaBuyAlerts\(\)/);
assert.match(tracker,/if\(!\['buy_bundle','buy_single','watched_price_rise'/);
assert.match(bridge,/public List<MarketPriceAlert> PriceAlerts/);
assert.match(bridge,/alert\.Price <= alert\.OwnPrice/);
assert.match(bridge,/alert\.ListingNumber is not \{ Length: 16 \}/);
assert.match(matcher,/snapshot\.PriceAlerts/);
assert.match(matcher,/CompetitorHighest = alert\.Price/);
assert.match(matcher,/TargetPrice = alert\.Price, AlertId = alert\.Id/);
assert.match(matcher,/marketMatch: row, beforeMarketSubmit:/);
assert.doesNotMatch(matcher,/foreach \(var row in snapshot\.Rows\)/);
assert.match(matcher,/CheckMarketMatchLimit\(key, alert\.Id, reserve: true\)/);
assert.match(site,/MarketPriceAdvisor\.CanMatchPrice\(current, desired, marketMatch\.Level\)/);
assert.match(matcher,/LoadAutoMatchPreference\(\)/);
console.log('PASS 68,100 Telegram BUY alert drives auto match independently of market maximum');
