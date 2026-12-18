# Encodes rendered frames (render.py) into the hero's hands films: VP9 with alpha (WebM) and HEVC with alpha (MOV, for Safari).
# Run in WSL: bash encode.sh out/v4-frames ../../public/landing/hands
set -e
F=$(~/handsplat-venv/bin/python -c 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())')
IN=$1; OUT=$2
$F -y -hide_banner -loglevel error -framerate 50 -i "$IN/%04d.png" -c:v libvpx-vp9 -pix_fmt yuva420p -b:v 0 -crf ${CRF:-38} \
  -row-mt 1 -deadline good -cpu-used 2 -auto-alt-ref 0 -an "$OUT/held.webm"
$F -y -hide_banner -loglevel error -framerate 50 -i "$IN/%04d.png" -c:v libx265 -pix_fmt yuva420p -crf ${HCRF:-28} -preset slow \
  -x265-params alpha=1:log-level=error -tag:v hvc1 -movflags +faststart -an "$OUT/held-hevc.mov"
ls -la "$OUT/held.webm" "$OUT/held-hevc.mov"
