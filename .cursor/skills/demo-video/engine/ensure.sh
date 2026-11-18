#!/bin/sh
# Makes sure the demo video tools are installed at the pinned versions. Prints one line: «ready» or what is missing.
#   sh <engine>/ensure.sh                 check; install + self-test if something is missing or outdated
#   sh <engine>/ensure.sh --check         check only, never writes anything (exit 3 when something is missing)
#   sh <engine>/ensure.sh --install-only  install if missing or outdated, no self-test (environment builds)
#   sh <engine>/ensure.sh --force         reinstall and re-run the self-test
HERE="$(cd "$(dirname "$0")" && pwd)"
HOME_DIR="${DEMO_VIDEO_HOME:-$HOME/.demo-video}"
export PLAYWRIGHT_BROWSERS_PATH="${PLAYWRIGHT_BROWSERS_PATH:-$HOME_DIR/browsers}"
MODE="${1:-}"

command -v node >/dev/null 2>&1 || { echo "✗ Node.js 20+ is required (https://nodejs.org)"; exit 1; }
command -v python3 >/dev/null 2>&1 || { echo "✗ Python 3.9+ is required"; exit 1; }
node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 20 ? 0 : 1)' || { echo "✗ Node.js 20+ is required, found $(node -v)"; exit 1; }
python3 -c 'import sys; sys.exit(0 if sys.version_info >= (3, 9) else 1)' || { echo "✗ Python 3.9+ is required, found $(python3 --version 2>&1)"; exit 1; }

wanted="$(node -e '
const { createHash } = require("node:crypto");
const { readFileSync } = require("node:fs");
const h = createHash("sha256");
for (const f of process.argv.slice(1)) h.update(readFileSync(f));
console.log(h.digest("hex").slice(0, 16));
' "$HERE/toolchain/package-lock.json" "$HERE/toolchain/requirements.txt")"

missing=""
[ "$(cat "$HOME_DIR/.toolchain" 2>/dev/null)" = "$wanted" ] || missing="$missing pinned-versions"
[ -x "$HOME_DIR/node_modules/ffmpeg-static/ffmpeg" ] || missing="$missing ffmpeg"
{ [ -x "$HOME_DIR/venv/bin/python" ] && "$HOME_DIR/venv/bin/python" -c "import edge_tts" 2>/dev/null; } || missing="$missing voices(edge-tts)"
[ -d "$HOME_DIR/node_modules/playwright" ] || missing="$missing playwright"
ls -d "$PLAYWRIGHT_BROWSERS_PATH"/chromium* >/dev/null 2>&1 || missing="$missing chromium"
[ -f "$HOME_DIR/.selftest-ok" ] || [ "$MODE" = "--install-only" ] || missing="$missing self-test"

if [ -z "$missing" ] && [ "$MODE" != "--force" ]; then
  echo "✓ ready ($HOME_DIR)"
  exit 0
fi
if [ "$MODE" = "--check" ]; then
  echo "✗ missing:$missing (run: sh \"$HERE/ensure.sh\")"
  exit 3
fi

case "$missing" in
  *pinned-versions*|*ffmpeg*|*voices*|*playwright*|*chromium*) need_setup=1 ;;
  *) need_setup= ;;
esac
if [ -n "$need_setup" ] || [ "$MODE" = "--force" ]; then
  echo "· installing:$missing (first time: ~3 min, ~300 MB in $HOME_DIR)"
  mkdir -p "$HOME_DIR"
  sh "$HERE/setup.sh" > "$HOME_DIR.setup.log" 2>&1 || { echo "✗ setup failed, see $HOME_DIR.setup.log"; tail -5 "$HOME_DIR.setup.log"; exit 1; }
  rm -f "$HOME_DIR/.selftest-ok"
fi
if [ "$MODE" = "--install-only" ]; then
  echo "✓ installed ($HOME_DIR) · self-test not run"
  exit 0
fi

echo "· self-test (records a 20 s video of a local page)…"
cd "$HERE/selftest" || exit 1
if node ../run.mjs --video=en > "$HOME_DIR/selftest.log" 2>&1; then
  date > "$HOME_DIR/.selftest-ok"
  echo "✓ ready ($HOME_DIR) · self-test video: $(grep -o '/[^ ]*selftest-en.mp4' "$HOME_DIR/selftest.log" | tail -1)"
else
  echo "✗ self-test failed, see $HOME_DIR/selftest.log"; tail -5 "$HOME_DIR/selftest.log"; exit 1
fi
