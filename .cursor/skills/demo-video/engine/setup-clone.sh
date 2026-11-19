#!/bin/sh
# Local voice clone (Chatterbox Multilingual, MIT) in its own venv: <home>/clone-venv, ~3 GB with the model.
# Pinned in toolchain/clone-requirements.txt. Needs Python 3.10–3.12 (torch has no wheels for newer ones).
set -eu
ENGINE="$(cd "$(dirname "$0")" && pwd)"
HOME_DIR="${DEMO_VIDEO_HOME:-$HOME/.demo-video}"
PY=""
for c in python3.12 python3.11 python3.10 /opt/homebrew/bin/python3.12; do
  if command -v "$c" >/dev/null 2>&1; then PY="$c"; break; fi
done
[ -n "$PY" ] || { echo "Python 3.10–3.12 is needed for the voice clone (e.g. brew install python@3.12)"; exit 1; }
mkdir -p "$HOME_DIR/voices" && chmod 700 "$HOME_DIR/voices"
[ -x "$HOME_DIR/clone-venv/bin/python" ] || "$PY" -m venv "$HOME_DIR/clone-venv"
"$HOME_DIR/clone-venv/bin/pip" install -q --upgrade pip
"$HOME_DIR/clone-venv/bin/pip" install -q -r "$ENGINE/toolchain/clone-requirements.txt"
"$HOME_DIR/clone-venv/bin/python" -c "from chatterbox.mtl_tts import ChatterboxMultilingualTTS; import perth; assert perth.PerthImplicitWatermarker"
echo "✓ voice clone ready ($HOME_DIR/clone-venv). Next: node \"$ENGINE/prepare-voice.mjs\" --record=40 --name=<you>"
