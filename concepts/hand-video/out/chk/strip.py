import sys, cv2, numpy as np
d, out, ks = sys.argv[1], sys.argv[2], [int(x) for x in sys.argv[3].split(",")]
crop = sys.argv[4] if len(sys.argv) > 4 else None
tiles=[]
for k in ks:
    f = cv2.imread(f"{d}/{k:04d}.png", -1).astype(np.float32)
    a=f[...,3:4]/255; bg=np.array([20,14,12],np.float32)
    c=f[...,:3]*a+bg*(1-a)
    if crop:
        x0,y0,x1,y1=map(int,crop.split(",")); c=c[y0:y1,x0:x1]
    s=360/c.shape[0]; c=cv2.resize(c,(int(c.shape[1]*s),360))
    c=c.astype(np.uint8).copy()
    cv2.putText(c,f"{k} {k/50:.2f}s",(6,22),cv2.FONT_HERSHEY_SIMPLEX,0.6,(255,255,255),1)
    tiles.append(c)
cols=int(sys.argv[5]) if len(sys.argv)>5 else 6
while len(tiles)%cols: tiles.append(np.zeros_like(tiles[0]))
cv2.imwrite(out,np.vstack([np.hstack(tiles[i:i+cols]) for i in range(0,len(tiles),cols)]))
print(tiles[0].shape, f.shape)
