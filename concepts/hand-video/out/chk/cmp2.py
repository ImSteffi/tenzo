import cv2,numpy as np,sys,json
k=int(sys.argv[1]); d=sys.argv[2]; i=int(sys.argv[3]); x0,y0,x1,y1=[int(v) for v in sys.argv[4].split(',')]
f=cv2.imread(f'{d}/{k:04d}.png',-1).astype(np.float32); a=f[...,3:4]/255; bg=np.array([80,17,27],np.float32)
c=(f[...,:3]*a+bg*(1-a)).astype(np.uint8)
r=cv2.imread(f'out/chk/raw{i}.png')
al=np.repeat(f[...,3:4],3,-1).astype(np.uint8)
t=np.hstack([r[y0:y1,x0:x1],c[y0:y1,x0:x1],al[y0:y1,x0:x1]]); t=cv2.resize(t,None,fx=2,fy=2,interpolation=cv2.INTER_NEAREST)
cv2.imwrite('out/chk/cmp2.png',t)
