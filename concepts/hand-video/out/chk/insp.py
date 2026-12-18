import json;T=json.load(open('out/v4-track.json'));print(T.keys());q=T['quads'];print(len(q), str(q[0])[:300])
