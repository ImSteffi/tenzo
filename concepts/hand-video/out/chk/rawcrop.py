import cv2,numpy as np,json,sys
T=json.load(open('out/v4-track.json')); X0,Y0,S=-128,-48,4; W,H=(306+128)*4,(192+48)*4
U=np.float32((np.float32([[3.5,3.5],[191.5,3.5],[191.5,86.5],[3.5,86.5]])-[X0,Y0])*S)
cap=cv2.VideoCapture('raw/v4-magi-E.mp4'); fr=[]
while True:
    ok,f=cap.read()
    if not ok: break
    fr.append(f)
print(len(fr), fr[0].shape)
tiles=[]
for i in [int(x) for x in sys.argv[1].split(',')]:
    Hm=cv2.getPerspectiveTransform(np.float32(T['quads'][i]),U)
    w=cv2.warpPerspective(fr[i],Hm,(W,H),flags=cv2.INTER_CUBIC)
    cv2.imwrite(f'out/chk/raw{i}.png',w)
    tiles.append(w[150:600,1150:1450])
cv2.imwrite('out/chk/raw-rt.png',np.hstack(tiles))
