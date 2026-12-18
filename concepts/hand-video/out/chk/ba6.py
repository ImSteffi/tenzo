import cv2,numpy as np
bg=np.array([80,17,27],np.float32)
def comp(d,k,c):
    f=cv2.imread(f'{d}/{k:04d}.png',-1).astype(np.float32); a=f[...,3:4]/255
    x0,y0,x1,y1=c; return (f[...,:3]*a+bg*(1-a))[y0:y1,x0:x1].astype(np.uint8)
rows=[]
for d,lab in(('out/v4p-frames','enne (v4+)'),('out/v4t-frames','parast (v4t)')):
    t=[comp(d,k,(960,280,1290,750)) for k in (893,896,898)]+[cv2.resize(comp(d,200,(1240,350,1360,560)),(268,470))]+[cv2.resize(comp(d,20,(600,140,1000,260)),(400,120)) ]
    top=np.hstack(t[:4]); extra=np.zeros((top.shape[0],400,3),np.uint8); extra[175:295]=t[4]; r=np.hstack([top,extra])
    cv2.putText(r,lab,(10,30),0,0.9,(255,255,255),2); rows.append(r)
cv2.imwrite('out/chk/ba-v4t.png',np.vstack(rows))
