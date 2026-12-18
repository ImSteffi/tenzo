#!/usr/bin/env bash
# A .ply splat to a .sog, as public/home2/scene.sog was made: splat-transform from /code/3D-platform/frontend/node_modules, with nvm's
# node (in WSL). Only the base colour is kept (the renderer, app/landing/page/live/splat.ts, draws no more).
#   bash concepts/hand-splat/to-sog.sh <in.ply> <out.sog>
set -euo pipefail
[ $# -eq 2 ] || { sed -n 2,4p "$0"; exit 1; }
NODE="$(ls -d "$HOME"/.nvm/versions/node/*/bin | tail -1)/node"
TOOL=/code/3D-platform/frontend/node_modules/.bin/splat-transform
"$NODE" "$TOOL" -q -w "$1" -H 0 -N "$2"
ls -la "$2"
