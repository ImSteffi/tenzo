# frame-to-frame motion and half-alpha share for old vs new, to find spikes and ghosting
import cv2,numpy as np,sys
for d in sys.argv[1:]:
    prev=None; diffs=[]; semi=[]
    for k in range(1010):
        f=cv2.imread(f'{d}/{k:04d}.png',-1)
        f=cv2.resize(f,(434,240),interpolation=cv2.INTER_AREA).astype(np.float32)
        a=f[...,3]/255; semi.append(float(((a>0.1)&(a<0.9)).mean()))
        if prev is not None: diffs.append(float(np.abs(f-prev).mean()))
        prev=f
    D=np.array(diffs); S=np.array(semi)
    med=np.median(D); sp=[(i+1,round(D[i]/med,1)) for i in np.argsort(-D)[:6]]
    print(d,'median diff',round(med,2),'top spikes',sp,'semi alpha mean',round(S.mean()*100,2),'max',round(S.max()*100,2),'at',int(S.argmax()))
