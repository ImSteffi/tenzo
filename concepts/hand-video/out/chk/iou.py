import cv2, numpy as np, glob
def m(p):
    f=cv2.imread(p,-1); a=cv2.resize(f[...,3],(217,120),interpolation=cv2.INTER_AREA)>128
    return a
A={int(p[-8:-4]):m(p) for p in sorted(glob.glob("out/v5a-frames/*.png"))[::2]}
B={int(p[-8:-4]):m(p) for p in sorted(glob.glob("out/v5b-frames/*.png"))[::2]}
res=[]
for ka,a in A.items():
  for kb,b in B.items():
    res.append(((a&b).sum()/(a|b).sum(),ka,kb))
res.sort(reverse=True)
for r in res[:15]: print("%.3f A%d B%d"%r)
print("at 600:", max(r for r in res if r[1] in(598,600,602) and r[2] in (598,600,602)))
