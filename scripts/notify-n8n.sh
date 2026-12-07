#!/usr/bin/env bash
# Post a compact nightly-regression summary to an n8n webhook.
# n8n decides what to do with it (IF needs attention -> Telegram alert, else -> short "all green").
#
# Runs in the `report` job of nightly-e2e.yml, after shard results are merged into ./allure-results.
# Env:
#   N8N_WEBHOOK_URL    production webhook URL of the n8n workflow (secret). Unset -> skip.
#   N8N_WEBHOOK_TOKEN  value of the X-EPCI-Token header checked by the webhook's Header Auth (secret).
#   SHARDS_RESULT      needs.nightly-regression.result (success | failure | cancelled | skipped)
#   QASE_RUN_ID        shared Qase run id, may be empty
#   ALLURE_DIR         optional, defaults to allure-results
#   GITHUB_*           standard Actions variables, used to build the run link
set -euo pipefail

if [ -z "${N8N_WEBHOOK_URL:-}" ]; then
  echo "N8N_WEBHOOK_URL is not set; n8n notification skipped."
  exit 0
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ALLURE_DIR="${ALLURE_DIR:-allure-results}"
WORK="$(mktemp -d)"

# No result files at all (shards crashed before running tests) is reported as "no-results",
# not as a green run: silence must never look like success.
if compgen -G "${ALLURE_DIR}/*-result.json" > /dev/null; then
  node "${SCRIPT_DIR}/allure-failures.mjs" "${ALLURE_DIR}" > "${WORK}/summary.json"
else
  echo '{"total":0,"passed":0,"failedOrFlaky":0,"failures":[]}' > "${WORK}/summary.json"
fi

RUN_URL="${GITHUB_SERVER_URL:-https://github.com}/${GITHUB_REPOSITORY:-mmzobin/epci-portfolio}/actions/runs/${GITHUB_RUN_ID:-0}"
QASE_URL=""
if [ -n "${QASE_RUN_ID:-}" ]; then
  QASE_URL="https://app.qase.io/run/${QASE_TESTOPS_PROJECT:-EPCI}/dashboard/${QASE_RUN_ID}"
fi

jq -n \
  --slurpfile summary "${WORK}/summary.json" \
  --arg shards "${SHARDS_RESULT:-unknown}" \
  --arg run_url "${RUN_URL}" \
  --arg qase_url "${QASE_URL}" \
  --arg run_number "${GITHUB_RUN_NUMBER:-0}" \
  '$summary[0] as $s
   | ($s.failures | map(select(.status == "flaky-passed-on-retry"))) as $flaky
   | ($s.failures | map(select(.status != "flaky-passed-on-retry"))) as $failed
   | {
       source: "epci-nightly",
       run_number: ($run_number | tonumber),
       status: (if $s.total == 0 then "no-results"
                elif ($failed | length) > 0 or $shards != "success" then "failed"
                else "passed" end),
       shards_result: $shards,
       total: $s.total,
       passed: $s.passed,
       failed: ($failed | length),
       flaky: ($flaky | length),
       failed_tests: ($failed | map(.name) | .[:5]),
       flaky_tests: ($flaky | map(.name) | .[:5]),
       run_url: $run_url,
       qase_url: (if $qase_url == "" then null else $qase_url end)
     }' > "${WORK}/payload.json"

echo "Payload sent to n8n:"
cat "${WORK}/payload.json"

curl -sS --fail-with-body --retry 3 --retry-all-errors --max-time 20 \
  -X POST "${N8N_WEBHOOK_URL}" \
  -H "Content-Type: application/json" \
  -H "X-EPCI-Token: ${N8N_WEBHOOK_TOKEN:-}" \
  --data @"${WORK}/payload.json"
echo

if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then
  jq -r '"n8n notified: \(.status) — \(.passed)/\(.total) passed, \(.failed) failed, \(.flaky) flaky"' \
    "${WORK}/payload.json" >> "${GITHUB_STEP_SUMMARY}"
fi
