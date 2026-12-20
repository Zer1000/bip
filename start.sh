#!/usr/bin/env bash
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
export PATH="$DIR/.tools/node/bin:$PATH"

echo "Starting bip on http://localhost:3000 ..."
npm run dev
