import cv2, numpy as np, glob
fs=sorted(glob.glob("out/v4p-frames/*.png"))
def g(p):
    f=cv2.imread(p,-1); a=f[...,3:4].astype(np.float32)/255
    return cv2.resize((f[...,:3]*a).mean(-1),(434,240),interpolation=cv2.INTER_AREA)
prev=g(fs[-1]); d=[]
for p in fs:
    c=g(p); d.append(np.abs(c-prev).mean()); prev=c
d=np.array(d); med=np.median(d)
print("median",round(med,3))
r=[]
for k in range(len(d)):
    lo=d[max(0,k-3):k+4]; ratio=d[k]/max(np.median(lo),1e-3)
    r.append((ratio,k,d[k]))
for ratio,k,v in sorted(r)[::-1][:14]: print(k,round(k/50,2),round(v,2),"x%.1f"%ratio)
