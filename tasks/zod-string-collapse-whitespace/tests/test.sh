#!/usr/bin/env bash
set -u

mkdir -p /logs/verifier
cd /workspace

P2P_FILES=()
while IFS= read -r line; do
  [ -n "$line" ] && P2P_FILES+=("$line")
done < <(node -e 'const fs=require("fs"); for (const f of JSON.parse(fs.readFileSync("/tests/pass_to_pass.json","utf8"))) console.log(f);')

F2P_FILES=()
while IFS= read -r line; do
  [ -n "$line" ] && F2P_FILES+=("$line")
done < <(node -e 'const fs=require("fs"); for (const f of JSON.parse(fs.readFileSync("/tests/fail_to_pass.json","utf8"))) console.log(f);')

export PATH="/root/.nub/bin:${PATH}"

P2P_EXIT=0
if [ "${#P2P_FILES[@]}" -gt 0 ]; then
  nub exec --node vitest run --reporter=json --outputFile=/logs/verifier/p2p.json "${P2P_FILES[@]}" > /logs/verifier/p2p.stdout.log 2> /logs/verifier/p2p.stderr.log || P2P_EXIT=$?
fi

if ! mkdir -p "packages/zod/src/v4/classic/tests" || ! cp "/tests/string-collapse-whitespace.test.ts" "packages/zod/src/v4/classic/tests/string-collapse-whitespace.test.ts"; then
  echo "Verifier staging failed for packages/zod/src/v4/classic/tests/string-collapse-whitespace.test.ts" > /logs/verifier/f2p.stderr.log
  echo "0" > /logs/verifier/reward.txt
  exit 1
fi

F2P_EXIT=0
if [ "${#F2P_FILES[@]}" -gt 0 ]; then
  nub exec --node vitest run --reporter=json --outputFile=/logs/verifier/f2p.json "${F2P_FILES[@]}" > /logs/verifier/f2p.stdout.log 2> /logs/verifier/f2p.stderr.log || F2P_EXIT=$?
fi

P2P_EXIT="$P2P_EXIT" F2P_EXIT="$F2P_EXIT" node -e '
const fs = require("fs");
function readReport(file) {
  try {
    if (!fs.existsSync(file)) return null;
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}
const p2pExit = Number(process.env.P2P_EXIT || 0);
const f2pExit = Number(process.env.F2P_EXIT || 0);
const p2p = readReport("/logs/verifier/p2p.json");
const f2p = readReport("/logs/verifier/f2p.json");

const p2pPassed = p2p ? Number(p2p.numPassedTests || 0) : 0;
const p2pFailed = p2p ? Number(p2p.numFailedTests || 0) : 0;
const p2pPending = p2p ? Number(p2p.numPendingTests || 0) : 0;
const p2pTotal = p2p ? Number(p2p.numTotalTests || 0) : 0;
const p2pSuiteFailed = p2p ? Number(p2p.numFailedTestSuites || 0) : 1;

const f2pPassed = f2p ? Number(f2p.numPassedTests || 0) : 0;
const f2pFailed = f2p ? Number(f2p.numFailedTests || 0) : 0;
const f2pPending = f2p ? Number(f2p.numPendingTests || 0) : 0;
const f2pTotal = f2p ? Number(f2p.numTotalTests || 0) : 0;
const f2pSuiteFailed = f2p ? Number(f2p.numFailedTestSuites || 0) : 1;

let reward = 0.0;
const regressionOk =
  p2pExit === 0 &&
  p2p !== null &&
  p2pTotal > 0 &&
  p2pFailed === 0 &&
  p2pPending === 0 &&
  p2pPassed === p2pTotal &&
  p2pSuiteFailed === 0;

if (!regressionOk) {
  reward = 0.0;
} else if (f2p !== null && f2pTotal > 0) {
  if (
    f2pExit === 0 &&
    f2pFailed === 0 &&
    f2pPending === 0 &&
    f2pPassed === f2pTotal &&
    f2pSuiteFailed === 0
  ) {
    reward = 1.0;
  } else {
    const ratio = Number((f2pPassed / f2pTotal).toFixed(4));
    reward = ratio >= 1 ? 0.9999 : ratio;
  }
}

const details = {
  reward,
  regression: { passed: p2pPassed, failed: p2pFailed, pending: p2pPending, total: p2pTotal, exitCode: p2pExit },
  feature: { passed: f2pPassed, failed: f2pFailed, pending: f2pPending, total: f2pTotal, exitCode: f2pExit }
};
fs.writeFileSync("/logs/verifier/reward.txt", String(reward) + "\n", "utf8");
fs.writeFileSync("/logs/verifier/reward-details.json", JSON.stringify(details, null, 2) + "\n", "utf8");
'
