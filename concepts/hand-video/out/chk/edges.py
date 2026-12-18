import cv2,numpy as np,sys
k=int(sys.argv[1]); d=sys.argv[2] if len(sys.argv)>2 else 'out/v4p-frames'
f=cv2.imread(f'{d}/{k:04d}.png',-1).astype(np.float32)
a=f[...,3:4]/255; bg=np.array([80,17,27],np.float32)
c=(f[...,:3]*a+bg*(1-a)).astype(np.uint8)
cv2.imwrite('out/chk/e-top.png',cv2.resize(c[150:260,560:1000],None,fx=2,fy=2))
cv2.imwrite('out/chk/e-bot.png',c[500:640,380:1300])
cv2.imwrite('out/chk/e-rt.png',c[150:600,1150:1450])
