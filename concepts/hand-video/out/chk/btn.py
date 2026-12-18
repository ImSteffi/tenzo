import cv2,numpy as np
w=cv2.imread('out/chk/raw180.png')
def u2p(x,y): return int((x+128)*4),int((y+48)*4)
x0,y0=u2p(36,-5); x1,y1=u2p(84,3); top=w[y0:y1,x0:x1]
x0,y0=u2p(36,86); x1,y1=u2p(84,98); bot=w[y0:y1,x0:x1]
top=cv2.resize(top,None,fx=4,fy=4,interpolation=cv2.INTER_NEAREST); bot=cv2.resize(bot,None,fx=4,fy=4,interpolation=cv2.INTER_NEAREST)
for im,yu0 in((top,-5),(bot,86)):
    for u in range(int(yu0),int(yu0)+13):
        y=int((u-yu0)*16); cv2.line(im,(0,y),(12,y),(0,0,255),1); cv2.putText(im,str(u),(14,y+4),0,0.35,(0,0,255),1)
    for u in range(36,85,4):
        x=int((u-36)*16); cv2.line(im,(x,0),(x,8),(0,255,255),1); cv2.putText(im,str(u),(x+2,20),0,0.35,(0,255,255),1)
cv2.imwrite('out/chk/btn.png',np.vstack([top,bot]))
