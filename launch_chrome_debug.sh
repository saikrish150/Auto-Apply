#!/usr/bin/env bash
set -e

echo "========================================================"
echo "  AutoApply AI Agent - Launching Interactive Chrome"
echo "========================================================"

CHROME_BIN=""
if [[ "$OSTYPE" == "darwin"* ]]; then
  CHROME_BIN="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
else
  for bin in google-chrome google-chrome-stable chromium chromium-browser; do
    if command -v "$bin" >/dev/null 2>&1; then
      CHROME_BIN="$(command -v "$bin")"
      break
    fi
  done
fi

if [[ -z "$CHROME_BIN" || ! -x "$CHROME_BIN" ]]; then
  echo "ERROR: Google Chrome / Chromium executable not found."
  echo "Set chrome.executablePath manually in config/settings.json."
  exit 1
fi

PROFILE_DIR="$HOME/.autoapply-chrome-profile"
mkdir -p "$PROFILE_DIR"

echo "Launching Chrome with Remote Debugging on port 9222..."
"$CHROME_BIN" \
  --remote-debugging-port=9222 \
  --user-data-dir="$PROFILE_DIR" \
  --no-first-run \
  --no-default-browser-check \
  --disable-background-timer-throttling \
  --disable-backgrounding-occluded-windows \
  --disable-renderer-backgrounding \
  https://www.linkedin.com/login https://www.naukri.com/nlogin/login >/dev/null 2>&1 &

echo "Chrome launched! Sign into LinkedIn/Naukri in the browser window, then open http://localhost:3000"
