/**
 * Generates data/sample-incident.json — a realistic Slack-style export for the
 * sample incident: a config deploy that set checkout-api's DB pool size to 5
 * instead of 50 (dropped zero), exhausting the connection pool and causing
 * 502s on checkout for 47 minutes on 2026-11-18.
 *
 * Run: node scripts/generate-sample.mjs
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

const members = {
  U_PRIYA: "Priya Shah",
  U_MARCUS: "Marcus Lee",
  U_ELENA: "Elena Rodriguez",
  U_TOM: "Tom Okafor",
  U_AISHA: "Aisha Nair",
  U_JORDAN: "Jordan Kim",
  U_SAM: "Sam Chen",
  U_NADIA: "Nadia Haddad",
  B_DD: "Datadog",
  B_PD: "PagerDuty",
  B_DEPLOY: "DeployBot",
};

const bots = new Set(Object.keys(members).filter((k) => k.startsWith("B_")));

/** [HH:MM:SS, userKey, text] */
const rows = [
  // ---- Pre-incident chatter (m1..) ----
  ["13:50:02", "U_TOM", "Morning all ☀️ quiet overnight, zero pages."],
  ["13:50:41", "U_SAM", "Jealous. I've been hunting a flaky canary since 2am."],
  ["13:51:12", "U_ELENA", "Payments dashboards all green from my side."],
  ["13:52:03", "B_DEPLOY", "📦 Merged PR #4821 — `config: tune checkout-api db pool for latency` (marcusl)"],
  ["13:52:30", "U_MARCUS", "This is the pool tuning we discussed yesterday — going out with the 14:00 config window."],
  ["13:53:11", "U_AISHA", "Thanks Marcus. Reminder: config changes still need a second approver per the new policy 🙂"],
  ["13:53:40", "U_MARCUS", "Yep — Jordan approved #4821 last night."],
  ["13:54:22", "U_JORDAN", "Confirmed. Diff is small: pool size + idle timeout only."],
  ["13:55:00", "B_DEPLOY", "🚀 Deploy started: checkout-api config → prod (cluster us-east-1), version `cfg-2026.11.18.1`"],
  ["13:56:18", "B_DEPLOY", "✅ Deploy complete: checkout-api config `cfg-2026.11.18.1` healthy, 24/24 pods restarted."],
  ["13:57:05", "U_MARCUS", "Rolling watch for a few — p99 looks flat so far."],
  ["13:58:44", "U_TOM", "Support portal has a couple of 'checkout spinning' reports but might be unrelated."],
  ["13:59:12", "U_NADIA", "Yeah those two are on the mobile app beta, unrelated I think."],
  ["14:00:31", "B_DEPLOY", "ℹ️ No anomalies detected in the first 5 minutes post-deploy."],
  ["14:01:10", "U_SAM", "Famous last words 😄"],
  ["14:01:52", "U_PRIYA", "Heh. I'm around till 18:00 if anything pops."],

  // ---- Detection ----
  ["14:02:18", "B_DD", "🚨 ALERT `checkout-p99-latency` — checkout-api p99 latency 4.8s (threshold 1.5s), us-east-1"],
  ["14:02:44", "U_MARCUS", "That jumped fast. Looking."],
  ["14:03:09", "B_DD", "🚨 ALERT `edge-502-rate` — 502s on /checkout/* at 6.4% (threshold 1%)"],
  ["14:03:22", "U_TOM", "Seeing it too — checkout submit fails about 1 in 4 for me in prod."],
  ["14:03:47", "U_NADIA", "Heads up: #support-escalations is filling up with checkout failures, ~15 tickets in 2 min."],
  ["14:04:02", "B_DD", "📈 edge-502-rate now 11.8% and climbing"],
  ["14:04:30", "B_PD", "🔴 P1 triggered: `High 502 rate on checkout` — assigned to Priya Shah"],
  ["14:04:41", "U_PRIYA", "Acked, joining the investigation. Opening #inc-2026-11-18-checkout-502."],
  ["14:05:10", "U_PRIYA", "First read: 502s originate from checkout-api, edge is just passing them through."],
  ["14:05:33", "U_MARCUS", "Logs show `TimeoutError: could not obtain connection from pool within 10000ms` — thousands of them."],
  ["14:05:58", "U_ELENA", "Payment auth calls from checkout-api are timing out too — downstream of the same thing."],
  ["14:06:21", "B_DD", "📉 checkout-api success rate 61% (baseline 99.97%)"],
  ["14:06:48", "U_SAM", "Connection pool wait time: 9.8s avg. Active conns pinned at 5/5."],
  ["14:07:15", "U_PRIYA", "5/5? What's it normally set to?"],
  ["14:07:33", "U_SAM", "Config says `pool_size: 5`. It was 40 yesterday."],
  ["14:07:58", "U_JORDAN", "Hold on — dumping the pool config to confirm. `DATABASE_URL=postgres://checkout_app:Pr0dP00l!2026@orders-db.internal:5432/checkout` is what the pods got."],

  // ---- Escalation ----
  ["14:08:30", "U_MARCUS", "Wait — #4821 was supposed to *raise* it to 50. Pulling the diff."],
  ["14:08:55", "U_MARCUS", "Found it. PR set `pool_size: 5` — a zero got dropped in review. The commit message says 50."],
  ["14:09:20", "U_JORDAN", "That would do it. 5 conns can't serve peak checkout traffic; everything queues behind the pool."],
  ["14:09:48", "U_ELENA", "Explains payment auth timeouts — requests are stuck waiting for a connection, not actually slow downstream."],
  ["14:10:12", "U_AISHA", "Declaring SEV-1. Status page draft up, exec update in 15. Tom, UX guidance?"],
  ["14:10:40", "U_TOM", "On it — adding a graceful 'try again shortly' state instead of the raw error."],
  ["14:11:03", "U_NADIA", "Support macro drafted: known issue, no ETA yet, refunds unaffected."],
  ["14:11:31", "U_PRIYA", "Plan: revert #4821 config to `pool_size: 40` immediately. Marcus, you own the revert?"],
  ["14:11:56", "U_MARCUS", "Yes — writing the revert now. ~3 min to merge + deploy."],
  ["14:12:22", "U_SAM", "For the record: pool wait queue is at 412 requests right now."],
  ["14:12:47", "B_DD", "🚨 ALERT `db-connection-wait` — avg wait 10.4s, max queue 460"],
  ["14:13:12", "U_JORDAN", "DB itself is fine — CPU 23%, no locks, no long queries. It's purely app-side pool starvation."],
  ["14:13:40", "U_ELENA", "Payment failure rate 34% and rising. This is starting to hurt."],
  ["14:14:08", "U_PRIYA", "Understood. Marcus on revert, I'll watch recovery metrics. Aisha, impact estimate?"],
  ["14:14:35", "U_AISHA", "Support says ~1,900 failed checkout attempts in the last 8 min. Est. $40-60k GMV at risk if it holds."],
  ["14:15:02", "U_MARCUS", "Revert PR #4824 open — `Revert \"config: tune checkout-api db pool\"` back to pool_size: 40."],
  ["14:15:24", "U_JORDAN", "Approved #4824."],
  ["14:15:41", "U_MARCUS", "Merged. Kicking off config deploy."],
  ["14:16:06", "B_DEPLOY", "🚀 Deploy started: checkout-api config → prod (rollback to `cfg-2026.11.17.4`)"],
  ["14:16:33", "U_TOM", "While we wait — should we disable checkout retries client-side? They're amplifying load."],
  ["14:16:58", "U_PRIYA", "Good call. Yes, kill the retry storm."],
  ["14:17:24", "U_TOM", "Retries off in `web-checkout@3.18.2`, deploying now."],
  ["14:17:50", "U_SAM", "Queue dropped 460 → 290 just from retries off. Nice."],
  ["14:18:16", "U_ELENA", "Auth timeouts easing a little. Cautiously optimistic."],
  ["14:18:55", "B_DEPLOY", "✅ Rollback deploy complete: checkout-api config `cfg-2026.11.17.4`, 24/24 pods healthy."],
  ["14:19:20", "U_SAM", "Conns climbing: 5 → 12 → … pool is opening up. Wait queue 290 → 140."],
  ["14:19:46", "B_DD", "📈 edge-502-rate declining: 12.1% → 8.3%"],
  ["14:20:12", "U_MARCUS", "Pods are picking up new config on recycle. A few stragglers still on old config."],
  ["14:20:38", "U_PRIYA", "Force-recycle the 6 stragglers so we're fully on the fixed config."],
  ["14:21:04", "B_DEPLOY", "♻️ Rolling restart: 6 pods recycled, checkout-api now 100% on `cfg-2026.11.17.4`."],
  ["14:21:32", "U_JORDAN", "Pool active 40/40, wait queue 12. That's healthy saturation, not starvation."],
  ["14:21:58", "B_DD", "📈 checkout-api success rate 94.2% and climbing"],
  ["14:22:24", "U_ELENA", "Payment success 88% → recovering fast."],
  ["14:22:51", "U_NADIA", "Ticket inflow slowing. Existing tickets getting the 'resolved' macro soon?"],
  ["14:23:16", "U_AISHA", "Hold until metrics are at baseline for 5 min, then yes."],
  ["14:23:44", "U_TOM", "New checkout state deployed. Errors now show friendly message + retry."],
  ["14:24:12", "U_PRIYA", "502 rate 4.1%. Keep watching. No one jump out yet 🙂"],
  ["14:24:40", "U_SAM", "p99 back under 1.2s. Baseline is 0.9s so nearly there."],
  ["14:25:17", "U_MARCUS", "Root cause confirmed on my side: PR #4821 diff literally shows `pool_size: 5`. The description said 50 — nobody caught the missing zero."],
  ["14:25:45", "U_JORDAN", "My review only checked the idle-timeout block honestly. That's on me."],
  ["14:26:07", "U_AISHA", "Blameless — the diff was 2 lines and the description was confident. We'll fix the *system*, not the person. (More on that in the retro.)"],
  ["14:26:34", "U_PRIYA", "Agreed. For now: 502 at 2.3%, success rate 98.1%."],
  ["14:27:02", "B_DD", "📈 edge-502-rate 1.4% (threshold 1%)"],

  // ---- Recovery / resolution approach ----
  ["14:27:30", "U_ELENA", "Payment success 97.6% — essentially recovered."],
  ["14:27:58", "U_NADIA", "Support volume back to normal baseline. Closing the escalation loop."],
  ["14:28:24", "U_TOM", "RUM shows checkout completion 99.1% over last 3 min."],
  ["14:28:52", "U_SAM", "All pool metrics green: wait queue 0, active 38/40, no timeouts in 90s."],
  ["14:29:20", "B_DD", "✅ ALERT RESOLVED `checkout-p99-latency` — current 1.0s"],
  ["14:29:44", "B_DD", "✅ ALERT RESOLVED `edge-502-rate` — current 0.4%"],
  ["14:30:11", "U_PRIYA", "Alerts clearing. Holding incident open to be sure — I want 15 min clean."],
  ["14:30:44", "U_MARCUS", "Meanwhile — action items I want on the retro: (1) config schema validation for pool_size bounds, (2) require descriptions to match diffs."],
  ["14:31:16", "U_JORDAN", "(3) staging should have run this config at peak QPS before prod. Our staging pool is 10x smaller so we'd never have caught it."],
  ["14:31:45", "U_PRIYA", "(4) alert on pool utilization > 80% for 2 min — we found this from user-facing 502s, should have found it from the pool itself."],
  ["14:32:12", "U_AISHA", "All four logged as draft action items. I'll assign owners at the retro."],
  ["14:32:40", "U_ELENA", "(5) canary gate on config deploys — this went 24/24 pods at once."],
  ["14:33:06", "U_TOM", "Also keeping the retry fix permanent, not just emergency. Blind retries made the tail worse."],
  ["14:33:34", "U_SAM", "502 at 0.3%, success 99.94%. Basically baseline."],
  ["14:34:02", "U_NADIA", "Refunds team confirmed: zero charges captured without fulfillment. No financial exposure beyond lost sales."],
  ["14:34:28", "U_PRIYA", "That's the question exec will ask. Thanks Nadia."],
  ["14:34:55", "U_AISHA", "Exec update posted: SEV-1 identified and mitigated, root cause found, no data loss."],

  // ---- Watch period ----
  ["14:35:30", "U_SAM", "Metrics stable. I'll keep a graph open through the hold."],
  ["14:36:06", "U_MARCUS", "I've annotated the deploy dashboard with the incident window."],
  ["14:36:40", "B_DEPLOY", "ℹ️ No config drift detected: prod matches `cfg-2026.11.17.4` across all clusters."],
  ["14:37:14", "U_TOM", "One straggler report from mobile beta still failing — checking."],
  ["14:37:46", "U_TOM", "False alarm, that's the beta build hitting an unrelated bug. Separate ticket filed."],
  ["14:38:18", "U_PRIYA", "Nice. p99 0.94s, 502 0.2%, success 99.97% — that's baseline."],
  ["14:38:52", "U_ELENA", "Payment auth p50 210ms, back to normal."],
  ["14:39:26", "U_AISHA", "Retro scheduled for tomorrow 10:00. Priya, can you have a draft timeline by then?"],
  ["14:39:54", "U_PRIYA", "Yes — I'll pull the channel export and draft tonight."],
  ["14:40:28", "U_NADIA", "Support macros updated to 'resolved'. Thanks all."],
  ["14:41:02", "U_SAM", "For the retro: time-to-detect 2 min, time-to-mitigate ~24 min. The revert itself was fast; finding the config was the slow part."],
  ["14:41:38", "U_JORDAN", "Finding it took us 8 min of log digging. A config-diff annotation on the deploy notice would have made it 30 seconds."],
  ["14:42:14", "U_MARCUS", "Yes — DeployBot should link the PR + diff in the deploy notice, not just the version hash."],
  ["14:42:50", "U_AISHA", "Another retro item. Adding."],
  ["14:43:24", "U_PRIYA", "Also: nobody was paged for the pool metric itself. Datadog had `db-connection-wait` but it fired after the 502 alert."],
  ["14:44:00", "U_SAM", "Threshold ordering. We should page on pool wait > 2s regardless of 502s. My API key for the monitor tweak: DD_API_KEY=dd1a2b3c4d5e6f708192a3b4c5d6e7f8 — wait, I'll do it after the retro, don't want to touch alerting mid-incident."],
  ["14:44:36", "U_ELENA", "Agreed. Payments had the same pattern in the October incident."],
  ["14:45:10", "U_TOM", "October incident — that was the cache stampede right? Different root cause, same 'we found out from users' shape."],
  ["14:45:44", "U_PRIYA", "Right. The pattern is: no leading-indicator alerts. That's a theme."],
  ["14:46:18", "U_AISHA", "Theme noted: 'leading indicators over lagging user impact'. I'll make it the retro framing."],
  ["14:46:52", "B_DD", "📈 15-min window: 502 rate 0.2%, p99 0.91s, success 99.98% — baseline confirmed"],
  ["14:47:26", "U_NADIA", "Last checkout ticket resolved. Zero open."],
  ["14:48:00", "U_ELENA", "Gateway log tail from the worst minute for the postmortem: request `Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJjaGVja291dC1hcHAifQ.9Lq0n3mK2pX8vR5wY1uJ7cA4bD6eF0gH` — anyway, attaching the export."],
  ["14:48:34", "U_MARCUS", "Config repo now has a draft PR to add schema bounds on pool_size: [1..500]. Holding for retro sign-off per policy."],
  ["14:49:02", "U_JORDAN", "Read it — looks right. `minimum: 10` for prod clusters specifically."],
  ["14:49:30", "U_AISHA", "Wait for retro please — want the whole team to see it together."],
  ["14:49:54", "U_MARCUS", "Fair. Moving to draft."],
  ["14:50:22", "U_SAM", "Everything green for 10 straight minutes."],
  ["14:50:50", "U_PRIYA", "Alright — resolving. Incident duration 47 minutes, 14:02 → 14:49. Closing P1."],
  ["14:51:20", "B_PD", "🟢 RESOLVED: `High 502 rate on checkout` — 47m from first alert to resolve"],
  ["14:51:48", "U_AISHA", "Great work everyone. Blameless retro tomorrow 10:00, doc linked in the channel topic."],

  // ---- Post-resolution: postmortem prep ----
  ["14:52:20", "U_ELENA", "Nice recovery team. 🙌"],
  ["14:52:52", "U_TOM", "Cleanup: removing the emergency retry flag?"],
  ["14:53:18", "U_PRIYA", "Leave it off permanently — that's action item material anyway."],
  ["14:53:50", "U_NADIA", "From support: customers are asking for confirmation. Standard 'resolved' comms OK?"],
  ["14:54:16", "U_AISHA", "Yes, send it."],
  ["14:54:52", "U_MARCUS", "Post-incident: I'll write up the config review gap. We approved a 2-line diff in 4 hours overnight."],
  ["14:55:28", "U_JORDAN", "It passed CI, staging deploy, and my review. None of those check semantics — only syntax."],
  ["14:56:04", "U_SAM", "Semantic review for infra config is the actual fix. An AI diff summary could help here honestly — flag 'numeric value decreased 10x'."],
  ["14:56:40", "U_PRIYA", "Ooh, or a simple lint rule: any `pool_size` change > 2x requires CODEOWNERS from platform."],
  ["14:57:16", "U_AISHA", "Both on the retro board. Don't solve it all now."],
  ["14:57:52", "U_ELENA", "One more: do we know how many customers hit this? For the impact section."],
  ["14:58:28", "U_NADIA", "Support data: 4,120 unique sessions saw a checkout error, 1,900+ failed attempts, ~640 customers abandoned entirely. Also one customer, riley@example.com, has emailed in twice — routing to the refund team."],
  ["14:59:04", "U_AISHA", "Use those numbers in the postmortem. Cite Nadia's message."],
  ["14:59:40", "U_PRIYA", "Drafting the postmortem now — pulling the channel export."],
  ["15:00:16", "U_MARCUS", "Ping me for the root-cause section, I have the PR diff handy."],
  ["15:00:52", "U_TOM", "I'll write the 'what went wrong' bit about retries. We had `maxRetries: 3` with 500ms backoff against a dead pool — pure amplification."],
  ["15:01:28", "U_SAM", "For 'what went well': detection was 2 min, mitigation decision at 6 min, revert merged at 11 min. That's decent."],
  ["15:02:04", "U_AISHA", "Also good: nobody violated blamelessness, and support had macros ready in 3 min."],
  ["15:02:40", "U_PRIYA", "Noted. Impact section: 47 min, SEV-1, 4,120 sessions, ~$40-60k GMV delayed, no data loss, no erroneous charges."],
  ["15:03:16", "U_ELENA", "Payments: 0 duplicate charges, 0 failed refunds. Clean."],
  ["15:03:52", "U_NADIA", "One edge case: 3 customers were charged but got a 502 — refund team already processed those manually."],
  ["15:04:28", "U_AISHA", "Add that to impact: 3 erroneous charges, auto-refunded within 1h."],
  ["15:05:04", "U_JORDAN", "DB impact: none. We stayed under max_connections the whole time — the app pool was the bottleneck."],
  ["15:05:40", "U_MARCUS", "That's an important nuance for root cause: not a DB problem, a *client pool config* problem."],
  ["15:06:16", "U_PRIYA", "Exactly. Root cause: PR #4821 set pool_size to 5 instead of 50 (dropped zero), exhausting the checkout-api connection pool under normal peak load, causing request queuing and upstream 502s."],
  ["15:06:52", "U_SAM", "Confidence: High on the pool exhaustion — we have the diff, the logs, and the recovery-after-rollback. That's causal on three axes."],
  ["15:07:28", "U_AISHA", "Contributing factors to name: (1) 2-line diff reviewed overnight without semantic scrutiny, (2) no staging load test at realistic QPS, (3) no leading-indicator alert on pool wait, (4) client retries amplifying load."],
  ["15:08:04", "U_TOM", "(4) is real. 3 retries × 4,120 sessions = worst possible timing."],
  ["15:08:40", "U_PRIYA", "Unknowns to flag: we don't know why the description said 50 while the diff said 5 — Marcus?"],
  ["15:09:16", "U_MARCUS", "Honest answer: I typed the description from memory, the diff was from my editor. Classic. I don't have a deeper reason."],
  ["15:09:52", "U_AISHA", "Write that as a system gap, not a personal failing: 'no mechanism forces description-diff consistency'."],
  ["15:10:28", "U_PRIYA", "Will do. Also unknown: whether any OTHER config PRs have the same pattern — audit needed."],
  ["15:11:04", "U_JORDAN", "I'll run a diff audit over the last 90 days of config merges. Might find siblings."],
  ["15:11:40", "U_SAM", "Action items I have: alert on pool wait (Priya, P1), config schema bounds (Marcus, P0), staging QPS parity (Jordan, P1), permanent retry-off + jitter (Tom, P1), config deploy canary (Elena, P2), semantic lint on config diffs (Sam, P2)."],
  ["15:12:16", "U_AISHA", "Assign owners at retro but that's the right shape. Due dates: P0 = next week, P1 = 2 weeks, P2 = end of month."],
  ["15:12:52", "U_PRIYA", "I'll have the full draft with citations by 18:00 tonight. Channel export has everything I need."],
  ["15:13:28", "U_MARCUS", "Nice. This is one of the cleaner SEV-1s we've had honestly."],
  ["15:14:04", "U_ELENA", "Agreed — from page to root cause in 8 minutes is fast for us."],
  ["15:14:40", "U_AISHA", "Let's keep that in 'what went well' and fix the four gaps in 'what went wrong'. See everyone tomorrow."],
  ["15:15:16", "U_PRIYA", "Wrapping up the channel. Thanks all — good, calm work today. 🙏"],
];

function toEpoch(hms) {
  const [h, m, s] = hms.split(":").map(Number);
  return Date.UTC(2026, 10, 18, h, m, s) / 1000;
}

const messages = rows.map(([hms, user, text]) => ({
  type: "message",
  user,
  ts: `${toEpoch(hms).toFixed(6)}`,
  text,
  ...(bots.has(user) ? { bot_id: user } : {}),
  // Slack export realism: reply-less flat channel, per-message index kept out of output
  _i: undefined,
}));

// Strip the placeholder key
for (const m of messages) delete m._i;

const payload = {
  channel: {
    name: "inc-2026-11-18-checkout-502",
    purpose: "SEV-1: checkout 502s from DB connection pool exhaustion",
    created: `${toEpoch("13:45:00").toFixed(6)}`,
    messages,
  },
  members,
  exported_at: `${toEpoch("15:30:00").toFixed(6)}`,
  export_version: "slack-export-sample/1.0",
};

const outDir = join(__dirname, "..", "data");
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, "sample-incident.json");
writeFileSync(outPath, JSON.stringify(payload, null, 2) + "\n");
console.log(`Wrote ${messages.length} messages → ${outPath}`);
