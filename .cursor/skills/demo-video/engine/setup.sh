#!/bin/sh
# Installs the pinned demo video tools in the tool home (DEMO_VIDEO_HOME, default ~/.demo-video). Safe to run again.
#   Node 20+ and Python 3.9+ required. Downloads Playwright's Chromium, ffmpeg and edge-tts (~300 MB), all of it
#   inside the tool home, so `rm -rf ~/.demo-video` removes everything. Versions come from toolchain/.
set -eu
HERE="$(cd "$(dirname "$0")" && pwd)"
HOME_DIR="${DEMO_VIDEO_HOME:-$HOME/.demo-video}"
export PLAYWRIGHT_BROWSERS_PATH="${PLAYWRIGHT_BROWSERS_PATH:-$HOME_DIR/browsers}"
mkdir -p "$HOME_DIR/sessions" "$HOME_DIR/music"
chmod 700 "$HOME_DIR" "$HOME_DIR/sessions"
cd "$HOME_DIR"

echo "· Node packages (pinned playwright, ffmpeg-static) in $HOME_DIR"
cp "$HERE/toolchain/package.json" "$HERE/toolchain/package-lock.json" .
npm ci --no-audit --no-fund --loglevel=error

echo "· Chromium for Playwright in $PLAYWRIGHT_BROWSERS_PATH"
deps=""
if [ "$(uname -s)" = "Linux" ]; then
  # System libraries Chromium needs on a bare Linux box (Cursor Cloud); needs root or passwordless sudo.
  if [ "$(id -u)" = "0" ] || sudo -n true 2>/dev/null; then deps="--with-deps"; fi
fi
node node_modules/playwright/cli.js install $deps chromium

echo "· Python venv with pinned edge-tts"
if [ ! -x venv/bin/python ]; then
  python3 -m venv venv || { echo "✗ python3 -m venv failed (on Debian/Ubuntu: sudo apt-get install python3-venv)"; exit 1; }
fi
venv/bin/pip install --quiet --disable-pip-version-check -r "$HERE/toolchain/requirements.txt"

node -e '
const { createHash } = require("node:crypto");
const { readFileSync, writeFileSync } = require("node:fs");
const h = createHash("sha256");
for (const f of process.argv.slice(1)) h.update(readFileSync(f));
writeFileSync(".toolchain", h.digest("hex").slice(0, 16) + "\n");
' "$HERE/toolchain/package-lock.json" "$HERE/toolchain/requirements.txt"
echo "✓ Ready in $HOME_DIR"
echo "  Optional: royalty-free music tracks (.mp3) in $HOME_DIR/music"
