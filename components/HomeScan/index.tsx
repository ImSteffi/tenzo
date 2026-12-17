"use client";

import { useEffect, useRef } from "react";

/**
 * Miniature architectural models drawn entirely in a fragment shader
 * (raymarched signed distance fields, no model files, no 3D library).
 * HomeScan is the hero: an isometric house scanned from physical to digital
 * behind a scanning grid, pulled apart floor by floor and put back together.
 * SectorScene is the same model kit, light and camera for the sector cards.
 */

const HEAD = `
precision highp float;
uniform vec2 uRes;
uniform float uScan, uPlane, uTime, uDusk, uPersp, uShift, uRoll;
uniform float uClip;   // nothing of the model exists above this height (it is built up from the ground)
uniform vec3 uPhoto;   // the floating photographs: opacity, how far they have gathered, how much of each is scanned
uniform vec3 uCamP[5], uCamT[5];
uniform vec4 uPanel[5]; // a photograph placed by the page: centre, half-height, angle; half-height 0 = the cards' own layout, below 0 = hidden
uniform vec3 uKind[5];  // per photograph: half-width over half-height (0 = a 4:3 print), 0 print / 1 phone / 2 laptop, how awake the screen is
uniform vec4 uLink;     // how far the link has travelled to each of the three phones, and its brightness
uniform vec4 uPhone;    // the phone: position, and how bright its screen flashes // where each photograph was taken from, and what it looks at
uniform vec3 uPos, uTgt; // camera position and the point it looks at
uniform vec3 uE;    // the scene's moving parts; in the house: lift of the roof, of the upper floor, slide of the walls
uniform vec2 uView; // x: half-height of the orthographic view
uniform vec4 uFrame; // /new4's story only: the model's picture moved to xy and scaled by z (0 = left alone), and how much of a laptop is drawn round it

float box(vec3 p, vec3 b, float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float cyl(vec3 p, float h, float r, float e){ vec2 d=vec2(length(p.xz)-r+e,abs(p.y)-h+e); return min(max(d.x,d.y),0.)+length(max(d,0.))-e; }
float smin(float a, float b, float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }
float cap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa=p-a, ba=b-a; return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.))-r; }
float lamp(vec3 p, vec3 c){ vec3 d=p-c; return 1./(1.+30.*dot(d,d)); } // falloff of a warm light at c

// Nearest part so far: distance, material, and the part's own coordinates
// (the digital grid is drawn in those, so it travels with a part as it moves).
float gd, gm, gClip; vec3 gq;
void add(float d, float m, vec3 q){ if(d<gd){ gd=d; gm=m; gq=q; } }

// Four outer walls of one floor with windows; e slides each wall outward.
void storey(vec3 p, float e, float door){
  vec3 q=p; q.x=abs(q.x)-e;
  float a=box(q-vec3(.97,.3,0.),vec3(.03,.3,.75),.008);
  add(max(a,-box(q-vec3(.97,.34,0.),vec3(.1,.14,.3),.008)),0.,q);
  add(box(q-vec3(.97,.34,0.),vec3(.006,.14,.3),.004),4.,q);
  q=p; q.z=abs(q.z)-e; vec3 w=q; w.x=abs(w.x);
  float b=box(q-vec3(0.,.3,.72),vec3(1.,.3,.03),.008);
  b=max(b,-box(w-vec3(.5,.34,.72),vec3(.22,.14,.1),.008));
  if(door>0. && p.z>0.){
    b=max(b,-box(q-vec3(0.,.22,.72),vec3(.12,.22,.1),.008));
    add(box(q-vec3(.25*(door-1.),.22,.745),vec3(.11,.21,.012),.006),9.,q); // slides along the wall as door goes 1 -> 2
  }
  add(b,0.,q);
  add(box(w-vec3(.5,.34,.72),vec3(.22,.14,.006),.004),4.,q);
}

void tree(vec3 p, vec3 c){
  p-=c;
  add(cyl(p-vec3(0.,.15,0.),.15,.035,.01),2.,p);
  add(smin(length(p-vec3(0.,.42,0.))-.19,length(p-vec3(.08,.58,-.05))-.13,.06),7.,p);
}
// Living room and kitchen: sofa, rug, coffee table, kitchen run, dining table.
void lounge(vec3 p){
  add(min(box(p-vec3(-.55,.1,-.45),vec3(.3,.06,.14),.03),box(p-vec3(-.55,.17,-.57),vec3(.3,.12,.04),.03)),5.,p);
  add(box(p-vec3(-.55,.035,-.1),vec3(.28,.006,.2),.005),6.,p);
  add(cyl(p-vec3(-.55,.08,-.1),.045,.09,.01),2.,p);
  add(box(p-vec3(.8,.14,-.2),vec3(.1,.11,.42),.01),6.,p);
  add(box(p-vec3(.3,.17,.25),vec3(.22,.012,.14),.008),2.,p);
  add(cyl(p-vec3(.3,.09,.25),.08,.03,.005),2.,p);
}
`;

// Materials: 0 wall, 1 roof, 2 wood, 3 lawn, 4 glass, 5 lilac, 6 cream, 7 leaves, 8 stone, 9 lime, 10 warm light, 11 water, 12 sand,
// 13 phone screen, 14 capture ring, 15 graphite (LUX only). With LUX defined (sceneRecorder lux) the palette and accent turn quiet: see TAIL.

// The hero: a two-storey house that the scan takes apart.
const HOUSE = `
float glow(vec3 p){ return 0.; }
float scene(vec3 p){
  gd=1e9;
  // plot: lawn, path, tree
  add(box(p-vec3(0.,-.05,0.),vec3(1.6,.05,1.3),.03),3.,p);
  add(box(p-vec3(0.,.004,1.02),vec3(.14,.008,.27),.006),8.,p);
  tree(p,vec3(-1.3,0.,.95));

  // ground floor: living room and kitchen
  add(box(p-vec3(0.,.015,0.),vec3(1.,.015,.75),.005),2.,p);
  storey(p,uE.z,1.);
  float rooms=box(p-vec3(0.,.3,0.),vec3(.92,.3,.68),0.); // furniture is only worth evaluating near the rooms
  if(rooms>.05) add(rooms,0.,p); else lounge(p);

  // upper floor: bedroom, bath, desk
  vec3 a=p-vec3(0.,.6+uE.y,0.);
  add(box(a-vec3(0.,.015,0.),vec3(1.,.015,.75),.005),2.,a);
  storey(a,uE.z,0.);
  rooms=box(a-vec3(0.,.3,0.),vec3(.92,.3,.68),0.);
  if(rooms>.05) add(rooms,0.,a); else {
  add(box(a-vec3(.1,.3,-.3),vec3(.025,.27,.42),.008),0.,a);
  add(box(a-vec3(-.5,.09,-.35),vec3(.22,.06,.33),.03),5.,a);
  add(box(a-vec3(-.5,.16,-.6),vec3(.17,.025,.06),.02),6.,a);
  add(box(a-vec3(.6,.08,-.5),vec3(.25,.07,.12),.04),6.,a);
  add(box(a-vec3(.7,.15,.45),vec3(.2,.012,.1),.008),2.,a);
  add(cyl(a-vec3(.7,.08,.45),.07,.025,.005),2.,a);
  }

  // roof and chimney
  vec3 r=p-vec3(0.,1.2+uE.x,0.);
  add(max(max(abs(r.x)-1.08,-r.y),dot(vec2(abs(r.z),r.y),vec2(.447,.894))-.38)-.015,1.,r);
  add(box(r-vec3(.55,.3,-.3),vec3(.07,.2,.07),.008),0.,r);
  return gd;
}
`;

// Developers and agencies: a flat-roofed villa; the roof slides clear (uE.x) and the front door opens (uE.y).
const VILLA = `
float glow(vec3 p){ return lamp(p,vec3(-.55,.42,-.1))+lamp(p,vec3(.3,.42,.25)); }
float scene(vec3 p){
  gd=1e9;
  add(box(p-vec3(0.,-.05,0.),vec3(1.7,.05,1.35),.03),3.,p);
  add(box(p-vec3(.2,.012,1.),vec3(.95,.012,.24),.006),2.,p);   // deck
  vec3 q=p-vec3(-.35,.05,1.); q.x=abs(q.x)-.15;
  add(box(q,vec3(.07,.03,.17),.02),6.,p);                      // two loungers
  add(box(p-vec3(0.,.09,-1.2),vec3(1.5,.09,.06),.03),7.,p);    // hedge
  tree(p,vec3(-1.4,0.,.6)); tree(p,vec3(1.4,0.,-.75));

  add(box(p-vec3(0.,.015,0.),vec3(1.,.015,.75),.005),2.,p);
  storey(p,0.,1.+uE.y);
  float rooms=box(p-vec3(0.,.3,0.),vec3(.92,.3,.68),0.);
  if(rooms>.05) add(rooms,0.,p); else {
    lounge(p);
    add(length(p-vec3(-.55,.42,-.1))-.04,10.,p);
    add(length(p-vec3(.3,.42,.25))-.04,10.,p);
  }
  vec3 r=p-vec3(uE.x,.6,0.);
  add(box(r-vec3(0.,.04,0.),vec3(1.1,.04,.86),.01),1.,r);
  add(box(r-vec3(-.3,.085,0.),vec3(.45,.008,.3),.004),4.,r);   // skylight
  return gd;
}
`;

// Hotels and resorts: hotel block, pavilion, infinity pool, palms that sway with uTime.
const RESORT = `
float glow(vec3 p){ return lamp(p,vec3(-.72,.1,.16))+lamp(p,vec3(1.32,.1,.16))+lamp(p,vec3(1.,.25,-.4))+lamp(p,vec3(-.6,.25,-.75))+lamp(p,vec3(-.15,.25,-.75))+lamp(p,vec3(-.62,.5,-.92)); }
void palm(vec3 p, vec3 c, float ph){
  vec3 top=vec3(.1+.03*sin(6.2832*uTime/5.+ph),.75,.04), q=p-c;
  float far=length(q.xz-top.xz*.5);
  if(far>.5){ add(far-.42,7.,p); return; } // only worth evaluating near the palm
  add(cap(q,vec3(0.),top,.03),2.,p);
  q-=top; float k=1.0472, a=mod(atan(q.z,q.x)+.5*k,k)-.5*k, r=length(q.xz); // six fronds from one
  add(cap(vec3(r*cos(a),q.y*1.7,r*sin(a)),vec3(0.),vec3(.3,-.16,0.),.035)/1.7,7.,p);
}
float scene(vec3 p){
  gd=1e9;
  add(box(p-vec3(0.,-.05,0.),vec3(1.7,.05,1.35),.03),12.,p);
  // hotel: four floors of glazing, a balcony slab and a line of light per floor
  vec3 q=p-vec3(-.6,0.,-.7), s=q;
  s.y-=.33*clamp(floor(q.y/.33+.5),1.,4.);
  // the ground floor is hollow: a lobby behind two glass panels that slide apart (uE.x)
  // above its left half a guest room, joined to the lobby by an opening in the floor, behind glass of its own (uE.y)
  float rooms=min(box(q-vec3(0.,.165,.05),vec3(.8,.145,.42),0.),min(box(q-vec3(-.35,.495,.05),vec3(.42,.145,.42),0.),box(q-vec3(-.6,.33,.12),vec3(.17,.04,.15),0.)));
  add(max(box(q-vec3(0.,.66,0.),vec3(.85,.66,.4),.01),-rooms),0.,q);
  add(box(q-vec3(0.,.985,.403),vec3(.78,.305,.006),.004),4.,q);
  add(box(q-vec3(.425,.5,.403),vec3(.355,.14,.006),.004),4.,q);
  vec3 w=q; w.x=abs(w.x+.35)-.21-.44*uE.y;
  add(box(w-vec3(0.,.5,.403),vec3(.21,.14,.006),.004),4.,q);
  if(box(q-vec3(-.35,.495,.05),vec3(.42,.145,.4),0.)<.05){
    add(box(q-vec3(-.12,.39,-.12),vec3(.16,.04,.2),.02),5.,q);              // bed
    add(box(q-vec3(-.12,.44,-.28),vec3(.13,.02,.04),.015),6.,q);            // pillows
    add(box(q-vec3(-.12,.46,-.345),vec3(.18,.09,.012),.006),2.,q);          // headboard
    add(box(q-vec3(-.12,.354,.14),vec3(.2,.004,.1),.004),6.,q);             // rug
    add(box(q-vec3(-.7,.42,-.3),vec3(.05,.07,.06),.008),2.,q);              // side table
    add(length(q-vec3(-.02,.5,-.22))-.022,10.,q);
    add(cyl(q-vec3(-.02,.42,-.22),.07,.006,.002),1.,q);
  }
  vec3 g=q; g.x=abs(g.x)-.39-.6*uE.x;
  add(box(g-vec3(0.,.165,.403),vec3(.39,.145,.006),.004),4.,q);
  if(box(q-vec3(0.,.165,0.),vec3(.8,.145,.4),0.)<.05){
    add(box(q-vec3(.5,.09,-.2),vec3(.2,.07,.05),.01),2.,q);                // reception desk
    add(box(q-vec3(.5,.17,-.33),vec3(.24,.13,.01),.005),9.,q);             // lime panel behind it
    add(min(box(q-vec3(-.5,.07,-.22),vec3(.2,.045,.08),.03),box(q-vec3(-.5,.12,-.3),vec3(.2,.08,.03),.03)),5.,q); // sofa
    add(cyl(q-vec3(-.5,.05,-.02),.03,.07,.01),2.,q);                       // coffee table
    add(box(q-vec3(-.5,.024,-.1),vec3(.26,.004,.2),.004),6.,q);            // rug
    add(box(q-vec3(0.,.022,.03),vec3(.8,.004,.42),.002),8.,q);            // stone floor
    add(box(q-vec3(.5,.028,0.),vec3(.26,.004,.12),.004),5.,q);            // runner at the desk
    add(cyl(q-vec3(-.1,.06,-.3),.04,.035,.01),2.,q);                       // planter
    add(length(q-vec3(-.1,.17,-.3))-.07,7.,q);
    add(length(q-vec3(0.,.27,-.05))-.022,10.,q);
    add(length(q-vec3(.45,.27,-.05))-.022,10.,q);
  }
  add(box(s-vec3(0.,0.,.45),vec3(.87,.012,.07),.005),8.,q);
  add(box(s-vec3(0.,-.03,.41),vec3(.78,.012,.01),.004),10.,q);
  add(box(q-vec3(0.,1.345,0.),vec3(.9,.02,.46),.008),1.,q);
  // pavilion
  q=p-vec3(1.,0.,-.8);
  add(box(q-vec3(0.,.17,0.),vec3(.45,.17,.3),.01),0.,q);
  add(box(q-vec3(0.,.15,.303),vec3(.36,.11,.006),.004),4.,q);
  add(box(q-vec3(0.,.3,.305),vec3(.4,.012,.008),.004),10.,q);
  add(box(q-vec3(0.,.36,.05),vec3(.55,.02,.42),.008),2.,q);
  // infinity pool: the water runs out to the front edge of the plot
  add(box(p-vec3(.3,.02,.62),vec3(1.05,.03,.5),.02),8.,p);
  add(box(p-vec3(.3,.03,.8),vec3(.95,.027,.55),.004),11.,p);
  add(length(p-vec3(-.72,.08,.16))-.03,10.,p);
  add(length(p-vec3(1.32,.08,.16))-.03,10.,p);
  // loungers under an umbrella
  q=p-vec3(-1.15,.05,.55); q.z=abs(q.z)-.2;
  add(box(q,vec3(.17,.03,.07),.02),6.,p);
  add(cyl(p-vec3(-1.4,.2,.55),.2,.012,.004),1.,p);
  add(cyl(p-vec3(-1.4,.4,.55),.015,.2,.01),9.,p);
  palm(p,vec3(-1.45,0.,1.08),0.); palm(p,vec3(1.52,0.,.2),2.); palm(p,vec3(.25,0.,-.12),4.);
  return gd;
}
`;

// Serviced apartments: one furnished flat; the ceiling (uE.x) and the outer walls (uE.y, uE.z) lift away.
const FLAT_BODY = `
float glow(vec3 p){ return lamp(p,vec3(-.88,.34,.12))+lamp(p,vec3(-.85,.3,-.6))+lamp(p,vec3(.5,.36,.42)); }
void apartment(vec3 p, vec3 e){
  add(box(p-vec3(0.,-.05,0.),vec3(1.3,.05,1.05),.03),1.,p);
  add(box(p-vec3(0.,.015,0.),vec3(1.,.015,.75),.005),2.,p);
  float rooms=box(p-vec3(0.,.3,0.),vec3(.94,.3,.69),0.);
  if(rooms>.05) add(rooms,0.,p); else {
    // partitions: bedroom and bathroom at the back, living room and kitchen at the front
    float w=min(box(p-vec3(-.42,.28,-.08),vec3(.52,.26,.02),.006),box(p-vec3(.65,.28,-.08),vec3(.29,.26,.02),.006));
    w=min(w,box(p-vec3(.22,.28,-.4),vec3(.02,.26,.32),.006));
    add(min(w,box(p-vec3(.12,.28,.5),vec3(.02,.26,.2),.006)),0.,p);
    // bedroom
    add(box(p-vec3(-.5,.09,-.44),vec3(.24,.06,.24),.03),5.,p);
    add(box(p-vec3(-.5,.16,-.62),vec3(.19,.025,.05),.02),6.,p);
    add(box(p-vec3(.1,.24,-.42),vec3(.07,.22,.2),.01),6.,p);
    add(length(p-vec3(-.85,.3,-.6))-.035,10.,p);
    add(cyl(p-vec3(-.85,.13,-.6),.13,.01,.003),1.,p);
    // bathroom
    add(box(p-vec3(.62,.08,-.56),vec3(.28,.07,.1),.04),6.,p);
    add(box(p-vec3(.86,.13,-.24),vec3(.07,.11,.1),.01),8.,p);
    // living room
    add(min(box(p-vec3(-.5,.1,.5),vec3(.3,.06,.13),.03),box(p-vec3(-.5,.17,.62),vec3(.3,.12,.04),.03)),5.,p);
    add(box(p-vec3(-.5,.035,.2),vec3(.3,.006,.17),.005),6.,p);
    add(cyl(p-vec3(-.5,.08,.2),.045,.08,.01),2.,p);
    add(box(p-vec3(-.5,.1,-.03),vec3(.26,.07,.025),.008),1.,p);
    add(length(p-vec3(-.88,.34,.12))-.04,10.,p);
    add(cyl(p-vec3(-.88,.15,.12),.15,.01,.003),1.,p);
    // kitchen
    add(box(p-vec3(.86,.14,.38),vec3(.08,.12,.3),.01),6.,p);
    add(box(p-vec3(.5,.13,.42),vec3(.09,.11,.2),.01),2.,p);
    add(length(p-vec3(.5,.36,.42))-.03,10.,p);
    add(cyl(p-vec3(.5,.3,.42),.06,.006,.002),1.,p);
  }
  storey(p-vec3(0.,e.y,0.),e.z,1.);
  vec3 c=p-vec3(0.,.62+e.x,0.);
  add(box(c,vec3(1.03,.02,.78),.008),0.,c);
  add(box(c-vec3(.3,.024,0.),vec3(.4,.006,.3),.004),4.,c);
}
`;
const FLAT = FLAT_BODY + `
float scene(vec3 p){ gd=1e9; apartment(p,uE); return gd; }
`;

// Steps 2 and 3: the same flat; photographs and device screens (rays marked 98) always show it open, whatever the model itself is doing.
const BUILD = FLAT_BODY + `
float scene(vec3 p){ gd=1e9; apartment(p,gClip==98. ? vec3(9.,9.,.12) : uE); return gd; }
`;

// Step 1: the open flat, a phone that goes round it, and a ring in the air wherever a photo is needed.
const CAPTURE = FLAT_BODY + `
// p in the frame of something at c that faces the middle of the flat: x sideways, y up, z towards the flat
vec3 facing(vec3 p, vec3 c){ vec3 n=normalize(vec3(-c.x,0.,-c.z)), d=p-c; return vec3(dot(d,vec3(n.z,0.,-n.x)),d.y,dot(d,n)); }
float scene(vec3 p){
  gd=1e9; apartment(p,uE);
  if(gClip==98.) return gd; // the photographs show the flat, not the phone that takes them
  for(int i=0;i<4;i++){
    float a=.05+.55*float(i);
    vec3 q=facing(p,vec3(1.45*cos(a),.62,1.45*sin(a)));
#ifdef LUX
    add(length(vec2(length(q.xy)-.22,q.z))-.003,14.,q);
#else
    add(length(vec2(length(q.xy)-.3,q.z))-.008,14.,q);
#endif
  }
  vec3 q=facing(p,uPhone.xyz);
  q.yz=mat2(.9,.436,-.436,.9)*q.yz; // held leaning forward, lens down at the rooms, so the screen shows from above
#ifdef LUX
  add(box(q,vec3(.2,.36,.022),.02),15.,q); // graphite body
#else
  add(box(q,vec3(.2,.36,.022),.02),0.,q); // white body
#endif
  add(box(q-vec3(0.,0.,-.022),vec3(.166,.326,.005),.004),13.,q); // screen, on the side away from the flat
  add(cyl(q.xzy-vec3(.11,.028,.26),.01,.045,.005),4.,q);          // lens, on the side towards it
  return gd;
}
`;

// /new4: the three steps as one story (see story below), with a model of its own, finer than the cards' flat:
// thin walls, real glazing, furniture with feet. Drawn with LUX and FINE defined (see fine in TAIL).
const STORY = `
// The four warm lights of the flat: floor lamp, bedside lamp, island lamp, bathroom sconce.
const vec3 LA=vec3(-.88,.37,.62), LB=vec3(-.84,.165,-.64), LC=vec3(.5,.215,.28), LD=vec3(.26,.26,-.4);
float glow(vec3 p){ return lamp(p,LA)+.6*lamp(p,LB)+.7*lamp(p,LC)+.6*lamp(p,LD); }
// The soft bloom round each light, where the ray passes it in front of whatever it hits at t.
float halo(vec3 ro, vec3 f, float t){
  float s=0.;
  for(int i=0;i<4;i++){
    vec3 c=i==0 ? LA : i==1 ? LB : i==2 ? LC : LD, oc=c-ro;
    float tc=dot(oc,f), d2=dot(oc,oc)-tc*tc;
    s+=step(0.,tc)*step(tc,t+.08)*step(c.y,gClip)*(.8*exp(-d2*1500.)+.12*exp(-d2*70.));
  }
  return s;
}
vec3 facing(vec3 p, vec3 c){ vec3 n=normalize(vec3(-c.x,0.,-c.z)), d=p-c; return vec3(dot(d,vec3(n.z,0.,-n.x)),d.y,dot(d,n)); }

// A show flat as an architect's model: the two walls at the back stand full height with their glazing,
// the two in front are cut down to a kerb so the rooms can be seen. Materials: 0 plaster, 1 honed dark stone, 2 oak,
// 4 glass, 5 charcoal velvet, 6 boucle, 8 travertine, 9 walnut, 10 light, 15 graphite, 16 brass, 18 linen.
void showFlat(vec3 p){
  add(box(p-vec3(0.,-.045,0.),vec3(1.22,.045,.97),.004),1.,p);                 // plinth
  add(box(p-vec3(0.,-.022,0.),vec3(1.2225,.004,.9725),.001),16.,p);            // a brass line let into its edge
  add(box(p-vec3(0.,.012,0.),vec3(1.,.012,.75),.002),2.,p);                    // oak floor
  float near=box(p-vec3(0.,.2,0.),vec3(1.02,.2,.77),0.);
  if(near>.06){ add(near,0.,p); return; }                                      // the rest is only worth evaluating near the rooms

  // outer walls
  float w=box(p-vec3(0.,.19,-.735),vec3(1.,.166,.015),.002);
  w=max(w,-box(p-vec3(-.5,.215,-.735),vec3(.3,.105,.05),.002));
  w=max(w,-box(p-vec3(.62,.27,-.735),vec3(.17,.045,.05),.002));
  float v=box(p-vec3(-.985,.19,0.),vec3(.015,.166,.75),.002);
  v=max(v,-box(p-vec3(-.985,.2,.34),vec3(.05,.145,.27),.002));
  v=max(v,-box(p-vec3(-.985,.215,-.42),vec3(.05,.105,.2),.002));
  w=min(w,v);
  w=min(w,box(p-vec3(0.,.04,.74),vec3(1.,.016,.01),.002));                     // front kerbs
  w=min(w,box(p-vec3(.99,.04,0.),vec3(.01,.016,.75),.002));
  // partitions: bedroom and bathroom at the back, living room and kitchen in front
  w=min(w,box(p-vec3(-.43,.172,-.08),vec3(.54,.148,.011),.002));
  w=min(w,box(p-vec3(.66,.172,-.08),vec3(.31,.148,.011),.002));
  w=min(w,box(p-vec3(.22,.172,-.4),vec3(.011,.148,.32),.002));
  w=min(w,box(p-vec3(.12,.172,.52),vec3(.011,.148,.2),.002));
  add(w,0.,p);
  // glazing, each with a slim graphite mullion
  float g=box(p-vec3(-.5,.215,-.735),vec3(.3,.105,.003),.001);
  g=min(g,box(p-vec3(.62,.27,-.735),vec3(.17,.045,.003),.001));
  g=min(g,box(p-vec3(-.985,.2,.34),vec3(.003,.145,.27),.001));
  g=min(g,box(p-vec3(-.985,.215,-.42),vec3(.003,.105,.2),.001));
  add(g,4.,p);
  float f=box(p-vec3(-.5,.215,-.735),vec3(.004,.105,.006),.001);
  f=min(f,box(p-vec3(-.985,.2,.34),vec3(.006,.145,.004),.001));
  f=min(f,box(p-vec3(-.985,.2,.16),vec3(.006,.145,.004),.001));
  f=min(f,box(p-vec3(-.985,.2,.52),vec3(.006,.145,.004),.001));
  add(f,15.,p);

  // bedroom: a low walnut bed with a linen headboard, bedside tables, a wardrobe wall
  add(box(p-vec3(-.5,.04,-.42),vec3(.26,.016,.275),.003),9.,p);
  add(box(p-vec3(-.5,.078,-.42),vec3(.24,.024,.255),.014),6.,p);
  add(box(p-vec3(-.5,.098,-.33),vec3(.246,.014,.17),.012),18.,p);
  vec3 q=p-vec3(-.5,0.,0.); q.x=abs(q.x);
  add(box(q-vec3(.11,.112,-.6),vec3(.085,.016,.045),.014),6.,p);
  add(box(p-vec3(-.5,.15,-.705),vec3(.3,.11,.012),.006),18.,p);
  add(box(q-vec3(.35,.055,-.65),vec3(.05,.03,.05),.003),9.,p);
  add(box(p-vec3(.185,.165,-.42),vec3(.022,.14,.22),.002),9.,p);
  add(box(p-vec3(.162,.165,-.42),vec3(.002,.06,.003),.001),16.,p);
  add(cap(p,vec3(-.84,.085,-.64),vec3(-.84,.15,-.64),.0035),16.,p);
  add(cyl(p-vec3(-.84,.165,-.64),.017,.024,.003),10.,p);
  add(box(p-vec3(-.5,.026,-.3),vec3(.36,.003,.36),.002),6.,p);                 // rug under the bed

  // bathroom: travertine floor, a hollowed tub, a vanity with a brass tap and a line of light
  add(box(p-vec3(.6,.026,-.4),vec3(.36,.003,.3),.001),8.,p);
  add(max(box(p-vec3(.62,.075,-.58),vec3(.27,.05,.1),.03),-box(p-vec3(.62,.1,-.58),vec3(.24,.05,.075),.03)),8.,p);
  add(box(p-vec3(.9,.085,-.26),vec3(.06,.06,.12),.003),9.,p);
  add(box(p-vec3(.9,.149,-.26),vec3(.063,.005,.123),.002),8.,p);
  add(cap(p,vec3(.93,.155,-.26),vec3(.93,.19,-.26),.004),16.,p);
  add(box(p-vec3(.236,.26,-.4),vec3(.004,.007,.06),.002),10.,p);

  // living room: a long velvet sofa against the wall, a round travertine table on a boucle rug, a brass floor lamp
  add(box(p-vec3(-.5,.026,.34),vec3(.36,.003,.22),.002),6.,p);
  add(box(p-vec3(-.5,.072,.08),vec3(.31,.026,.105),.014),5.,p);
  add(box(p-vec3(-.5,.135,-.03),vec3(.31,.06,.02),.012),5.,p);
  q=p-vec3(-.5,0.,0.); q.x=abs(q.x);
  add(box(q-vec3(.31,.095,.065),vec3(.02,.05,.115),.012),5.,p);
  add(box(q-vec3(.1,.107,.09),vec3(.095,.012,.085),.01),5.,p);                // seat cushions
  add(box(q-vec3(.2,.13,.02),vec3(.045,.04,.014),.012),6.,p);                 // a pale cushion at each end
  add(cyl(vec3(q.x-.27,p.y-.035,abs(p.z-.08)-.08),.012,.005,.001),16.,p);     // brass feet
  add(cyl(p-vec3(-.5,.092,.37),.007,.105,.003),8.,p);
  add(cyl(p-vec3(-.5,.055,.37),.031,.03,.004),16.,p);
  add(box(p-vec3(-.12,.085,.36),vec3(.055,.03,.06),.02),6.,p);                // an armchair
  add(box(p-vec3(-.07,.13,.36),vec3(.014,.045,.06),.012),6.,p);
  add(cyl(p-vec3(-.88,.03,.62),.006,.04,.002),16.,p);
  add(cap(p,vec3(-.88,.03,.62),vec3(-.88,.34,.62),.0035),16.,p);
  add(cyl(p-vec3(-.88,.37,.62),.03,.042,.004),10.,p);

  // kitchen: a walnut run and an island, both under travertine, two stools, a lamp on the island
  add(box(p-vec3(.9,.085,.34),vec3(.06,.06,.32),.003),9.,p);
  add(box(p-vec3(.9,.149,.34),vec3(.063,.005,.323),.002),8.,p);
  add(box(p-vec3(.5,.085,.4),vec3(.075,.06,.2),.003),9.,p);
  add(box(p-vec3(.5,.149,.4),vec3(.085,.005,.21),.002),8.,p);
  q=p-vec3(.36,0.,.4); q.z=abs(q.z)-.09;
  add(cyl(q-vec3(0.,.105,0.),.006,.026,.004),5.,p);
  add(cap(q,vec3(0.,.03,0.),vec3(0.,.1,0.),.004),16.,p);
  add(cap(p,vec3(.5,.155,.28),vec3(.5,.2,.28),.0035),16.,p);
  add(cyl(p-vec3(.5,.215,.28),.016,.026,.003),10.,p);
  add(cap(p,vec3(.93,.155,.2),vec3(.93,.19,.2),.004),16.,p);
}

float scene(vec3 p){
  gd=1e9; showFlat(p);
  if(gClip==98.) return gd; // photographs and screens show the flat alone
  if(uPhoto.y<-.5){
    // step 1: the phone that goes round the flat, leaning forward with its lens on the rooms
    vec3 q=facing(p,uPhone.xyz);
    q.yz=mat2(.9,.436,-.436,.9)*q.yz;
    add(box(q,vec3(.2,.36,.018),.02),16.,q);
    add(box(q-vec3(0.,0.,-.018),vec3(.186,.346,.004),.012),13.,q);
    add(cyl(q.xzy-vec3(.11,.024,.26),.008,.04,.004),4.,q);
  }
  return gd;
}
`;

const TAIL = `
float map(vec3 p){ return max(scene(p),p.y-gClip); }
vec3 palette(float m){
#ifdef LUX
  // smoked oak, honed dark stone, charcoal velvet, bouclé, travertine, bronze: a show flat, not a toy
  if (m < .5) return vec3(.88,.86,.82);
  if (m < 1.5) return vec3(.13,.125,.14);
  if (m < 2.5) return vec3(.55,.45,.36);
  if (m < 3.5) return vec3(.42,.5,.38);
  if (m < 4.5) return vec3(.42,.46,.5);
  if (m < 5.5) return vec3(.2,.19,.25);
  if (m < 6.5) return vec3(.84,.8,.74);
  if (m < 7.5) return vec3(.24,.34,.26);
  if (m < 8.5) return vec3(.8,.76,.7);
  if (m < 9.5) return vec3(.34,.27,.2);
  if (m > 17.5) return vec3(.6,.56,.5);
  if (m > 15.5) return vec3(.8,.6,.3);
  if (m > 14.5) return vec3(.12,.12,.13);
  return vec3(.86,.78,.62);
#endif
  if (m < .5) return vec3(.9,.89,.87);
  if (m < 1.5) return vec3(.2,.2,.26);
  if (m < 2.5) return vec3(.78,.62,.45);
  if (m < 3.5) return vec3(.6,.78,.45);
  if (m < 4.5) return vec3(.62,.78,.92);
  if (m < 5.5) return vec3(.6,.55,.8);
  if (m < 6.5) return vec3(.88,.84,.78);
  if (m < 7.5) return vec3(.3,.55,.3);
  if (m < 8.5) return vec3(.8,.8,.83);
  if (m < 9.5) return vec3(.6,.9,.2);
  if (m > 13.5) return vec3(.6,.9,.2); // capture's rings
  return vec3(.86,.78,.62);
}
vec3 normal(vec3 p){
  vec2 k=vec2(.001,-.001); // tetrahedron: four samples instead of six
  return normalize(k.xyy*map(p+k.xyy)+k.yyx*map(p+k.yyx)+k.yxy*map(p+k.yxy)+k.xxx*map(p+k.xxx));
}
float shadow(vec3 ro, vec3 rd){
  float r=1., t=.02;
  for(int i=0;i<22;i++){ float h=map(ro+rd*t); r=min(r,7.*h/t); t+=clamp(h,.02,.3); if(r<.005||t>4.) break; }
  return clamp(r,0.,1.);
}
float ao(vec3 p, vec3 n){
  float o=0., s=1.;
  for(int i=1;i<=3;i++){ float h=.05*float(i); o+=(h-map(p+n*h))*s; s*=.7; }
  return clamp(1.-3.*o,0.,1.);
}
// Lines of a square grid, about two pixels wide whatever the zoom.
float lines(vec3 q, vec3 hide, float cells, float w){
  vec3 l=1.-smoothstep(w,2.*w,abs(fract(q*cells+.5)-.5)/cells);
  l*=step(abs(hide),vec3(.9)); // a line family cannot show on a face parallel to it
  return max(l.x,max(l.y,l.z));
}
#ifdef LUX
const vec3 LIME=vec3(.79,.74,1.); // lavender, the accent of the luxury look
#else
const vec3 LIME=vec3(.69,.99,.22);
#endif

#ifdef FINE
// The fine look of /new4's story: materials with a grain and a finish of their own, a highlight from the key light,
// and one mirrored bounce on everything polished. Detail fades out where it would be finer than a pixel (px).
float h21(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+1.),f.x),f.y); }
float fbm(vec2 p){ return (.5*vnoise(p)+.25*vnoise(p*2.03+7.)+.125*vnoise(p*4.01+3.))/.875; }
vec3 fine(vec3 p, vec3 n, vec3 f, vec3 q, float m, float dif, float occ, float px){
  vec3 alb=pow(palette(m),vec3(2.2)), F0=vec3(.04);
  float gloss=0., rough=.8, soft=clamp(.0035/px,0.,1.);
  if(m<.5){ alb*=.74+.06*fbm(q.xy*7.+q.z*7.); }                                              // plaster
  else if(m<1.5){ rough=.22; gloss=.6; alb*=.7+.6*fbm(q.xz*11.); }                            // honed dark stone
  else if(m<2.5){                                                                             // oak boards, laid along x
    vec2 pl=vec2(q.x/.5+.37*floor(q.z/.07),q.z/.07), id=floor(pl), e=min(fract(pl),1.-fract(pl))*vec2(.5,.07);
    alb*=(.8+.4*h21(id))*(.9+.2*soft*fbm(vec2(q.x*22.,q.z*150.)+id*7.))*mix(1.,.5,soft*(1.-smoothstep(0.,.004,min(e.x,e.y))));
    rough=.36; gloss=.3;
  }
  else if(m>3.5 && m<4.5){ alb=vec3(.012,.02,.03); rough=.08; gloss=1.; F0=vec3(.09); }      // glass
  else if((m>4.5 && m<6.5) || m>17.5){ rough=.95; alb*=.72+.2*fbm(q.xz*34.+q.y*34.)*soft; } // velvet, boucle, linen
  else if(m>7.5 && m<8.5){ rough=.3; gloss=.35; alb*=.84+.26*fbm(vec2(q.x*3.+q.z*2.,(q.y+q.z)*40.)); } // travertine, veined
  else if(m>8.5 && m<9.5){ rough=.42; gloss=.14; alb*=.8+.4*fbm(vec2(q.y*70.+q.x*4.,q.z*5.)); }        // walnut
  else if(m>15.5 && m<16.5){ alb=vec3(0.); F0=vec3(.96,.72,.36); rough=.28; gloss=1.; }      // brass
  vec3 L=normalize(vec3(.45,.85,.55)), V=-f, H=normalize(L+V);
  float ndv=clamp(dot(n,V),0.,1.), a=rough*rough, k=max(dot(n,H),0.), D=a*a/(3.1416*pow(k*k*(a*a-1.)+1.,2.));
  vec3 F=F0+(1.-F0)*pow(1.-ndv,5.);
  vec3 key=vec3(1.5,1.4,1.25)*(1.-.68*uDusk), warm=uDusk*vec3(2.9,1.6,.7); // evening: the lamps carry the room
  vec3 c=alb*(dif*key+(.5+.5*n.y)*occ*vec3(.2,.23,.36)+(.5-.5*n.y)*occ*vec3(.12,.09,.06)+occ*warm*glow(p));
  c+=min(D,6.)*.2*F*dif*key;
  if(gloss>0.){
    vec3 R=reflect(f,n), env=.45*mix(vec3(.85,.58,.4),vec3(.07,.09,.2),smoothstep(-.15,.55,R.y));
    float t=.02, h=1.;
    for(int i=0;i<24;i++){ h=map(p+n*.004+R*t); if(h<.003 || t>3.) break; t+=h; }
    if(h<.003){ // what the surface mirrors, lit simply
      float rm=gm; vec3 rp=p+R*t;
      env=(rm>9.5 && rm<10.5) ? vec3(2.6,1.9,1.) : pow(palette(rm),vec3(2.2))*(vec3(.32,.35,.46)+warm*glow(rp))*exp(-t);
    }
    c+=env*F*gloss*(.4+.6*occ);
  }
  return c;
}
// Devices: a screen with rounded corners that follow the body's, a black bezel of even width round it, then a titanium edge
// that catches the light. d as in the panel code; rim is the width of the body past the screen (laptop .06, phone .1).
float rbox(vec2 d, vec2 b, float r){ vec2 e=abs(d)-b+r; return length(max(e,0.))+min(max(e.x,e.y),0.)-r; }
float screenEdge(vec2 d, float kx, float rim){ return rbox(d,vec2(kx,1.),max(.14-rim,.03)); } // below 0 on the screen
vec3 chassis(vec2 d, float kx, float rim){
  float b=screenEdge(d,kx,rim)/rim;
  return b<.5 ? vec3(.012,.012,.018) : mix(vec3(.2,.2,.23),vec3(.5,.5,.55),.5+.45*d.y)+.16*smoothstep(.8,1.,b);
}
#endif

// One of the five photographs, in its own flat coordinates: l.y runs -1..1 over the picture.
// They drift a little, and gather towards the middle of the card as uPhoto.y goes to 1.
vec2 photo(vec2 uv, float i, vec4 P){
  if(P.z<0.) return vec2(9.);
  if(P.z>0.){ vec2 d=uv-P.xy; return mat2(cos(P.w),-sin(P.w),sin(P.w),cos(P.w))*d/P.z; }
  vec2 home=vec2(i<1.5 ? -.41 : .41, mod(i,2.)<.5 ? .3 : -.27)+vec2(.03,-.02)*(i-1.5);
  if(i>3.5) home=vec2(.02,.03); // the fifth lies on top, in the middle
  float g=uPhoto.y, a=(.09-.06*i)*(1.-g)+.02*sin(.6283*uTime+i*1.7);
  vec2 d=uv-mix(home+.015*vec2(sin(.3142*uTime+i*2.),cos(.3142*uTime+i)),vec2(0.,-.05),g);
  d=mat2(cos(a),-sin(a),sin(a),cos(a))*d/mix(.235+.015*mod(i,2.),.1,g);
  d.x/=1.+(.12-.08*i)*d.y*(1.-g); // a little keystone, as if each panel were tilted in space
  return d;
}

void main(){
  vec2 uv=(2.*gl_FragCoord.xy-uRes)/uRes.y;
  uv.y-=uShift; // cards keep their subject in the upper part, clear of the text
  vec3 fw=normalize(uTgt-uPos), r=normalize(cross(fw,vec3(0.,1.,0.))), u=cross(r,fw);
  r=r*cos(uRoll)+u*sin(uRoll); u=cross(r,fw); // banking
  // One camera for both looks: at uPersp 0 the rays are parallel (the isometric model view),
  // at 1 they fan out from uPos (inside the rooms). In between they do a bit of both, so the
  // move from one to the other is a glide, not a switch of projection.
  vec2 cv=uFrame.z>0. ? (uv-uFrame.xy)/uFrame.z : uv;
  vec3 o=cv.x*r+cv.y*u;
  vec3 ro=uPos+o*uView.x*(1.-uPersp), f=normalize(fw+o*.7*uPersp);
  gClip=uClip;

  // Photographs: each is the same scene seen through the camera that "took" it, so the
  // pictures and the model they turn into cannot disagree. A pixel is traced once either way.
  bool inP=false; vec2 l=vec2(0.); float under=0., pid=-1.; vec3 K=vec3(1.33,0.,1.);
  bool viewfinder=uPhoto.y<-.5; // /new4's story, step 1: panel 0 is a large phone whose screen is its camera
  if(uPhoto.x>0.) for(int i=0;i<5;i++){
    vec2 d=photo(uv,float(i),uPanel[i]);
    vec3 k=uKind[i]; if(k.x<=0.) k=vec3(1.33,0.,1.);
    float rim=k.y>1.5 ? .06 : k.y>.5 ? .1 : .07, rnd=k.y>.5 ? .14 : 0.; // devices have a rounded edge; a phone's is wide enough to read as its body
    vec2 e=abs(d)-vec2(k.x+rim,1.+rim);
    if(length(max(e+rnd,0.))+min(max(e.x,e.y)+rnd,0.)-rnd<0.){
      inP=true; l=d; under=0.; K=k; pid=float(i);
      vec3 w=normalize(uCamT[i]-uCamP[i]), a=normalize(cross(w,vec3(0.,1.,0.)));
      ro=uCamP[i]; f=normalize(w+(d.x*a+d.y*cross(a,w))*.5); gClip=98.; // 98: "this ray is a photograph", see the capture scene
    } else {
      e=abs(d-vec2(.08,-.12))-vec2(k.x+rim,1.+rim);
      under=max(under,1.-smoothstep(0.,.35,max(e.x,e.y))); // soft shadow of a panel on what lies behind it
    }
  }
  float sweep=uPhoto.z>0. ? uPhoto.z*3.-1.5 : -9.; // the scan line crossing each photograph, left to right
  float past=max(abs(l.x)-K.x,abs(l.y)-1.);
#ifdef FINE
  if(K.y>.5) past=screenEdge(l,K.x,K.y>1.5 ? .06 : .1);
#endif
  if(inP && past>0.){ // the white edge of a print, the body of a device
#ifdef LUX
#ifdef FINE
    gl_FragColor=vec4(K.y>.5 ? chassis(l,K.x,K.y>1.5 ? .06 : .1) : mix(vec3(.93,.91,.87),LIME,step(l.x,sweep)*.35),1.)*uPhoto.x;
    return;
#endif
    gl_FragColor=vec4(K.y>.5 ? (viewfinder ? vec3(.5,.5,.55) : vec3(.17,.17,.19))+.05*(l.y+1.) : mix(vec3(.9,.88,.84),LIME,step(l.x,sweep)*.35),1.)*uPhoto.x; // dark titanium devices, ivory prints
#else
    gl_FragColor=vec4(K.y>.5 ? vec3(.93,.93,.95) : mix(vec3(.93),LIME,step(l.x,sweep)*.55),1.)*uPhoto.x; // devices are white so they stand out on the dark page
#endif
    return;
  }
  if(!inP && uClip<-.12){ // no model in the open: only what lies between the photographs or devices
    vec4 o=vec4(0.,0.,0.,.5*under*uPhoto.x);
    if(uKind[0].y>1.5){
      // the laptop's base, hinged under its screen
      vec2 b=(uv-uPanel[0].xy)/uPanel[0].z; float y=-1.06-b.y;
#ifdef LUX
      if(y>0. && y<.2 && abs(b.x)<uKind[0].x+.06+.5*y) o=vec4(vec3(.2,.2,.22)+.06*step(y,.02),1.); // titanium like the lid, the hinge catching the light
#else
      if(y>0. && y<.2 && abs(b.x)<uKind[0].x+.06+.5*y) o=vec4(vec3(.86,.86,.89)-.25*step(y,.02),1.); // white like the lid, with the hinge as a darker line
#endif
      // one link, leaving the laptop for each phone along its own arc
      float g=0.;
      for(int k=0;k<3;k++){
        vec2 A=uPanel[0].xy+vec2(uKind[0].x*uPanel[0].z,0.), B=uPanel[k+1].xy-vec2(.5*uPanel[k+1].z,0.), C=.5*(A+B)+vec2(0.,.3-.3*float(k));
        float near=9.;
#ifdef LUX
        // a continuous line: distance to the curve's chords, not to points along it
        vec2 P=A;
        for(int j=1;j<=24;j++){ float q=uLink[k]*float(j)/24.; vec2 N=mix(mix(A,C,q),mix(C,B,q),q), pa=uv-P, ba=N-P; near=min(near,length(pa-ba*clamp(dot(pa,ba)/max(dot(ba,ba),1e-8),0.,1.))); P=N; }
        near*=1.8; // finer
#else
        for(int j=0;j<=14;j++){ float q=uLink[k]*float(j)/14.; near=min(near,length(uv-mix(mix(A,C,q),mix(C,B,q),q))); }
#endif
        float q=uLink[k]; // the head of the link glows wider than its trail
        g+=step(.001,q)*(exp(-near*near*2500.)+.8*(1.-step(.999,q))*exp(-dot(uv-mix(mix(A,C,q),mix(C,B,q),q),uv-mix(mix(A,C,q),mix(C,B,q),q))*500.));
      }
      g=min(g*uLink.w,1.);
      o=vec4(mix(o.rgb,LIME,g),max(o.a,g));
    }
    gl_FragColor=o;
    return;
  }

  float t=0., best=1e9, tBest=0.; bool hit=false;
  for(int i=0;i<90;i++){
    float h=map(ro+f*t);
    if(h<best){ best=h; tBest=t; }
    if(h<.001){ hit=true; break; }
    t+=h; if(t>18.) break;
  }
  float px=inP ? .004*tBest : mix(2.*uView.x,1.4*tBest,uPersp)/uRes.y;
  float alpha = hit ? 1. : 1.-smoothstep(0.,px,best);
  float cut=min(uScan,uClip); // where the scan plane is working
  vec3 col=vec3(0.);
  if(alpha>0.){
    if(!hit) t=tBest;
    vec3 p=ro+f*t, n=normal(p);
    map(p); float m=gm; vec3 q=gq;
    vec3 L=normalize(vec3(.45,.85,.55));
    float dif=clamp(dot(n,L),0.,1.)*shadow(p+n*.01,L), occ=ao(p,n);

    // physical: a lit architectural model
    vec3 alb=pow(palette(m),vec3(2.2));
    // uDusk dims the sun so the warm lamps of a scene carry the mood
    vec3 phys=alb*(dif*vec3(1.5,1.43,1.3)*(1.-.5*uDusk)+(.5+.5*n.y)*occ*vec3(.42,.45,.58)+uDusk*occ*vec3(2.2,1.3,.6)*glow(p));
#ifdef FINE
    phys=fine(p,n,f,q,m,dif,occ,px);
#endif
    if(m>9.5 && m<10.5) phys=vec3(2.6,1.9,1.);
#ifdef LUX
    if(m>13.5 && m<14.5) phys=LIME*1.4;
#endif
    if(m>12.5 && m<13.5){ // phone screen: a camera app (corner brackets, shutter button) that flashes white on each photo
      vec2 s=abs(q.xy);
      float corner=step(min(abs(s.x-.13),abs(s.y-.24)),.009)*step(s.x,.139)*step(s.y,.249)*step(.07,s.x)*step(.17,s.y);
      phys=mix(vec3(.004,.004,.008)+LIME*2.5*corner+vec3(3.)*step(length(q.xy+vec2(0.,.295)),.028),vec3(5.),uPhone.w);
    }
    if(m>10.5 && m<11.5){ // lit pool water; every term repeats after 10 s
      float ph=.62832*uTime, w=.5+.25*sin(q.x*31.+1.5*sin(q.z*17.+ph)+2.*ph)+.25*sin(q.z*23.-1.5*sin(q.x*13.-ph)+ph);
      phys=mix(vec3(.03,.26,.33),vec3(.08,.42,.48),w*w)*(.6+.6*dif)+vec3(0.,.06,.07);
    }
#ifdef FINE
    phys=phys*(2.51*phys+.03)/(phys*(2.43*phys+.59)+.14); // filmic: deep shadows, highlights that roll off
#else
    phys=phys/(1.+.35*phys);
#endif

    // digital: dark body, measured lime grid, glowing glass and edges
    float fres=pow(1.-clamp(dot(n,-f),0.,1.),2.);
    // furniture keeps a lilac tint so the rooms still read once everything is dark
    vec3 body=(m>4.5 && m<6.5) ? vec3(.1,.085,.22) : vec3(.014,.014,.04);
    vec3 digi=body*(.7+1.6*dif)*(.5+.5*occ);
    digi+=LIME*LIME*(.42*lines(q,n,4.,inP ? .002+.004*t : 1.3*uView.x/uRes.y)*(.35+.65*occ)+.14*fres);
    if(m>3.5 && m<4.5) digi+=LIME*LIME*.3;

    // the model is digital below the scan plane; a photograph is digital where its scan line has passed
    float dg=inP ? smoothstep(.03,-.03,l.x-sweep) : smoothstep(.02,-.02,p.y-uScan);
    col=mix(phys,digi,dg);
    if(!inP) col+=LIME*uPlane*exp(-abs(p.y-cut)*45.); // light where the scan is cutting
    col=pow(col,vec3(1./2.2))*alpha;
#ifdef FINE
    col+=vec3(1.,.74,.44)*halo(ro,f,t)*(1.-dg)*alpha; // the lamps bloom
#endif
  }
#ifdef FINE
  if(alpha<1. && f.y<0.){ // the model's soft shadow on the ground it stands on
    vec2 g=abs((ro+f*((-.09-ro.y)/f.y)).xz)-vec2(1.22,.97);
    alpha+=(1.-alpha)*.6*exp(-max(length(max(g,0.))+min(max(g.x,g.y),0.),0.)*7.)*smoothstep(-.2,0.,gClip);
  }
#endif
  if(inP){
    // a photograph is opaque: evening sky behind the building, darkness once it is scanned
    vec3 sky=mix(mix(vec3(.5,.42,.5),vec3(.13,.15,.3),.5+.5*l.y),vec3(.02,.02,.05),smoothstep(.03,-.03,l.x-sweep));
    col+=sky*(1.-alpha);
    col+=LIME*exp(-abs(l.x-sweep)*30.)*step(.001,uPhoto.z)*step(uPhoto.z,.999);
    if(K.y>.5) col=mix(vec3(.012,.012,.02)+.012*(l.y+1.),col,K.z); // a sleeping screen is black glass
#ifdef LUX
    if(viewfinder && pid<.5){ // the camera app: a shutter button, and the white flash of each photo
      float b=length(l-vec2(0.,-.78));
      col=mix(col,vec3(1.),max(1.-smoothstep(.07,.08,b),(1.-smoothstep(.008,.016,abs(b-.105)))));
      col=mix(col,vec3(1.),uPhone.w);
    }
#endif
    gl_FragColor=vec4(col,1.)*uPhoto.x;
    return;
  }

#ifdef FINE
  if(uFrame.w>0.){
    // The story's hand-over to step 3: the model's own picture has shrunk to where the laptop's screen will be, and the laptop
    // is drawn round it exactly as the panel code above draws it, so the switch to that panel changes nothing on screen.
    vec2 d=(uv-uFrame.xy)/(uFrame.z*.5/.7), e=abs(d)-vec2(1.61,1.06); vec4 c=vec4(0.);
    if(length(max(e+.14,0.))+min(max(e.x,e.y)+.14,0.)-.14<0.){
      if(screenEdge(d,1.55,.06)>0.){ float gone=1.-min(1.,3.*uFrame.w); col*=gone; alpha*=gone; c=vec4(chassis(d,1.55,.06),1.); }
      else c=vec4(col+mix(vec3(.5,.42,.5),vec3(.13,.15,.3),.5+.5*d.y)*(1.-alpha),1.);
    } else {
      float gone=1.-min(1.,3.*uFrame.w); col*=gone; alpha*=gone; // what the screen will crop off the model goes first
      e=abs(d-vec2(.08,-.12))-vec2(1.61,1.06);
      c=vec4(0.,0.,0.,.5*(1.-smoothstep(0.,.35,max(e.x,e.y))));
      float y=-1.06-d.y;
      if(y>0. && y<.2 && abs(d.x)<1.61+.5*y) c=vec4(vec3(.2,.2,.22)+.06*step(y,.02),1.);
    }
    col=mix(col,c.rgb,uFrame.w); alpha=mix(alpha,c.a,uFrame.w);
  }
#endif
  // the scanning grid itself: a see-through plane at the scan height
  float tp=(cut-ro.y)/f.y; vec3 pp=ro+f*tp;
  vec2 e=vec2(1.72,1.42)-abs(pp.xz);
  if(uPlane>0. && min(e.x,e.y)>0. && (alpha<=0. || tp<t)){
    float pa=uPlane*(.07+.45*lines(vec3(pp.x,0.,pp.z),vec3(0.,1.,0.),4.,1.3*uView.x/uRes.y)+.9*(1.-smoothstep(.01,.03,min(e.x,e.y))));
    pa=min(pa,1.);
    gl_FragColor=vec4(LIME*.85*pa+col*(1.-pa), pa+alpha*(1.-pa));
    return;
  }
  gl_FragColor=vec4(col,alpha);
}
`;

const LOOP = 14; // seconds
const ease = (t: number, a: number, b: number) => {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

/** Everything that changes over the loop, as a pure function of time. Exported for the self-check below. */
export function timeline(time: number) {
  const t = ((time % LOOP) + LOOP) % LOOP;
  // 1.5-4.5 scan up (physical -> digital), 11.6-13.6 scan back down
  const up = (t - 1.5) / 3;
  const down = (t - 11.6) / 2;
  const sweep = up > 0 && up < 1 ? up : down > 0 && down < 1 ? 1 - down : -1;
  const digital = up >= 1 && down <= 0;
  // 5.3-7.3 the parts leave one after another, 9.3-11 they return in reverse order
  const roof = ease(t, 5.3, 6.5) - ease(t, 9.9, 11);
  const upper = ease(t, 5.7, 6.9) - ease(t, 9.6, 10.7);
  const walls = ease(t, 6.2, 7.3) - ease(t, 9.3, 10.2);
  return {
    scan: sweep >= 0 ? -0.15 + 2.1 * sweep : digital ? 99 : -99,
    plane: sweep >= 0 ? Math.min(1, 8 * Math.min(sweep, 1 - sweep)) : 0,
    lift: [0.95 * upper + 0.8 * roof, 0.95 * upper, 0.35 * walls] as const,
    view: [1.75 + 0.7 * roof, 0.6 + 0.8 * roof] as const, // pull back to keep the exploded house in frame
  };
}

if (process.env.NODE_ENV !== "production") {
  // self-check: the loop must start and end in the same assembled, physical state
  const a = timeline(0), b = timeline(LOOP - 1e-6), mid = timeline(8);
  console.assert(a.scan === -99 && b.scan === -99 && a.lift.every((v) => v === 0) && b.lift.every((v) => Math.abs(v) < 1e-9), "HomeScan: loop does not close");
  console.assert(mid.scan === 99 && mid.lift[0] > 1.74 && mid.plane === 0, "HomeScan: not fully exploded and digital mid-loop");
}

type V3 = readonly [number, number, number];
/** One camera stop: where it is, what it looks at, 0 (isometric) .. 1 (perspective), half-height of the isometric view. */
type Key = readonly [pos: V3, tgt: V3, persp: number, size: number];

// Catmull-Rom through the four values around a segment: passes through b and c with a continuous velocity.
const cr = (a: number, b: number, c: number, d: number, u: number) =>
  0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);

/** The camera at time t on a closed path with one key per second, so the loop has no seam. */
export function camera(keys: readonly Key[], t: number) {
  const n = keys.length, i = ((Math.floor(t) % n) + n) % n, u = t - Math.floor(t);
  const k = [keys[(i + n - 1) % n], keys[i], keys[(i + 1) % n], keys[(i + 2) % n]];
  const at = (pick: (key: Key) => number) => cr(pick(k[0]), pick(k[1]), pick(k[2]), pick(k[3]), u);
  const v3 = (j: 0 | 1) => [0, 1, 2].map((c) => at((key) => key[j][c])) as unknown as V3;
  return { pos: v3(0), tgt: v3(1), persp: Math.min(1, Math.max(0, at((key) => key[2]))), size: at((key) => key[3]) };
}

// The isometric establishing shot sits 3 units from the model along this direction. At that
// distance the perspective view shows about as much as the isometric one, so blending the two
// changes the look of the picture, not its size.
const ISO = [0.526, 0.577, 0.6245];
const iso = (c: V3, size: number): Key => [[c[0] + 3 * ISO[0], c[1] + 3 * ISO[1], c[2] + 3 * ISO[2]], c, 0, size];

/**
 * Each card flies one continuous 13 s camera path (film() wraps it in the photo and scan phases): an isometric establishing shot,
 * a dolly in while the building opens, a flight through the rooms that are modelled, and a
 * pull-back while it closes. `open` returns the scene's moving parts [uE.x, uE.y, uE.z].
 */
type Shot = readonly [pos: V3, tgt: V3];
const FILMS: Record<"villa" | "resort" | "flat", { keys: readonly Key[]; open: (t: number) => V3; top: number; photos: readonly [Shot, Shot, Shot, Shot, Shot] }> = {
  // Villa: up the deck, in through the front door, living room, kitchen and dining, out through the open roof over the terrace.
  villa: {
    keys: [
      iso([0, 0.25, 0], 2.4),
      iso([0, 0.25, 0], 2.15),
      [[0.95, 1.2, 2.15], [0, 0.25, 0.3], 0.6, 2],
      [[0.25, 0.5, 1.75], [0, 0.25, 0], 1, 2],
      [[0, 0.28, 1.1], [0, 0.24, -0.2], 1, 2],
      [[0, 0.28, 0.45], [-0.4, 0.2, -0.3], 1, 2],
      [[-0.18, 0.34, 0.22], [-0.6, 0.14, -0.5], 1, 2],
      [[-0.1, 0.34, -0.05], [0.8, 0.15, -0.2], 1, 2],
      [[0.3, 0.38, -0.3], [0.45, 0.15, 0.9], 1, 2],
      [[0.35, 1.1, -0.4], [0.2, 0, 0.9], 1, 2],
      [[1, 1.5, 1.2], [0, 0.2, 0.3], 0.7, 2.2],
      [[1.5, 1.9, 1.85], [0, 0.25, 0], 0.15, 2.35],
      iso([0, 0.25, 0], 2.4),
      iso([0, 0.25, 0], 2.4),
    ],
    top: 0.8,
    // the five photographs: exterior, living room, kitchen, terrace, dining table
    photos: [[[1.7, 0.75, 2.3], [0, 0.3, 0]], [[0.15, 0.36, 0.45], [-0.6, 0.15, -0.4]], [[-0.35, 0.38, -0.35], [0.7, 0.15, 0.1]], [[-1.3, 0.4, 1.7], [0.3, 0.1, 0.9]], [[-0.25, 0.4, 0.6], [0.4, 0.15, 0.15]]],
    // roof clears while the camera comes up the deck and returns on the pull-back; the door opens ahead of the camera and shuts behind it
    open: (t) => [2.6 * (ease(t, 1.8, 4) - ease(t, 10, 12.5)), ease(t, 2.6, 3.6) - ease(t, 6, 7), 0],
  },
  // Resort: down over the infinity pool, past the loungers and a palm, in through the sliding lobby glass, up through the atrium to the guest room, out through its window.
  resort: {
    keys: [
      iso([0, 0.3, 0], 2.35),
      iso([0, 0.3, 0], 2.15),
      [[1.3, 1.2, 2], [0.2, 0.1, 0.5], 0.6, 2],
      [[0.95, 0.5, 1.55], [-0.1, 0.1, 0.2], 1, 2],
      [[0.4, 0.24, 0.85], [-0.5, 0.15, -0.3], 1, 2],
      [[-0.15, 0.2, 0.3], [-0.6, 0.15, -0.5], 1, 2],
      [[-0.5, 0.18, -0.12], [-0.3, 0.14, -0.7], 1, 2],
      [[-0.6, 0.17, -0.5], [-0.1, 0.16, -0.85], 1, 2],
      [[-1.08, 0.19, -0.6], [-0.3, 0.2, -0.8], 1, 2],
      [[-1.2, 0.44, -0.58], [-0.75, 0.45, -0.85], 1, 2],
      [[-1.12, 0.53, -0.52], [-0.72, 0.42, -0.85], 1, 2],
      [[-0.95, 0.52, -0.18], [0.2, 0.1, 0.8], 1, 2],
      [[0.9, 1.3, 1.5], [0, 0.2, 0.2], 0.6, 2.2],
      iso([0, 0.3, 0], 2.35),
    ],
    top: 1.45,
    // exterior, infinity pool, lobby, loungers under the palms, guest room
    photos: [[[2, 1, 2.4], [0, 0.45, 0]], [[1.3, 0.32, 1.6], [0, 0.1, 0.6]], [[-0.85, 0.15, -0.4], [-0.1, 0.14, -0.9]], [[-0.5, 0.35, 1.5], [-1.2, 0.15, 0.5]], [[-1.25, 0.55, -0.45], [-0.72, 0.42, -0.85]]],
    // lobby glass slides apart for the way in; the guest room's glass opens for the way out over the pool
    open: (t) => [ease(t, 3.5, 5.5) - ease(t, 11, 12.5), ease(t, 8.8, 10) - ease(t, 11.3, 12.5), 0],
  },
  // Flat: ceiling and walls rise; the camera tracks along the open front past living room and kitchen, rounds the corner, and rises over the bathroom to the bedroom. It never pivots on the spot, so it never stares at the floor.
  flat: {
    keys: [
      iso([0, 0.2, 0], 1.75),
      iso([0, 0.2, 0], 1.6),
      [[1.1, 1.3, 1.7], [-0.1, 0.2, 0.2], 0.6, 1.6],
      [[0.3, 0.9, 1.5], [-0.3, 0.15, 0.2], 1, 1.6],
      [[-0.15, 0.58, 1.1], [-0.5, 0.1, 0.2], 1, 1.6],
      [[-0.2, 0.52, 1.05], [-0.5, 0.1, 0.15], 1, 1.6],
      [[0.42, 0.52, 1.05], [0.6, 0.12, 0.36], 1, 1.6],
      [[1.12, 0.58, 0.55], [0.4, 0.12, 0.15], 1, 1.6],
      [[0.75, 1, -0.1], [-0.4, 0.08, -0.42], 1, 1.6],
      [[0.2, 1.15, 0.15], [-0.45, 0.05, -0.42], 1, 1.6],
      [[0.9, 1.4, 1.1], [-0.1, 0.15, -0.1], 0.7, 1.7],
      [[1.5, 1.85, 1.8], [0, 0.2, 0], 0.2, 1.75],
      iso([0, 0.2, 0], 1.75),
      iso([0, 0.2, 0], 1.75),
    ],
    top: 0.75,
    // exterior, living room, kitchen, bedroom, bathroom
    photos: [[[1.7, 1.2, 2], [0, 0.3, 0]], [[-0.1, 0.42, 0.25], [-0.7, 0.14, 0.3]], [[0.2, 0.42, 0.08], [0.8, 0.12, 0.42]], [[-0.05, 0.45, -0.18], [-0.6, 0.1, -0.5]], [[0.36, 0.46, -0.18], [0.72, 0.08, -0.6]]],
    // lifted far enough to leave the card, and back down only once the camera is outside again
    open: (t) => {
      const walls = ease(t, 1.8, 3.6) - ease(t, 10.3, 12.8);
      return [3.4 * (ease(t, 1.5, 3.2) - ease(t, 10, 12.5)), 3.2 * walls, 0.12 * walls];
    },
  },
};
export type Sector = keyof typeof FILMS;
const NO_PANELS: readonly number[] = new Array(20).fill(0), NO_KINDS: readonly number[] = new Array(15).fill(0), NO_PHONE: readonly number[] = [0, 0, 0, 0];
const FILM = 20; // seconds
const ramp = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));

/**
 * A card's whole story, as a pure function of time:
 *   0 - 2.3   four photographs of the property drift in front of the camera
 *   2.3 - 3.1 a scan line crosses each photograph and turns it into measured geometry
 *   3 - 4.5   the photographs gather and fade while the scan plane builds the wireframe model from the ground up
 *   4.5 - 5.6 the scan plane comes back down and the model takes on its materials
 *   5.8 - 17.8 the camera path: approach, the building opens, flight through the rooms, pull-back, it closes
 *   17.8 - 20 the same in reverse: back to wireframe, dissolved, photographs again
 */
export function film(kind: Sector, time: number, hover = 0) {
  const t = ((time % FILM) + FILM) % FILM, top = FILMS[kind].top;
  const path = 13 * ramp(t, 5.8, 17.8); // the 14 camera keys; 13 is the first key again
  const c = camera(FILMS[kind].keys, path);
  // hover: the camera swings a little around what it is looking at
  const a = 0.14 * hover, dx = c.pos[0] - c.tgt[0], dz = c.pos[2] - c.tgt[2];
  const pos = [c.tgt[0] + dx * Math.cos(a) + dz * Math.sin(a), c.pos[1], c.tgt[2] - dx * Math.sin(a) + dz * Math.cos(a)] as const;
  // banking: lean into the turn, only while flying in perspective
  const heading = (p: number) => { const k = camera(FILMS[kind].keys, p); return Math.atan2(k.tgt[0] - k.pos[0], k.tgt[2] - k.pos[2]); };
  const turn = heading(path + 0.1) - heading(path - 0.1);
  const roll = Math.max(-0.1, Math.min(0.1, 0.35 * Math.atan2(Math.sin(turn), Math.cos(turn)))) * c.persp;

  const build = ramp(t, 3.2, 4.5), dress = ramp(t, 4.5, 5.6), undress = ramp(t, 17.8, 18.6), dissolve = ramp(t, 18.6, 19.4);
  const h = (x: number) => -0.2 + (top + 0.2) * x; // scan height for a 0..1 sweep
  const busy = [build, dress, undress, dissolve].find((x) => x > 0 && x < 1);
  return {
    e: FILMS[kind].open(path), pos, tgt: c.tgt, persp: c.persp, size: c.size, roll, panels: NO_PANELS, phone: NO_PHONE, kinds: NO_KINDS, link: NO_PHONE,
    clip: t < 3.2 || dissolve >= 1 ? -1 : build < 1 ? h(build) : dissolve > 0 ? h(1 - dissolve) : 99,
    // digital below the scan height: all of it while being built, none once dressed
    scan: build < 1 || undress >= 1 ? 99 : dress < 1 ? h(1 - dress) : undress > 0 ? h(undress) : -99,
    plane: busy === undefined ? 0 : Math.min(1, 8 * Math.min(busy, 1 - busy)),
    photo: [
      1 - ease(t, 3.6, 4.3) + ease(t, 18.7, 19.3),
      ease(t, 3, 4.3) - ease(t, 18.6, 19.5),
      ramp(t, 2.3, 3.1) - ramp(t, 19.3, 19.95),
    ] as const,
  };
}

if (process.env.NODE_ENV !== "production") {
  for (const kind of ["villa", "resort", "flat"] as const) {
    // self-check: the film ends where it starts (photographs, no model), and mid-film the model is complete, open and seen in perspective
    const a = film(kind, 0), b = film(kind, FILM - 1e-6), mid = film(kind, 12);
    const near = (x: readonly number[], y: readonly number[]) => x.every((v, i) => Math.abs(v - y[i]) < 1e-3);
    console.assert(near(a.pos, b.pos) && near(a.e, b.e) && near(a.photo, b.photo) && a.clip === -1 && b.clip === -1 && a.photo[0] === 1 && a.photo[2] === 0, `${kind}: film does not loop`);
    console.assert(mid.persp === 1 && mid.e[0] > 0.99 && mid.clip === 99 && mid.scan === -99 && mid.photo[0] === 0, `${kind}: not open and inside mid-film`);
  }
}


// ---- Step 1 of "from your phone to a 24/7 open house": a phone photographs the flat.
const STEPS = 20; // seconds for the whole three-step story. The steps share this clock and never move at the same time:
// step 1 has 0 - 5.8, step 2 has 5.8 - 15.4, step 3 has 15.5 - 20.
const STOP = (i: number) => 0.05 + 0.55 * i; // a fan on the viewer's side, so the phone's screen is always in view // where around the flat each of the four photos is taken (radians)
const around = (a: number, r: number, y: number): V3 => [r * Math.cos(a), y, r * Math.sin(a)];
const SHOT_AT = [0.9, 1.9, 2.9, 3.9]; // when each photo is taken

/**
 * 0 - 4.8   the phone visits four marked positions; at each one the screen flashes and a
 *           photograph slides out of it into a column on the right
 * 4.9 - 5.7 the column leaves to the right, towards step 2
 *           and the phone returns to where it started; then the scene waits, and is not redrawn, until its next turn
 */
export function capture(time: number, fit = 1) {
  const t = ((time % STEPS) + STEPS) % STEPS;
  // the same isometric camera as the cards, aimed beside the flat so the photos have room on the right
  const d = ISO;
  const r = [d[2] / Math.hypot(d[0], d[2]), 0, -d[0] / Math.hypot(d[0], d[2])]; // screen right
  const u = [d[1] * r[2], d[2] * r[0] - d[0] * r[2], -d[1] * r[0]]; // screen up
  const tgt = [0.55 * r[0], 0.3, 0.55 * r[2]], size = 1.9;
  const onScreen = (p: readonly number[]) => [0, 1].map((k) => {
    const axis = k ? u : r;
    return ((p[0] - tgt[0]) * axis[0] + (p[1] - tgt[1]) * axis[1] + (p[2] - tgt[2]) * axis[2]) / (size * fit);
  });

  const angle = (x: number) => STOP(0) + 0.55 * (ease(x, 1.15, 1.75) + ease(x, 2.15, 2.75) + ease(x, 3.15, 3.75) - 3 * ease(x, 4.9, 5.7));
  const phone = (x: number) => around(angle(x), 1.45, 0.62 + 0.02 * Math.sin((2 * Math.PI * x) / 5) * (1 - ease(x, 4.7, 5.6)));
  const flash = Math.max(0, ...SHOT_AT.map((c) => 1 - Math.abs(t - c) / 0.14));
  const leave = 2.6 * ease(t, 4.9, 5.7);
  const panels = SHOT_AT.flatMap((c, i) => {
    if (t < c || t >= 5.7) return [0, 0, -1, 0]; // not taken yet, or already handed on
    const g = ease(t, c, c + 0.9), from = onScreen(phone(c)), to = [0.98 + 0.06 * (i % 2), 0.57 - 0.38 * i];
    return [from[0] + (to[0] - from[0]) * g + leave, from[1] + (to[1] - from[1]) * g, 0.09 + 0.08 * g, (0.07 - 0.05 * i) * g];
  });
  return {
    scan: -99, plane: 0, clip: 99, photo: [1, 0, 0], roll: 0, persp: 0, size,
    e: [9, 9, 0.12], // ceiling and outer walls are away: the flat is open
    pos: [tgt[0] + 3 * d[0], tgt[1] + 3 * d[1], tgt[2] + 3 * d[2]], tgt,
    panels: [...panels, 0, 0, -1, 0], phone: [...phone(t), flash], kinds: NO_KINDS, link: NO_PHONE,
  };
}

if (process.env.NODE_ENV !== "production") {
  // self-check: the loop closes on the phone's position, no photo exists at either end, and all four hang in the column before they leave
  const a = capture(0), b = capture(STEPS - 1e-6), mid = capture(4.85);
  const shown = (f: { panels: readonly number[] }) => [2, 6, 10, 14].filter((k) => f.panels[k] > 0).length;
  console.assert(a.phone.every((v, i) => Math.abs(v - b.phone[i]) < 1e-3) && shown(a) === 0 && shown(b) === 0 && shown(mid) === 4 && Math.abs(mid.panels[2] - 0.17) < 1e-6, "capture: loop does not close");
}

// ---- Step 2: the photographs arrive from step 1, are scanned, and become the model; then a short flight into it.
const FLY: readonly Key[] = [
  iso([0, 0.2, 0], 1.75),
  [[1.1, 1.3, 1.7], [-0.1, 0.2, 0.2], 0.6, 1.6],
  [[-0.15, 0.58, 1.1], [-0.5, 0.1, 0.2], 1, 1.6],
  [[0.42, 0.52, 1.05], [0.6, 0.12, 0.36], 1, 1.6],
  [[0.95, 1.3, 1.2], [0, 0.15, 0], 0.7, 1.7],
  iso([0, 0.2, 0], 1.75),
];
const SLOTS = [[-0.5, 0.38], [0.5, 0.42], [-0.45, -0.4], [0.52, -0.36]]; // where the four photographs hang before they are scanned

/**
 * s is the time since the photographs arrive (6.5 s into the shared clock). Its turn starts 0.7 s earlier,
 * when the model left from the last round turns to wireframe and dissolves to make room:
 *   0 - 1     they slide in from the left, from step 1
 *   0.8 - 1.6 the scan line turns them into measured geometry
 *   1.5 - 2.8 they gather and vanish while the scan plane builds the wireframe
 *   2.8 - 3.6 the model takes on its materials
 *   3.9 - 8.9 ceiling and walls lift, the camera glides along the rooms and pulls back
 *   then the finished model rests, without being redrawn, until its next turn
 */
export function build(time: number) {
  const s = (((time - 6.5) % STEPS) + STEPS) % STEPS, top = 0.75;
  const path = 6 * ramp(s, 3.9, 8.9), c = camera(FLY, path);
  const walls = ease(path, 0.5, 1.4) - ease(path, 4.2, 5.2);
  const grow = ramp(s, 1.7, 2.8), dress = ramp(s, 2.8, 3.6), undress = ramp(s, 19.3, 19.65), dissolve = ramp(s, 19.65, 19.98);
  const h = (x: number) => -0.2 + (top + 0.2) * x;
  const busy = [grow, dress, undress, dissolve].find((x) => x > 0 && x < 1);
  const g = ease(s, 1.5, 2.6);
  const panels = SLOTS.flatMap(([x, y], i) => s >= 2.6 ? [0, 0, -1, 0]
    : [(x - 2.8 * (1 - ease(s, 0.1 * i, 0.7 + 0.1 * i))) * (1 - g), y * (1 - g), 0.3 - 0.2 * g, (0.06 - 0.04 * i) * (1 - g)]);
  return {
    e: [3.4 * (ease(path, 0.3, 1.2) - ease(path, 4, 5)), 3.2 * walls, 0.12 * walls],
    pos: c.pos, tgt: c.tgt, persp: c.persp, size: c.size, roll: 0, phone: NO_PHONE, kinds: NO_KINDS, link: NO_PHONE,
    clip: s < 1.7 || dissolve >= 1 ? -1 : grow < 1 ? h(grow) : dissolve > 0 ? h(1 - dissolve) : 99,
    scan: grow < 1 || undress >= 1 ? 99 : dress < 1 ? h(1 - dress) : undress > 0 ? h(undress) : -99,
    plane: busy === undefined ? 0 : Math.min(1, 8 * Math.min(busy, 1 - busy)),
    photo: [1, 0, ramp(s, 0.8, 1.6)],
    panels: [...panels, 0, 0, -1, 0],
  };
}

// ---- Step 3: the model on a laptop; one link goes out to three phones, and each opens the same space.
const ROOMS: readonly Shot[] = [
  [[-0.1, 0.42, 0.25], [-0.7, 0.14, 0.3]], // living room
  [[0.2, 0.42, 0.08], [0.8, 0.12, 0.42]], // kitchen
  [[-0.05, 0.45, -0.18], [-0.6, 0.1, -0.5]], // bedroom
];
const HANDS = [[0.78, 0.52], [1.02, -0.02], [0.74, -0.56]]; // where the three phones float

/**
 * 15.5 - 15.9 the phone screens, still awake from the last round, go dark
 * 16 - 17.5   the link leaves the laptop and reaches the phones one after another; each screen wakes as it arrives
 * 19 - 19.8   the link fades and the phones settle back; they stay awake, and the scene is not redrawn, until its next turn
 */
export function share(time: number) {
  const t = ((time % STEPS) + STEPS) % STEPS, turn = 2 * Math.PI * ramp(t, 15.5, 19.95); // everything that sways does so only during this step's part
  const bob = (k: number) => 0.012 * Math.sin(2 * turn + 2 * k);
  const on = (k: number) => (t < 15.5 ? 1 : Math.max(1 - ease(t, 15.5, 15.9), ease(t, 16.75 + 0.25 * k, 17.15 + 0.25 * k)));
  const lift = (k: number) => 1 + 0.1 * (ease(t, 16.7 + 0.25 * k, 17.3 + 0.25 * k) - ease(t, 19, 19.8));
  return {
    e: [0, 0, 0], pos: [1, 1, 1], tgt: [0, 0, 0], persp: 0, size: 2, roll: 0, phone: NO_PHONE,
    clip: -1, scan: -99, plane: 0, photo: [1, 0, 0], // nothing in the open: everything is on a screen
    panels: [-0.5, 0.1 + bob(0), 0.4, 0, ...HANDS.flatMap(([x, y], k) => [x, y + bob(k + 1), 0.25 * lift(k), 0.05 - 0.05 * k]), 0, 0, -1, 0],
    // per screen: half-width over half-height, 2 = laptop / 1 = phone, how awake it is
    kinds: [1.55, 2, 1, ...[0, 1, 2].flatMap((k) => [0.5, 1, on(k)]), 0, 0, 0],
    link: [0, 1, 2].map((k) => ramp(t, 16 + 0.25 * k, 16.8 + 0.25 * k)).concat(ease(t, 15.9, 16.1) - ease(t, 19, 19.7)),
    // the laptop circles the model from above; each phone looks around one room
    shots: [
      [around(0.87 + 0.5 * Math.sin(turn), 2.3, 1.7), [0, 0.2, 0]] as Shot,
      ...ROOMS.map(([p, q], k): Shot => [p, [q[0] + 0.12 * Math.sin(2 * turn + k), q[1], q[2] + 0.12 * Math.cos(2 * turn + k)]]),
      ROOMS[0],
    ],
  };
}

if (process.env.NODE_ENV !== "production") {
  const near = (x: readonly number[], y: readonly number[]) => x.every((v, i) => Math.abs(v - y[i]) < 2e-3);
  // step 2: seamless, empty when the photographs arrive, a finished model at rest later
  const a = build(0), b = build(STEPS - 1e-6), arrive = build(6.5 + 1e-6), rest = build(1);
  console.assert(near(a.pos, b.pos) && near(a.e, b.e) && a.clip === b.clip && arrive.clip === -1 && rest.clip === 99 && rest.scan === -99 && rest.e.every((v) => Math.abs(v) < 1e-6), "build: loop does not close");
  // step 3: seamless, phones dark before the link, awake after it
  const c = share(0), d = share(STEPS - 1e-6);
  console.assert(near(c.panels, d.panels) && near(c.kinds, d.kinds) && c.link[3] === 0 && Math.abs(d.link[3]) < 1e-3 && share(16.2).kinds[5] === 0 && share(18.5).kinds[11] === 1 && share(18).link[2] === 1, "share: loop does not close");
}

// ---- /new4: the three steps as one story that the scroll moves, so nothing loops and nothing cuts.
// What one step ends on is what the next begins with: the four photographs of step 1 are the ones step 2 scans,
// and the model step 2 builds is the one that shrinks onto the laptop of step 3. Drawn live by StoryScene, in the quiet look (LUX).
const STORY_SHOT = [1.0, 2.2, 3.4, 4.6]; // when each photo is taken
const PRINT = [0.75, 0, 1]; // the prints are portrait, like the phone that takes them
const COLUMN = (i: number) => [1.06, 0.66 - 0.44 * i]; // where the prints wait beside the phone
const HAND = [0.56, -0.08]; // the large phone
const STORY_CAM = (a: number): Shot => [around(a, 1.75, 0.95), [0, 0.15, 0]]; // far enough back that a photograph shows rooms, not one wall
const STORY_SLOTS = [[-0.42, 0.45], [0.42, 0.45], [-0.42, -0.45], [0.42, -0.45]]; // where they hang while they are scanned
const STORY_ROOMS: readonly Shot[] = [ // what the three phones of step 3 open on: each a whole room, seen from its doorway
  [[0.05, 0.3, 0.64], [-0.6, 0.09, 0.15]], // living room
  [[0.18, 0.3, 0.0], [0.75, 0.1, 0.42]], // kitchen
  [[0.12, 0.3, -0.14], [-0.55, 0.08, -0.5]], // bedroom
];
const T_BUILD = 6.6, T_SWAP = 14.6; // when step 2's clock starts; when the model on the page becomes the picture on the laptop
export const STORY_LENGTH = 19.2;
const mix3 = (a: readonly number[], b: readonly number[], k: number) => a.map((v, i) => v + (b[i] - v) * k);

/**
 * 0 - 5.4     a large phone in front shows what the small one going round the flat sees; at four positions it flashes
 *             and the photograph leaves the screen for a column on the right
 * 6 - 7.8     the phone leaves, the flat dissolves, and the four photographs come to the middle
 * 7.8 - 11    they are scanned and gather into the model, built from the ground up, which then takes its materials
 * 13.1 - 14.6 the camera glides to the laptop's point of view while the picture shrinks and a laptop forms round it
 * 14.6 - 19.2 three phones arrive; one link leaves the laptop for each, and each wakes on a room of the same flat
 */
export function story(t: number): Frame {
  const lap: Shot = [around(0.87, 2.3, 1.7), [0, 0.2, 0]]; // ISO looks from the same side, so the glide to it is short
  if (t >= T_SWAP) {
    const u = t - T_SWAP, turn = 2 * Math.PI * ramp(u, 0, STORY_LENGTH - T_SWAP);
    const bob = (k: number) => 0.012 * Math.sin(2 * turn + 2 * k);
    const on = (k: number) => ease(u, 1.75 + 0.25 * k, 2.15 + 0.25 * k);
    const lift = (k: number) => 1 + 0.1 * (ease(u, 1.7 + 0.25 * k, 2.3 + 0.25 * k) - ease(u, 3.6, 4.3));
    return {
      e: [0, 0, 0], pos: [1, 1, 1], tgt: [0, 0, 0], persp: 0, size: 2, roll: 0, phone: NO_PHONE,
      clip: -1, scan: -99, plane: 0, photo: [1, 0, 0],
      panels: [-0.5, 0.1 + bob(0), 0.4, 0, ...HANDS.flatMap(([x, y], k) => [x + 1.4 * (1 - ease(u, 0.05 + 0.12 * k, 0.85 + 0.12 * k)), y + bob(k + 1), 0.25 * lift(k), 0.05 - 0.05 * k]), 0, 0, -1, 0],
      kinds: [1.55, 2, 1, ...[0, 1, 2].flatMap((k) => [0.5, 1, on(k)]), 0, 0, 0],
      link: [0, 1, 2].map((k) => ramp(u, 1 + 0.25 * k, 1.8 + 0.25 * k)).concat(ease(u, 0.9, 1.1) - ease(u, 3.5, 4.2)),
      shots: [
        [around(0.87 + 0.5 * Math.sin(turn), 2.3, 1.7), [0, 0.2, 0]] as Shot,
        ...STORY_ROOMS.map(([p, q], k): Shot => [p, [q[0] + 0.08 * Math.sin(2 * turn + k), q[1], q[2] + 0.08 * Math.cos(2 * turn + k)]]),
        STORY_ROOMS[0],
      ],
    };
  }
  const s = t - T_BUILD, first = t < 7; // first: the flat that is being photographed is still there
  const d = ISO, r = [d[2] / Math.hypot(d[0], d[2]), 0, -d[0] / Math.hypot(d[0], d[2])];
  const top = 0.75, h = (x: number) => -0.2 + (top + 0.2) * x;

  // step 1
  const angle = STOP(0) + 0.55 * (ease(t, 1.4, 2.0) + ease(t, 2.6, 3.2) + ease(t, 3.8, 4.4));
  const flash = Math.max(0, ...STORY_SHOT.map((c) => 1 - Math.abs(t - c) / 0.14));
  const melt = ramp(t, 6.1, 7);

  // step 2
  const grow = ramp(s, 2.4, 3.5), dress = ramp(s, 3.5, 4.4), g = ease(s, 2.2, 3.2);
  const busy = [first ? melt : 0, grow, dress].find((x) => x > 0 && x < 1);
  const prints = STORY_SHOT.flatMap((c, i) => {
    if (t < c || s >= 3.2) return [0, 0, -1, 0];
    const out = ease(t, c, c + 0.8), col = COLUMN(i), a = ease(s, 0.15 + 0.1 * i, 1.05 + 0.1 * i), [x, y] = STORY_SLOTS[i];
    const px = HAND[0] + (col[0] - HAND[0]) * out, py = HAND[1] + (col[1] - HAND[1]) * out, pz = 0.34 - 0.15 * out;
    return [(px + (x - px) * a) * (1 - g), (py + (y - py) * a) * (1 - g) - 0.05 * g, pz + (0.36 - pz) * a - 0.26 * g, (0.05 - 0.035 * i) * out * (1 - g)];
  });

  // the camera: beside the flat while the phone needs room, on it while it is built, then gliding to the laptop's view
  const size = first ? 2.1 : 1.75 - 0.15 * ease(s, 4.4, 6), tgt = first ? [0.95 * r[0], 0.3, 0.95 * r[2]] : [0, 0.2, 0];
  const pos = tgt.map((v, i) => v + 3 * d[i]), k = ease(t, 13.1, 14.3);
  return {
    e: [9, 9, 0.12], roll: 0, size,
    pos: mix3(pos, lap[0], k), tgt: mix3(tgt, lap[1], k), persp: k,
    // the laptop's panel will sit at (-0.5, 0.1) with half-height 0.4; 0.56 is the scale at which this camera draws what that panel shows
    frame: [-0.5 * k, 0.1 * k, 1 - 0.44 * k, ease(t, 13.8, 14.5)],
    phone: first ? [...around(angle, 1.45, 0.62), flash] : NO_PHONE,
    link: NO_PHONE,
    clip: first ? (melt > 0 ? h(1 - melt) : 99) : s < 2.4 ? -1 : grow < 1 ? h(grow) : 99,
    scan: first || dress >= 1 ? -99 : grow < 1 ? 99 : h(1 - dress),
    plane: busy === undefined ? 0 : Math.min(1, 8 * Math.min(busy, 1 - busy)),
    photo: [1, first ? -1 : 0, ramp(s, 1.2, 2.1)], // -1: panel 0 is the viewfinder phone
    panels: [...(t < 6.9 ? [HAND[0], HAND[1] - 2 * ease(t, 6, 6.9), 0.5, -0.03] : [0, 0, -1, 0]), ...prints],
    kinds: [0.5, 1, 1, ...PRINT, ...PRINT, ...PRINT, ...PRINT],
    shots: [STORY_CAM(angle), ...[0, 1, 2, 3].map((i) => STORY_CAM(STOP(i)))],
  };
}

type Frame = { frame?: readonly number[]; kinds: readonly number[]; link: readonly number[]; shots?: readonly Shot[]; panels: readonly number[]; phone: readonly number[]; scan: number; plane: number; clip: number; photo: readonly number[]; roll: number; e: readonly number[]; pos: readonly number[]; tgt: readonly number[]; persp: number; size: number };
type Scene = {
  map: string;
  dusk: number; // 0 daylight, 1 dimmed sun with warm lamps
  fit: number; // narrowest aspect ratio the scene fits without pulling back
  shift: number; // how far above the middle of the canvas the camera's aim sits
  budget: number; // most pixels to raymarch
  stillAt: number; // the frame shown under reduced motion
  photos?: readonly Shot[]; // cameras of the floating photographs, for scenes that have them
  idle?: (t: number) => boolean; // true while nothing in the scene moves, so it need not be drawn again
  solo?: true; // a card: only one of the cards on the page plays at a time
  frame: (t: number, drag: number, hover: number, still: boolean, fit: number) => Frame;
};

const card = (map: string, kind: Sector): Scene => ({
  map, dusk: 1, fit: 1.05, shift: 0.3, budget: 450_000, solo: true, photos: FILMS[kind].photos,
  stillAt: 3.9, // photographs gathering while the wireframe is half built
  frame: (t, _drag, hover) => film(kind, t, hover),
});
const STEP_SHOTS = [0, 1, 2, 3, 3].map((i): Shot => [around(STOP(i), 1.2, 0.62), [0, 0.2, 0]]); // the four photographs step 1 takes and step 2 scans
const SCENES: Record<"house" | Sector | "capture" | "build" | "share", Scene> = {
  house: {
    map: HOUSE, dusk: 0, fit: 1.45, shift: 0, budget: 600_000,
    stillAt: 3.2, // caught mid-scan so the idea still reads
    frame: (t, drag, _hover, still) => {
      const s = timeline(t);
      const yaw = 0.7 + drag + (still ? 0 : 0.3 * Math.sin(t * 0.3));
      // true isometric: looking down at 35.26 degrees from 9 units away
      const pos = [9 * Math.sin(yaw) * 0.8165, s.view[1] + 9 * 0.5774, 9 * Math.cos(yaw) * 0.8165];
      return { kinds: NO_KINDS, link: NO_PHONE, panels: NO_PANELS, phone: NO_PHONE, scan: s.scan, plane: s.plane, clip: 99, photo: [0, 0, 0], roll: 0, e: s.lift, pos, tgt: [0, s.view[1], 0], persp: 0, size: s.view[0] };
    },
  },
  villa: card(VILLA, "villa"),
  resort: card(RESORT, "resort"),
  flat: card(FLAT, "flat"),
  capture: {
    map: CAPTURE, dusk: 1, fit: 1.2, shift: 0, budget: 320_000,
    idle: (t) => t % STEPS >= 5.8, // the phone is back at its first position and waits
    stillAt: 3.3, // two photos in the column, the third on its way
    // each photograph is the flat seen from just in front of the phone at that stop
    photos: STEP_SHOTS,
    frame: (t, _drag, _hover, _still, fit) => capture(t, fit),
  },
  build: {
    map: BUILD, dusk: 1, fit: 1.2, shift: 0, budget: 320_000, photos: STEP_SHOTS,
    idle: (t) => { const s = (((t - 6.5) % STEPS) + STEPS) % STEPS; return s >= 8.95 && s < 19.3; }, // the finished model at rest
    stillAt: 6.5 + 2.2, // photographs gathering over the half-built wireframe
    frame: (t) => build(t),
  },
  share: {
    map: BUILD, dusk: 1, fit: 1.2, shift: 0, budget: 320_000,
    idle: (t) => t % STEPS < 15.5, // its turn is the last quarter of the clock
    stillAt: 18, // the link out, every phone awake
    frame: (t) => share(t),
  },
};

// A page can hold several scenes. These keep them from fighting the page for the GPU:
// scenes take turns (odd and even frames), and all of them halve their pace while the page scrolls.
// The cards are the heaviest scenes, and three of them stand side by side. Only one plays at a time:
// the hovered one, else each in turn for one whole film. The others hold their opening picture.
type Card = { ratio: number; hover: boolean };
const cards: Card[] = [];
let lead: Card | undefined, leadSince = 0;
/** Seconds into its film if this card has the stage, otherwise -1. */
function stage(me: Card, ms: number) {
  const on = cards.filter((c) => c.ratio >= 0.15);
  const done = ms - leadSince >= FILM * 1000, leaving = !!lead && lead.ratio < 0.5 && on.some((c) => c.ratio >= 0.9);
  let next = on.find((c) => c.hover) ?? (lead && on.includes(lead) && !done && !leaving ? lead : undefined);
  if (!next) { // whoever comes after the last one, preferring cards that are fully on screen
    const pool = on.some((c) => c.ratio >= 0.9) ? on.filter((c) => c.ratio >= 0.9) : on, from = lead ? cards.indexOf(lead) : -1;
    next = cards.map((_, k) => cards[(from + 1 + k) % cards.length]).find((c) => pool.includes(c));
  }
  if (next !== lead || done) { lead = next; leadSince = ms; }
  return me === lead ? (ms - leadSince) / 1000 : -1;
}

let scenes = 0, scrolledAt = -1e9;
if (typeof window !== "undefined") window.addEventListener("scroll", () => (scrolledAt = performance.now()), { passive: true });

export type SceneName = keyof typeof SCENES;
/** Seconds after which each scene's picture repeats exactly; the recorder renders one such loop per video. */
export const SCENE_LOOP: Record<SceneName, number> = { house: 2 * LOOP, villa: FILM, resort: FILM, flat: FILM, capture: STEPS, build: STEPS, share: STEPS };

/**
 * Draws single frames of a scene at chosen times, for recording the video loops the pages play (see /record-scenes).
 * The hero's sway is retimed to repeat with the loop, so the recording has no seam.
 */
export function sceneRecorder(canvas: HTMLCanvasElement, name: SceneName, width: number, height: number, lux = false) {
  const scene = SCENES[name];
  const gl = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: true })!;
  const prog = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, "attribute vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }"], [gl.FRAGMENT_SHADER, (lux ? "#define LUX\n" : "") + HEAD + scene.map + TAIL]] as const) {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    gl.attachShader(prog, sh);
  }
  gl.bindAttribLocation(prog, 0, "a");
  gl.linkProgram(prog);
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const uni = (n: string) => gl.getUniformLocation(prog, n);
  canvas.width = width;
  canvas.height = height;
  gl.viewport(0, 0, width, height);
  gl.uniform2f(uni("uRes"), width, height);
  gl.uniform1f(uni("uDusk"), scene.dusk);
  gl.uniform1f(uni("uShift"), scene.shift);
  if (scene.photos) {
    gl.uniform3fv(uni("uCamP"), scene.photos.flatMap((p) => p[0]));
    gl.uniform3fv(uni("uCamT"), scene.photos.flatMap((p) => p[1]));
  }
  const fit = Math.max(1, scene.fit / (width / height));
  return (t: number) => {
    // the hero's sway: 0.3 rad/s live, 2π per loop here (0.22 rad/s) so the loop closes
    const drag = name === "house" ? 0.3 * (Math.sin((2 * Math.PI * t) / SCENE_LOOP.house) - Math.sin(t * 0.3)) : 0;
    const s = scene.frame(t, drag, 0, false, fit);
    gl.uniform1f(uni("uTime"), t);
    gl.uniform1f(uni("uScan"), s.scan);
    gl.uniform1f(uni("uPlane"), s.plane);
    gl.uniform3fv(uni("uE"), s.e);
    gl.uniform2f(uni("uView"), s.size * fit, 0);
    gl.uniform3fv(uni("uPos"), s.pos);
    gl.uniform3fv(uni("uTgt"), s.tgt);
    gl.uniform1f(uni("uPersp"), s.persp);
    gl.uniform1f(uni("uRoll"), s.roll);
    gl.uniform1f(uni("uClip"), s.clip);
    gl.uniform3fv(uni("uPhoto"), s.photo);
    gl.uniform4fv(uni("uPanel"), s.panels);
    gl.uniform4fv(uni("uPhone"), s.phone);
    gl.uniform3fv(uni("uKind"), s.kinds);
    gl.uniform4fv(uni("uLink"), s.link);
    if (s.shots) {
      gl.uniform3fv(uni("uCamP"), s.shots.flatMap((p) => p[0]));
      gl.uniform3fv(uni("uCamT"), s.shots.flatMap((p) => p[1]));
    }
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.finish();
  };
}

/** Runs one scene in the canvas: compiles it, sizes it, animates it, and (when interactive) lets it be turned. */
function useScene(ref: React.RefObject<HTMLCanvasElement | null>, name: keyof typeof SCENES, interactive: boolean) {
  useEffect(() => {
    const scene = SCENES[name];
    const canvas = ref.current!;
    const gl = canvas.getContext("webgl", { antialias: false });
    if (!gl) return; // no WebGL: the labelled canvas stays empty

    const prog = gl.createProgram()!;
    for (const [type, src] of [
      [gl.VERTEX_SHADER, "attribute vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }"],
      [gl.FRAGMENT_SHADER, HEAD + scene.map + TAIL],
    ] as const) {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error("HomeScan shader:", gl.getShaderInfoLog(sh));
      gl.attachShader(prog, sh);
    }
    gl.bindAttribLocation(prog, 0, "a");
    gl.linkProgram(prog);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const uni = (n: string) => gl.getUniformLocation(prog, n);
    gl.uniform1f(uni("uDusk"), scene.dusk);
    gl.uniform1f(uni("uShift"), scene.shift);
    if (scene.photos) {
      gl.uniform3fv(uni("uCamP"), scene.photos.flatMap((p) => p[0]));
      gl.uniform3fv(uni("uCamT"), scene.photos.flatMap((p) => p[1]));
    }

    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let drag = 0; // yaw added by the visitor
    let hover = 0, hoverTo = 0; // eased 0..1 while the pointer is over the card
    let fit = 1; // extra pull-back on canvases narrower than the plot
    let quality = 1; // buffer scale, lowered when the device cannot keep up
    let last = 0, slow = 0, frames = 0, tick = 0;
    const turn = scenes++ % 2;
    const me: Card = { ratio: 0, hover: false };
    if (scene.solo) cards.push(me);
    let playing = false, rested = false;
    let dirty = true;
    let visible = true;
    let raf = 0;

    const resize = () => {
      const { width, height } = canvas.getBoundingClientRect();
      // Raymarching cost is per pixel, so cap the buffer instead of following devicePixelRatio blindly.
      const s = quality * Math.min(devicePixelRatio, 2, Math.sqrt(scene.budget / Math.max(1, width * height)));
      canvas.width = Math.max(1, Math.round(width * s));
      canvas.height = Math.max(1, Math.round(height * s));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uni("uRes"), canvas.width, canvas.height);
      fit = Math.max(1, scene.fit / (width / Math.max(1, height)));
      dirty = true;
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => { me.ratio = e.intersectionRatio; visible = me.ratio >= 0.15; }, { threshold: [0.15, 0.5, 0.9] }); // a sliver at the edge of the screen is not worth rendering
    io.observe(canvas);

    const frame = (ms: number) => {
      raf = requestAnimationFrame(frame);
      if (!visible || (still && !dirty && hover === hoverTo)) { last = 0; return; }
      // ~30 fps is plenty for this slow loop and halves the GPU work, which keeps the page cursor smooth.
      // where this scene is in its film; a card's film runs only while it has the stage
      let t = still ? scene.stillAt : ms / 1000;
      if (scene.solo && !still) {
        const mine = stage(me, ms);
        if (playing && mine < 0) dirty = true; // just left the stage: draw the opening picture once
        playing = mine >= 0;
        t = Math.max(0, mine);
      }
      const resting = !still && (scene.solo ? !playing : !!scene.idle?.(t));
      if (resting && rested && !dirty && hover === hoverTo) { last = 0; return; } // nothing moves: keep the picture that is there
      const scrolling = ms - scrolledAt < 150;
      if (!still && (((++tick + turn) % 2 && !dirty) || (last && ms - last < (scrolling ? 70 : 30)))) return;
      dirty = false;
      rested = resting;
      // Last resort, every 30 frames: if most of them took longer than ~24 fps, render somewhat fewer pixels.
      if (last && ms - last > 42 && !scrolling) slow++;
      last = ms;
      if (++frames === 30) {
        if (slow > 20 && quality > 0.6) { quality *= 0.8; resize(); }
        frames = slow = 0;
      }
      hover += (hoverTo - hover) * 0.12;
      if (Math.abs(hoverTo - hover) < 0.002) hover = hoverTo;
      const s = scene.frame(t, drag, hover, still, fit);
      gl.uniform1f(uni("uTime"), t);
      gl.uniform1f(uni("uScan"), s.scan);
      gl.uniform1f(uni("uPlane"), s.plane);
      gl.uniform3fv(uni("uE"), s.e);
      gl.uniform2f(uni("uView"), s.size * fit, 0);
      gl.uniform3fv(uni("uPos"), s.pos);
      gl.uniform3fv(uni("uTgt"), s.tgt);
      gl.uniform1f(uni("uPersp"), s.persp);
      gl.uniform1f(uni("uRoll"), s.roll);
      gl.uniform1f(uni("uClip"), s.clip);
      gl.uniform3fv(uni("uPhoto"), s.photo);
      gl.uniform4fv(uni("uPanel"), s.panels);
      gl.uniform4fv(uni("uPhone"), s.phone);
      gl.uniform3fv(uni("uKind"), s.kinds);
      gl.uniform4fv(uni("uLink"), s.link);
      if (s.shots) { // screens whose cameras move
        gl.uniform3fv(uni("uCamP"), s.shots.flatMap((p) => p[0]));
        gl.uniform3fv(uni("uCamT"), s.shots.flatMap((p) => p[1]));
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    raf = requestAnimationFrame(frame);

    // A card reacts to the pointer over the whole card; only the hero can be dragged.
    const host = interactive ? null : canvas.closest<HTMLElement>("[data-scene-hover]");
    const over = () => { hoverTo = 1; me.hover = true; }, out = () => { hoverTo = 0; me.hover = false; };
    host?.addEventListener("pointerenter", over);
    host?.addEventListener("pointerleave", out);
    if (!interactive) return () => {
      if (scene.solo) cards.splice(cards.indexOf(me), 1);
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      host?.removeEventListener("pointerenter", over);
      host?.removeEventListener("pointerleave", out);
      gl.deleteProgram(prog); // not loseContext: React re-runs effects on the same canvas in development
    };

    let lastX: number | null = null;
    const down = (e: PointerEvent) => { lastX = e.clientX; canvas.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => {
      if (lastX === null) return;
      drag -= (e.clientX - lastX) * 0.008;
      lastX = e.clientX;
      dirty = true;
    };
    const up = () => (lastX = null);
    const key = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      drag += e.key === "ArrowLeft" ? -0.2 : 0.2;
      dirty = true;
    };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("keydown", key);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("keydown", key);
      gl.deleteProgram(prog); // not loseContext: React re-runs effects on the same canvas in development
    };
  }, [ref, name, interactive]);
}

export default function HomeScan({ label, className }: { label: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useScene(ref, "house", true);
  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={label}
      tabIndex={0}
      className={className}
      // pan-y keeps vertical page scrolling on touch; horizontal drags rotate the model
      style={{ display: "block", width: "100%", height: "100%", touchAction: "pan-y", cursor: "grab" }}
    />
  );
}

/** A living miniature for a sector card. Decorative: the card's own text says what it is. */
export function SectorScene({ kind, className }: { kind: Sector | "capture" | "build" | "share"; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useScene(ref, kind, false);
  return <canvas ref={ref} aria-hidden="true" className={className} style={{ display: "block", width: "100%", height: "100%", pointerEvents: "none" }} />;
}

/**
 * /new4: the story of the three steps, drawn live in the quiet look. It has no clock of its own: every frame it reads --p (0..1)
 * from the [data-track] section it stands in, and draws the moment of the story that belongs there. cuts are the seconds at
 * which each step ends, so every step gets an equal share of the scroll whatever its length. It is drawn only when that moment
 * or its size changes, and compiled only once the visitor is about to reach it.
 */
export function StoryScene({ label, cuts, className }: { label: string; cuts: readonly number[]; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const marks = cuts.join(",");
  useEffect(() => {
    const canvas = ref.current!, host = canvas.closest<HTMLElement>("[data-track]");
    const stops = [0, ...marks.split(",").filter(Boolean).map(Number), STORY_LENGTH - 0.02];
    let stop = () => {};
    const start = () => {
      const gl = canvas.getContext("webgl", { antialias: false });
      if (!gl) return; // no WebGL: the labelled canvas stays empty
      const prog = gl.createProgram()!;
      for (const [type, src] of [
        [gl.VERTEX_SHADER, "attribute vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }"],
        [gl.FRAGMENT_SHADER, "#define LUX\n#define FINE\n" + HEAD + STORY + TAIL],
      ] as const) {
        const sh = gl.createShader(type)!;
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error("StoryScene shader:", gl.getShaderInfoLog(sh));
        gl.attachShader(prog, sh);
      }
      gl.bindAttribLocation(prog, 0, "a");
      gl.linkProgram(prog);
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const uni = (n: string) => gl.getUniformLocation(prog, n);
      gl.uniform1f(uni("uDusk"), 1);
      gl.uniform1f(uni("uShift"), 0);

      let quality = 1, dirty = true, visible = false, raf = 0, shown = -1, last = 0, slow = 0, frames = 0;
      const resize = () => {
        const { width, height } = canvas.getBoundingClientRect();
        // Raymarching cost is per pixel, so cap the buffer instead of following devicePixelRatio blindly.
        const k = quality * Math.min(devicePixelRatio, 2, Math.sqrt(900_000 / Math.max(1, width * height)));
        canvas.width = Math.max(1, Math.round(width * k));
        canvas.height = Math.max(1, Math.round(height * k));
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(uni("uRes"), canvas.width, canvas.height);
        dirty = true;
      };
      const ro = new ResizeObserver(resize);
      ro.observe(canvas);
      const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
      io.observe(canvas);

      const frame = (ms: number) => {
        raf = requestAnimationFrame(frame);
        if (!visible) return;
        const p = Math.min(1, Math.max(0, Number(host?.style.getPropertyValue("--p")) || 0));
        const x = p * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(x));
        const t = stops[i] + (stops[i + 1] - stops[i]) * (x - i);
        if (!dirty && Math.abs(t - shown) < 0.004) { last = 0; return; } // the page is standing still: keep the picture that is there
        // Last resort, every 30 frames drawn in a row: if most took longer than ~24 fps, render somewhat fewer pixels.
        if (last && ms - last > 42) slow++;
        last = ms;
        if (++frames === 30) {
          if (slow > 20 && quality > 0.5) { quality *= 0.8; resize(); }
          frames = slow = 0;
        }
        dirty = false;
        shown = t;
        const f = story(t);
        gl.uniform1f(uni("uTime"), t);
        gl.uniform1f(uni("uScan"), f.scan);
        gl.uniform1f(uni("uPlane"), f.plane);
        gl.uniform3fv(uni("uE"), f.e);
        gl.uniform2f(uni("uView"), f.size, 0);
        gl.uniform3fv(uni("uPos"), f.pos);
        gl.uniform3fv(uni("uTgt"), f.tgt);
        gl.uniform1f(uni("uPersp"), f.persp);
        gl.uniform1f(uni("uRoll"), f.roll);
        gl.uniform1f(uni("uClip"), f.clip);
        gl.uniform3fv(uni("uPhoto"), f.photo);
        gl.uniform4fv(uni("uPanel"), f.panels);
        gl.uniform4fv(uni("uPhone"), f.phone);
        gl.uniform3fv(uni("uKind"), f.kinds);
        gl.uniform4fv(uni("uLink"), f.link);
        gl.uniform4fv(uni("uFrame"), f.frame ?? [0, 0, 0, 0]);
        gl.uniform3fv(uni("uCamP"), f.shots!.flatMap((c) => c[0]));
        gl.uniform3fv(uni("uCamT"), f.shots!.flatMap((c) => c[1]));
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      raf = requestAnimationFrame(frame);
      stop = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        io.disconnect();
        gl.deleteProgram(prog); // not loseContext: React re-runs effects on the same canvas in development
      };
    };
    // Compiling the shader takes a moment, so it waits until the section is a screen or so away.
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); start(); } }, { rootMargin: "150% 0px" });
    near.observe(canvas);
    return () => { near.disconnect(); stop(); };
  }, [marks]);
  return <canvas ref={ref} role="img" aria-label={label} className={className} style={{ display: "block", pointerEvents: "none" }} />;
}
