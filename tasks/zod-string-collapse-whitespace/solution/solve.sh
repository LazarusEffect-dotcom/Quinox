#!/usr/bin/env bash
set -euo pipefail

export PATH="/root/.nub/bin:${PATH}"
cd /workspace
git apply --verbose /solution/reference.patch
nub run build
