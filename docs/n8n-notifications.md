# Nightly regression → n8n → Telegram

After every nightly regression, CI posts a compact summary to an n8n webhook. n8n checks
whether the run needs attention and sends a Telegram message.

```
nightly-e2e.yml (report job)
  └─ scripts/notify-n8n.sh ──POST JSON──▶ n8n Webhook (Header Auth: X-EPCI-Token)
                                            └─ IF status != passed OR flaky > 0
                                                 ├─ true  → Telegram: alert (failed / flaky / no results)
                                                 └─ false → Telegram: "all green" (silent notification)
```

The "all green" message is intentional: if no message arrives at all, the pipeline itself is
broken. Silence is never treated as success. For the same reason, a run with no Allure results
(shards crashed before tests ran) is reported as `no-results`, not as green.

## Payload

Built by `scripts/notify-n8n.sh` from the merged `allure-results` (via `scripts/allure-failures.mjs`,
so retries are folded and flaky tests are separated from real failures):

```jsonc
{
  "source": "epci-nightly",
  "run_number": 12,
  "status": "failed",            // passed | failed | no-results
  "shards_result": "failure",    // needs.nightly-regression.result
  "total": 52, "passed": 50, "failed": 1, "flaky": 1,
  "failed_tests": ["..."],       // first 5
  "flaky_tests": ["..."],        // first 5
  "run_url": "https://github.com/mmzobin/epci-portfolio/actions/runs/…",
  "qase_url": "https://app.qase.io/run/EPCI/dashboard/…"   // or null
}
```

## Setup

1. **n8n must be reachable from the internet** (n8n Cloud or self-hosted behind HTTPS).
   A local n8n on `localhost` cannot receive calls from GitHub Actions.
2. In n8n: **Import from file** → `docs/n8n/epci-nightly-telegram.json`.
3. **Webhook node** → Credential → *Header Auth*: name `X-EPCI-Token`, value a random string
   (e.g. `openssl rand -hex 32`).
4. **Both Telegram nodes** → select your Telegram bot credential and replace `YOUR_CHAT_ID`.
5. Test in the editor: the webhook node has pinned sample data, so *Execute workflow* sends a
   sample alert. Unpin the data afterwards.
6. Activate the workflow and copy the webhook's **Production URL** (`…/webhook/epci-nightly`).
7. GitHub → Settings → Secrets and variables → Actions:
   - `N8N_WEBHOOK_URL` = the production URL
   - `N8N_WEBHOOK_TOKEN` = the Header Auth value
8. Run **Nightly E2E Regression** manually (*Run workflow*) and check Telegram and the job summary.

Without `N8N_WEBHOOK_URL` the step is skipped. The step has `continue-on-error`, so an n8n
outage never turns the nightly red.

## Checks worth running once

- Request without the header is rejected:
  `curl -i -X POST "$N8N_WEBHOOK_URL" -H 'Content-Type: application/json' -d '{}'` → 403.
- Script locally against any endpoint:
  `N8N_WEBHOOK_URL=… N8N_WEBHOOK_TOKEN=… SHARDS_RESULT=success bash scripts/notify-n8n.sh`
  (reads `./allure-results`; an empty directory produces a `no-results` payload).
