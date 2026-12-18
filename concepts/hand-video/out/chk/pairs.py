import cv2,numpy as np,json,sys
T=json.load(open('out/v4-track.json')); X0,Y0,S=-128,-48,4; W,H=(306+128)*4,(192+48)*4
U=np.float32((np.float32([[3.5,3.5],[191.5,3.5],[191.5,86.5],[3.5,86.5]])-[X0,Y0])*S)
cap=cv2.VideoCapture('raw/v4-magi-E.mp4'); fr=[]
while True:
    ok,f=cap.read()
    if not ok: break
    fr.append(f)
def wp(i): return cv2.warpPerspective(fr[i],cv2.getPerspectiveTransform(np.float32(T['quads'][i]),U),(W,H),flags=cv2.INTER_AREA)
rows=[]
for p in sys.argv[1].split(';'):
    a,b=[int(x) for x in p.split(',')]
    A,B=wp(a),wp(b); d=cv2.absdiff(A,B)
    r=np.hstack([A,B,(d*3).clip(0,255).astype(np.uint8)]); r=cv2.resize(r,None,fx=0.25,fy=0.25)
    cv2.putText(r,f'{a} vs {b}',(8,22),0,0.6,(255,255,255),1); rows.append(r)
cv2.imwrite('out/chk/pairs.png',np.vstack(rows))
