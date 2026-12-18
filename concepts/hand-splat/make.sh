#!/usr/bin/env bash
# Steven's hands holding the phone, from photographs to the hero's hands splat (run in WSL, on the RTX 5090):
#   bash concepts/hand-splat/make.sh "/mnt/c/Users/Steven/Downloads/hand-splat/seeria-1" seeria-1 [--steps 7000] [--size 1400]
# Makes public/landing/hands/<name>.sog and <name>.json (the rig), and concepts/hand-splat/<name>-rig.png to check the thumbs by;
# then see it at /landing/page?hands=<name>. The work (COLMAP, masks, the .ply) stays in ~/hand-splat-work/<name>; again with the
# same name it starts from what is there (--redo prep,sfm,mask,train to do a step again).
# Python: ~/handsplat-venv, made once from /code/img3d's (gsplat, torch, rembg + BiRefNet) and pip's pycolmap and pillow-heif:
#   ~/micromamba/envs/img3d/bin/python -m venv --system-site-packages ~/handsplat-venv && ~/handsplat-venv/bin/pip install pycolmap pillow-heif
set -euo pipefail
[ $# -ge 2 ] || { sed -n 2,9p "$0"; exit 1; }
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO="$(cd "$HERE/../.." && pwd)"
PHOTOS="$1"; NAME="$2"; shift 2
WORK="$HOME/hand-splat-work/$NAME"
mkdir -p "$WORK" "$REPO/public/landing/hands"
"$HOME/handsplat-venv/bin/python" "$HERE/make_splat.py" "$PHOTOS" "$WORK" "$WORK/$NAME" "$@"
bash "$HERE/to-sog.sh" "$WORK/$NAME.ply" "$REPO/public/landing/hands/$NAME.sog"
if [ -f "$WORK/$NAME.json" ]; then
  cp "$WORK/$NAME.json" "$REPO/public/landing/hands/$NAME.json"
  cp "$WORK/$NAME-rig.png" "$HERE/$NAME-rig.png"
  echo "look: http://localhost:3000/landing/page?hands=$NAME   check the thumbs: concepts/hand-splat/$NAME-rig.png"
fi
