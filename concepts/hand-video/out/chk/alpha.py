import sys, cv2, numpy as np
d=sys.argv[1]; ks=[int(x) for x in sys.argv[2].split(",")]
for k in ks:
    f=cv2.imread(f"{d}/{k:04d}.png",-1); a=f[...,3]
    core=cv2.erode((a>128).astype(np.uint8),np.ones((9,9),np.uint8))>0
    H=a.shape[0]; core[int(H*0.80):]=False   # (not the arms' fade)
    v=a[core]; print(k, "core px",v.size, "alpha<250: %.1f%%"%(100*(v<250).mean()), "<200: %.1f%%"%(100*(v<200).mean()), "min",v.min())
    if len(sys.argv)>3:
        m=np.zeros_like(a); m[core&(a<250)]=255; cv2.imwrite(f"{sys.argv[3]}-{k}.png", np.hstack([a, m]))
