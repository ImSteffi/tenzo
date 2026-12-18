import sys, cv2, numpy as np
def comp(p):
    f=cv2.imread(p,-1).astype(np.float32); a=f[...,3:4]/255
    return (f[...,:3]*a+np.array([80,20,30],np.float32)*(1-a)).astype(np.uint8)
x0,y0,x1,y1=map(int,sys.argv[4].split(","))
A=comp(sys.argv[1])[y0:y1,x0:x1]; B=comp(sys.argv[2])[y0:y1,x0:x1]
for im,l in ((A,"before (v4+)"),(B,"after")): cv2.putText(im,l,(12,34),cv2.FONT_HERSHEY_SIMPLEX,1,(255,255,255),2)
cv2.imwrite(sys.argv[3],np.vstack([A,B]))
