#!/usr/bin/env bash
# Cursor Cloud environment install for the demo-video skill (.cursor/environment.json → install).
# Idempotent and credential-free: system packages, a pinned sf CLI, then the pinned video tools + self-test.
# Credentials are Runtime Secrets read at run time, never here (a Build snapshot is shared).
set -euo pipefail
cd "$(dirname "$0")/../.."

SF_CLI_VERSION="2.158.7"
as_root() { if [ "$(id -u)" = "0" ]; then "$@"; else sudo -n "$@"; fi; }

echo "· system packages"
pkgs=()
command -v fc-list >/dev/null 2>&1 || pkgs+=(fontconfig)
python3 -c 'import ensurepip, venv' 2>/dev/null || pkgs+=(python3-venv)
fc-list 2>/dev/null | grep -qi 'Inter' || pkgs+=(fonts-inter)
fc-list 2>/dev/null | grep -qi 'Noto Sans' || pkgs+=(fonts-noto-core)
if ! command -v node >/dev/null 2>&1 || ! node -e 'process.exit(+process.versions.node.split(".")[0] >= 20 ? 0 : 1)'; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | as_root bash -
  pkgs+=(nodejs)
fi
if [ ${#pkgs[@]} -gt 0 ]; then
  as_root apt-get update -qq
  as_root env DEBIAN_FRONTEND=noninteractive apt-get install -y -qq --no-install-recommends "${pkgs[@]}"
fi

echo "· sf CLI $SF_CLI_VERSION"
if [ "$(sf --version 2>/dev/null | sed -n 's#^@salesforce/cli/\([0-9.]*\).*#\1#p')" != "$SF_CLI_VERSION" ]; then
  npm install -g --no-audit --no-fund --loglevel=error "@salesforce/cli@$SF_CLI_VERSION" \
    || as_root npm install -g --no-audit --no-fund --loglevel=error "@salesforce/cli@$SF_CLI_VERSION"
fi
SF_DISABLE_TELEMETRY=true sf --version

echo "· demo-video tools"
sh .cursor/skills/demo-video/engine/ensure.sh
