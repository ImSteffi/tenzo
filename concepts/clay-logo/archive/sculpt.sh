#!/usr/bin/env bash
# picture -> cutout -> 3D model, with the TRELLIS install in /code/img3d. Usage: sculpt.sh picture.png cutout.png model.glb
set -euo pipefail
ROOT=/code/img3d HERE="$(cd "$(dirname "$0")" && pwd)" PY="$HOME/micromamba/envs/img3d/bin/python"
export U2NET_HOME="$ROOT/weights/rembg" TORCH_HOME="$ROOT/weights/torch"
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
"$PY" -I "$HERE/cutout.py" "$1" "$2"
cd "$ROOT"; "$PY" -I scripts/generate.py "$2" "$TMP/m.glb" --level-max-deg 0
cp "$TMP/m.glb" "$3"
