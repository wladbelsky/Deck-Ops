# Rebuild lib/three.min.js (see tools/build_three.sh) in the Playwright Docker image - no local Node needed.
#   powershell -ExecutionPolicy Bypass -File tools/build_three.ps1
$ErrorActionPreference = 'Stop'
$image = 'mcr.microsoft.com/playwright:v1.63.0-noble'   # the image tools/test.ps1 uses
$root = Split-Path -Parent $PSScriptRoot
$cmd = 'cmp -s package-lock.json node_modules/.lock || { npm ci --no-audit --no-fund --loglevel=error && cp package-lock.json node_modules/.lock; }; bash tools/build_three.sh'
docker run --rm -e NPM_CONFIG_UPDATE_NOTIFIER=false -v "${root}:/work" -v deckops-node-modules:/work/node_modules -w /work $image bash -c $cmd
exit $LASTEXITCODE
