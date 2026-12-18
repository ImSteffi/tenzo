cd /mnt/c/Users/Steven/Desktop/code/tenzo/concepts/hand-video
rm -rf out/v4t-frames
for c in 0 1 2 3; do
  ~/handsplat-venv/bin/python render.py raw/v4-magi-E.mp4 out/v4-track.json map-v4t.json out/v4t $(seq $((c*253)) $(( c==3 ? 1009 : c*253+252 ))) > out/v4t-$c.log 2>&1 &
done
wait; ls out/v4t-frames | wc -l
