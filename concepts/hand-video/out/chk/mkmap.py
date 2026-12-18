import json
M=json.load(open('map-v4p.json'))
M['note']="v4t = v4+ (map-v4p.json) plus, 17 Dec: the side buttons the AI drew on the top and bottom edge painted out (unbutton), glow and tone by skin (no phone outline over the fingers), every jump morphed along the optical flow over 0.32 s (morph) instead of a crossfade. "+M['note']
M['morph']=True; M['xfade']=0.32
M['segments'][16]=M['segments'][16][:5]+[0.32] if len(M['segments'][16])>4 else M['segments'][16]
for s in M['segments']:
    if len(s)>5: s[5]=0.32
M['unbutton']=[[36,-4.6,80,-0.6,0],[42.8,90.7,76.8,92.4,1]]
json.dump(M,open('map-v4t.json','w'),indent=1)
print([s for s in M['segments'] if len(s)>4])
