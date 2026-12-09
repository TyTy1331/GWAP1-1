# Setup guide

Everything here is free. Budget about 20 minutes.

## Before you start: this repo is public

Free unlimited GitHub Actions minutes need a **public** repository. That means anyone can read:

- the `bot-state` branch: your active levels, open trades with entries/stops/TP, and your results and win rate
- the Actions run logs (they only print counts and IDs, never your tokens or messages)

Your Telegram token, chat ID and any TradingView login stay private as encrypted secrets. If you don't want your signals visible, the alternative is running the bot on a spare phone at home instead.

## 1. Create the Telegram bot (2 minutes)

1. In Telegram, open a chat with **@BotFather** and send `/newbot`. Pick any name and username.
2. BotFather replies with a **token** like `123456789:AA...`. Keep it secret.
3. Open a chat with your new bot and send it any message (e.g. "hi").
4. In a browser, open `https://api.telegram.org/bot<YOUR_TOKEN>/getUpdates` (paste your token in place of `<YOUR_TOKEN>`).
   Find `"chat":{"id":` in the reply. That number is your **chat ID**.

## 2. Create the GitHub repository

1. Sign in at github.com and create a new **public** repository (e.g. `nowick-alert-bot`). Don't add a README.
2. Push this folder to it. From this folder in a terminal:

```bash
git init -b main
```

```bash
git add .
```

```bash
git commit -m "No-wick alert bot"
```

```bash
git remote add origin https://github.com/<you>/nowick-alert-bot.git
```

```bash
git push -u origin main
```

## 3. Add the secrets

In the repo: **Settings → Secrets and variables → Actions → New repository secret**. Add:

| Name | Value |
|---|---|
| `TELEGRAM_BOT_TOKEN` | the token from BotFather |
| `TELEGRAM_CHAT_ID` | your chat ID |

Leave `TV_SESSION` / `TV_SIGNATURE` out for now (see step 6).

## 4. First run

1. Go to the **Actions** tab. If GitHub asks, click to enable workflows.
2. Pick **scan** → **Run workflow**.
3. Within a minute you should get "🤖 No-wick bot running…" on Telegram. A `bot-state` branch appears in the repo.

The first run only records "now" as its starting point. It never sends alerts for older candles. From then on it runs every 5 minutes by itself.

If the run fails with a TradingView error, GitHub's servers may be blocked from TradingView's free data. Try step 6.

## 5. Reading what you get

| Message | Meaning |
|---|---|
| 🟢 BUY / 🔴 SELL | A valid no-wick formed: trade number, pair, trend, session and tap deadline. Entry, stop and TP are left to you. 🏆 BEST = the best-tested setup (below); ⭐ A+ = fully aligned; 🔄 CHoCH = GER40 change-of-character setup |
| 🧪 DA PLAY (experimental) | A counter-trend no-wick right after price held a **decision area** (see below). Only 1 BOS on the 15m against the 4H. Stop sits just beyond the DA. Tracked separately from normal setups |
| 🌀 IMBALANCE PLAY | Bard's imbalance rule: only 1 BOS against the 4H, but an unfilled imbalance sits right in front of the trade with no swing in the way. TP is the imbalance's far edge (at least 1:1, capped at 2R), shown in the alert. Counted with normal trades; journal `play_type = imbalance` |
| 📍 Pre-entry | The no-wick sits in the first half of its leg (near the pivot), where Bard enters early because price rarely comes all the way back. The line gives the 50% level of the leg |
| ⚠️ (on an alert) | An untapped 1H no-wick against the trade that the 1H trend backs (it can play out first: Bard lost a trade to this), or a non-A+ setup at the New York open (09:15–10:00 New York time), which Bard skips |
| ℹ️ | Good news on a setup, e.g. a decision area sits between entry and stop and protects it |
| 🔼 upgraded | The 30m or 1H candle is also a no-wick. Tap window recalculated on that timeframe |
| 🎯 tapped | Price touched the level inside its 9-candle window ("2/9" = 2nd candle) |
| ✅ / ❌ | TP or stop was hit first |
| ⏹ | A running trade was closed for the day 5 minutes before the market's daily close (23:55 SAST in the New York winter, 22:55 SAST in its summer), with its result in R. Prop-firm rule: nothing is held into the next day |
| 🚫 | The setup is no longer valid: price came within 2 pips of the no-wick without tapping it, then reached TP. Or you marked it invalid yourself |
| 🛡️ | A no-wick formed against your open trade. In profit: move the stop to break-even. In drawdown: move TP to break-even (Bard's rule) |
| ⚠️ | Something needs your eye: data stuck for 30+ min, Telegram replies failing 3 runs in a row, news calendar down, a data gap, a failed run. Single hiccups are retried quietly |
| 👋 | Morning briefing at 05:00 SAST on market days: a trading tip or quote, a 📒 line from your last 2 weeks of alerts when one stands out (e.g. a weak session), each pair's 1H and 4H trend with the day's bias (🟢 favour buys, 🔴 favour sells, 🟡 mixed: trade with the pair's alert trend, which is the 4H, or the 1H for GER40), a 💱 currency theme when the forex pairs agree on one currency (e.g. USD strong in AUDUSD and GBPUSD: trades on those pairs are one bet), a 🏖 warning on bank holidays, and today's high-impact news. **If it stops arriving, the bot has stopped** |
| 📊 | Weekly recap after Friday's close, ending with 🧪 **Rule tests**: the last 30 days of alerts under other rules, in R, on the same trades: stops with 1, 2 or 3 pips of breathing room, Bard's previous-candle stop, TP at 1:1.5, following the BE rule and only A+ alerts. It also shows what the skipped pullbacks would have made. ⬆️ = better than now. The stop and 1:1.5 results are also in the journal (`test_*` columns). Nothing changes until you decide |

Some runs in the Actions tab show as "cancelled". That's normal: GitHub drops a waiting run when a newer one is queued, and the next run catches up.

Taps and results are checked on 1-minute candles. Each run stays awake for about 4 minutes and checks every minute, saving its progress after each check, so alerts usually arrive within 1–2 minutes of the event. If a run starts late, the next one catches up. The message always says when it actually happened.

## Decision areas (DAs)

The bot finds Bard's decision areas by itself at every 15m close:
1. It builds a **volume profile** from the previous trading day's open (17:00 New York / 00:00 SAST in winter) to now, in 1-pip rows. DAs sit at the **thin rows** between busy areas.
2. It checks each thin row on the **30m chart over the past week**, the way Bard does by eye:
   - at least 2 **big reactions** (10+ pips away within 4 candles)
   - **no consolidation** inside (3+ closes in a row inside the zone drops it)
   - a **fake-out** (a close through, then straight back) widens the zone to cover it, up to 6 pips. Past 6 pips the zone is dropped.
   - zones closer than 15 pips: the one with more reactions wins

DAs never block a normal alert. They add warnings (recorded in the journal, not shown in alerts): **entry inside a DA**, **selling near the bottom / buying near the top of the range** (between the DAs below and above), and **TP beyond a DA** (consider TP just before it).

**🧪 DA plays** are a setup the normal rules would skip **only because of the trend** (e.g. 15m bullish ×1 against a bearish 4H). The bot alerts it when price touched a DA in the last 8 15m candles without closing through it, then printed the no-wick. Expect few of them. They get their own number, so `#07TP` works as usual. The weekly recap and journal (`play_type = da`) keep them separate, so they never mix into your main numbers. To switch DA-play alerts off but keep tracking them silently, set `alertPlays: false` in `src/config.js`. The bot's DA levels come from the feed's tick volume, so they can sit a pip or two off TradingView's profile.

`node scripts/calibrate.js AUDUSD 3` prints the current DAs, so you can compare them with your own.

## Instruments

The bot watches **AUDUSD, GBPUSD, AUDJPY, AUDCAD and USDCAD** (OANDA, 15m; AUDCAD and USDCAD added Nov 26, 2026, both pairs Bard trades), **GER40** (FOREX.com, `FOREXCOM:GER40`) and **BTCUSD** (`CRYPTO:BTCUSD`). To add or remove one, edit `pairs` in `src/config.js`. Non-forex symbols also need an entry in `instruments`. FXCM symbols use the prefix `FX:` on TradingView.

| Symbol | No-wicks on | Upgrades to | Trend checked against | Size unit | News |
|---|---|---|---|---|---|
| AUDUSD, GBPUSD, AUDJPY, AUDCAD, USDCAD | 15m | 30m, 1H | 4H | pips (AUDJPY 0.01) | both currencies |
| GER40 | 5m | 15m, 30m | 1H | points, thresholds ×4 | EUR, USD |
| BTCUSD | 1H | none | 4H **and** 1D | dollars, thresholds ×85 | USD |

- **GER40** follows the same SAST hours as forex. FOREX.com closes it daily 23:05–00:00 Berlin time and from Friday 22:05 to Monday 00:00 Berlin time; those gaps don't trigger stale-data warnings.
- **BTCUSD** (since Nov 27, 2026) watches the **1H only**, and **every** 1H no-wick is sent with a verdict. **✅ Valid** means the 1H, 4H and 1D trends all point the trade's way, it formed inside your hours (05:00–22:00 SAST), away from red-folder news, and a stop exists. Otherwise it says **❌ Not valid** and why (e.g. "4H bullish, outside your hours"). The trend block marks each timeframe ✅ or ❌. Only valid ones get a trade number, report buttons, and tap/result messages; not-valid ones are tracked quietly for the journal (`trend_1d`, `bos_1d`). BTC 1H no-wicks are rare, about one every few days. It trades 7 days a week (same SAST hours and daily close), so weekend results appear in the following Friday's recap.
- **Quiet hours:** on the forex weekend, and outside every session (22:00–05:00 SAST) when no forex or GER40 trade is open, only BTCUSD can alert. The bot then runs **once an hour**, on the first trigger from hh:01, right after the 1H candle closes. If that run fails, every following trigger (every 5 minutes) retries until one succeeds, then it goes back to hourly. Taps and results in quiet hours can arrive up to an hour late. Manual runs always run.
- Decision areas are off for GER40 and BTCUSD; they are tuned for forex on the 15m.
- **GER40 change of character (🔄 CHoCH):** GER40 also alerts no-wicks in the direction of the first 5m BOS against the 1H, before the usual second BOS. The alert title carries `🔄 CHoCH` and the trend block says "against (change of character, 1 BOS)". Once a second BOS comes it's a normal 2-BOS setup. Forex and BTCUSD still need 2 BOS.
- In the journal, `trend_15m`/`bos_15m` hold the symbol's own timeframe and `trend_4h`/`bos_4h` the timeframe it is checked against.

## Trading hours and trend rule

- **Hours:** **22:00–05:00 SAST is a no-trade zone.** No-wicks that form then, and taps that happen then, are not alerted; they are tracked quietly for the journal. The session name in an alert (Asia / London / New York) is only a label. Red-folder news mutes from 1 hour before to 1 hour after (Bard's rule; it was ±30 minutes until Nov 26, 2026).
- **Trend:** with the 4H, 1 BOS on the 15m in the trade's direction is enough. Trading against the 4H needs 2 BOS in a row. Since Nov 26, 2026 **pullbacks** (with the 4H while the 15m has 1 BOS against) are not alerted, because Bard needs both trends to agree. They are still tracked silently, and the weekly rule tests show how they would have done. **GER40 keeps pullbacks** (alerts say "aligned (pullback: 1 BOS against)") as well as its 🔄 CHoCH setups.
- **🏆 BEST:** since Dec 9, 2026 the title carries `🏆 BEST` (and a line saying why) when a normal alert goes **with the 5-day momentum** (the last daily close vs the close 5 days before), is **not in the London session**, has a **stop of 10+ pips** (40 points on GER40) and **no untapped 1H no-wick against it**. In the Dec 9 deep dive these won 64% (+0.29R a trade, 95 live trades, steady in both halves) and 60% in a 3-month backtest, against about 50% for all alerts. Alerts against the 5-day momentum went 39%. Not used for BTCUSD (untested). The journal has `momentum_5d` and `best_setup` columns, and the weekly rule tests show "Only 🏆 best setups" so you can watch it keep (or lose) its edge.
- **⭐ A+:** the alert title carries `⭐ A+` when the 15m and the 4H trend both point the trade's way (no pullback, not against the 4H). In the Nov 4–25 journal these won 65% (+0.29R a trade) vs 38% when against the 4H. The tag stays on the tap, result and break-even messages. GER40 uses its own timeframes (5m/1H). On BTCUSD, A+ means the 1H, 4H and 1D all agree.

## How stops and warnings work

- **Stop:** 2.5 pips of breathing room beyond the latest swing high (sells) or swing low (buys), so the risk changes with the structure. Bard uses 2–3 pips; it was 1 pip until Nov 26, 2026. The weekly rule tests compare 1, 2 and 3 pips and his previous-candle stop.
- **Deeper pullback:** if an earlier no-wick in the same direction is still untapped, still inside its 9-candle window, and sits inside that stop, price will probably go there first. The stop then moves beyond the swing that protected that earlier no-wick, and the alert says so.
- **Warnings never block an alert, and since 2026-11-26 they are no longer shown in alerts.** They are recorded silently in the journal's `warnings` column:
  - unfilled voids against the trade (a slow push of 5+ candles, or a fast one of 3+ candles covering 10+ pips)
  - untapped same-direction no-wicks on the stop side
  - conflicting no-wicks
  - TP beyond a swing
  - large stops
  - decision areas

## Reporting your own trades (#05TP / #05SL / #05BE)

**Quickest: the buttons.** Every alert and every TP/SL result has buttons under it: ✅ TP, ❌ SL, ➖ BE, 👀 Took it and 🚫 Invalid. Tap one, and the bot confirms within a minute or two. **Took it** records that you entered the trade. Until you tap TP, SL or BE, the bot's own result counts for it in the recap and `/stats`. Only alerts sent after Nov 26, 2026 have buttons.

Every setup gets a short number, shown in its alerts (e.g. **#05 AUDUSD 15m SELL**). When your trade closes, send the bot `#05TP`, `#05SL` or `#05BE` for break-even (`#5 tp` and `#5 b/e` work too, and so do several in one message). Within a minute or two the bot replies "📝 #05 … marked TP ✅". Sending a different result for the same number corrects it. Easier: swipe-reply to any alert for that trade (formed, upgraded or tapped) with just `TP`, `SL` or `BE`. Send `/stats` any time for your TP/SL/BE and the bot's own 1:1 tracking over the last 7 and 30 days (answered on the next run). Send `/why #175` to see why a trade was alerted (its trends, the rule that let it through and how it ended), or `/why AUDJPY 13:15` to ask about a candle by its open time in SAST: was it a no-wick, and if so, why wasn't it alerted? It covers the last 14 days. To show both in the Telegram command menu, send @BotFather `/setcommands`, pick the bot and send:

```
stats - Win/loss stats
why - Why a trade or candle did or didn't alert
```

The weekly recap then shows **Your trades** (what you reported; break-evens are listed but don't count toward the win rate) separately from **Bot tracking** (whether the exact 1:1 levels were hit). Your results can differ from the bot's when you pre-enter, move to break-even, or pull TP in. Only the chat the alerts go to can report trades.

### Marking a trade invalid

Swipe-reply to any alert for the trade with `invalid` (or send `#05 invalid`). The bot stops sending alerts for that trade and leaves it out of its own win/loss numbers. It keeps tracking it quietly, and the journal's `invalid` column shows "user said invalid". The same column shows "near miss, then ran to TP" or "tapped in no-trade hours" when the bot silenced a setup by itself.

## The trade journal (your data for analysis)

Every 15m no-wick the bot sees is written to a monthly spreadsheet on the `bot-state` branch: `journal/2026-11.csv`, `journal/2026-12.csv`, and so on. That includes the ones it **skipped**, with the reason. Skipped ones are tracked silently (no alerts), so you can later see how they would have done. Journal files are never deleted.

Each row has: number, whether it was alerted or skipped (and why), pair, timeframe, BUY/SELL, formation time (UTC and SAST), level, stop, alternative stop, TP, risk, 15m and 4H trend with BOS counts, session, warnings, upgrades, tap time and n/9, the bot's result (TP, SL, expired, unknown, no setup, plus whether news muted it), and your reported TP/SL/BE. `pre_entry_leg_pos` (0 = no-wick at the start of its leg), `htf_nowick_against`, `ny_open` and the `test_*` rule-test results in R. Decision-area columns: `play_type` (normal / da / choch / imbalance), the nearest DA below and above, `range_pos` (where entry sits between them, 0–100%), `in_da` and `tp_beyond_da`.

A row appears once the setup finishes (TP, SL or expired) or when you report it.

**To download:** open the repo on GitHub → branch selector (says `main`) → `bot-state` → `journal` folder → a month's file → the download button (⬇) at the top right. Opens in Excel or Google Sheets. To have it analyzed, give the files to Claude.

The `bot-state` branch only ever holds the latest copy (one commit, replaced each run), so it doesn't grow with every run. The journal files inside it keep the full history.

## Sending alerts to a Telegram group

1. **Let the bot read group messages.** In @BotFather send `/setprivacy`, pick your bot and choose **Disable**. Without this, Telegram hides normal group messages like `#05TP` from bots.
2. **Add the bot to the group.** In the group: tap the group name → **Add members** → search `GWAPSIGNALS_BOT` → add. If it was already in the group before step 1, remove it and add it again so the privacy change applies.
3. **Get the group's chat ID.** Within a few runs, the bot messages your current chat: "📍 I was added to "…". Its chat ID is -100…". The number starts with a minus sign.
4. **Point the bot at the group.** Repo → Settings → Secrets and variables → Actions → `TELEGRAM_CHAT_ID` → pencil → paste the group's ID, including the minus sign → **Update secret**.

From then on, alerts go to the group, and anyone in the group can report `#05TP`. To switch back, put your personal chat ID back in the secret.

## 6. Optional: TradingView login (only if anonymous data stops working)

Create a **separate free TradingView account just for the bot**. Don't use your main one. Sign in to it in a browser. In the developer tools under Application → Cookies → tradingview.com, copy the `sessionid` and `sessionid_sign` values into secrets `TV_SESSION` and `TV_SIGNATURE`. If you ever see unfamiliar activity on that account, or the bot's dependencies change unexpectedly, log it out everywhere and replace both secrets.

## 7. Calibration (first 1–2 weeks)

On your PC, in this folder:

```bash
npm ci --ignore-scripts
```

```bash
node scripts/calibrate.js AUDUSD 2
```

This prints, in SAST, every 15m no-wick from the last 2 days, whether the bot would have alerted and why not, plus every BOS it saw on the 15m and 4H. Compare against your chart with X Ghost Wickless Candles. Note any disagreements. Thresholds such as the doji size, stop buffer and void length live in `src/config.js`.

To compare the bot's doji rule (body under 10% of the range) with Bard's (both wicks bigger than the body) on the last 2–3 months, run `node scripts/doji-test.js`. On Nov 26, 2026 they came out nearly identical (580 vs 575 trades, +32R vs +33R). Switch with `dojiRule` in `src/config.js`.

## Changing settings

Everything tunable is in `src/config.js`: pairs, session windows, tap window, stop buffer, large-stop threshold, news mute window and check-in time. Commit and push a change, and the next run uses it.

## Updating the TradingView library

The library version is pinned on purpose. To update it, change the version in `package.json`, run `npm install --ignore-scripts`, run `node scripts/calibrate.js` to confirm candles still look right, then commit both `package.json` and `package-lock.json`.
