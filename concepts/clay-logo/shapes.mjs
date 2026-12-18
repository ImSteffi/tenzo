// The exact Tenzo shapes, used twice: by depth.mjs to guide the painted pictures and by the page to build the 3D models.
// Every piece is a distance field. The mark is always a solid slab on the LEFT and an open frame on the RIGHT.
const {min,max,hypot,abs,round,ceil}=Math, clamp=(x,a=0,b=1)=>min(b,max(a,x));
const V=(x,y)=>[(x-32)/20,(32-y)/20];
export const WALL=[V(30.4,6),V(8.6,18.8),V(8.6,45.2),V(30.4,58)], FRAME=[V(37.6,11),V(54,20.5),V(54,43.5),V(37.6,53),V(37.6,11)];
const seg=(x,y,a,b)=>{const px=x-a[0],py=y-a[1],bx=b[0]-a[0],by=b[1]-a[1],h=clamp((px*bx+py*by)/(bx*bx+by*by));return hypot(px-bx*h,py-by*h)};
export const poly=(x,y,v)=>{let d=1e9,s=1;for(let i=0,j=v.length-1;i<v.length;j=i++){d=min(d,seg(x,y,v[j],v[i]));if((v[i][1]>y)!==(v[j][1]>y)&&x<(v[j][0]-v[i][0])*(y-v[i][1])/(v[j][1]-v[i][1])+v[i][0])s=-s}return s*d};
const ext=(d,z,h,r)=>{const a=d+r,b=abs(z)-h+r;return hypot(max(a,0),max(b,0))+min(max(a,b),0)-r};

// w: half stroke, h: half thickness, r: edge rounding as a part of the smaller of those two. mark: the same for the symbol.
export const FACES={
  round:{w:.2,h:.21,r:.96,mark:{h:.36,r:.9,fat:.05,corner:.7}},
  block:{w:.165,h:.24,r:.42,mark:{h:.34,r:.3,fat:.02,corner:.4}},
  sharp:{w:.135,h:.18,r:.12,square:true,mark:{h:.28,r:.09,fat:0}},
  line:{w:.075,h:.075,r:.95,mark:{h:.09,r:.9,fat:0,frame:.085}}};
export const GAPS={tight:.09,normal:.16,airy:.42},KINDS={symbol:[1024,1024],word:[1536,768],beside:[1536,768],stacked:[1024,1024]};
const LETTERS=[['T',.8,[[0,1,.8,1],[.4,1,.4,0]]],['E',.62,[[0,0,0,1],[0,1,.62,1],[0,.5,.56,.5],[0,0,.62,0]]],['N',.84,[[0,0,0,1],[0,1,.84,0],[.84,0,.84,1]]],['Z',.78,[[0,1,.78,1],[.78,1,0,0],[0,0,.78,0]]],['O',.96,null]];
// The slab moved inwards by c on every side. Growing it back by c gives round corners that match the frame.
const inset=(P,c)=>{const n=P.length,E=P.map((a,i)=>{const b=P[(i+1)%n],L=hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/L,uy=(b[1]-a[1])/L;return{x:a[0]-uy*c,y:a[1]+ux*c,ux,uy}});
  return P.map((_,i)=>{const e=E[(i+n-1)%n],f=E[i],t=((f.x-e.x)*f.uy-(f.y-e.y)*f.ux)/(e.ux*f.uy-e.uy*f.ux);return[e.x+e.ux*t,e.y+e.uy*t]})};
const box=(x,y,a,b,w,e)=>{const bx=b[0]-a[0],by=b[1]-a[1],L=hypot(bx,by),ux=bx/L,uy=by/L,px=x-(a[0]+b[0])/2,py=y-(a[1]+b[1])/2,p=abs(px*ux+py*uy)-L*(.5+e)-w,q=abs(px*uy-py*ux)-w;return hypot(max(p,0),max(q,0))+min(max(p,q),0)};
// s: {kind, face, weight, width, depth, gap}. Returns the pieces: {role, colour (1 or 2), sdf(x,y,z), box:[x0,x1,y0,y1,z]}.
export function parts(s){
  const F=FACES[s.face],w=F.w*s.weight,h=F.h*s.depth,r=F.r*min(w,h),gap=GAPS[s.gap],out=[];
  const add=(role,colour,sdf,b,k,ox,oy)=>out.push({role,colour,sdf:(x,y,z)=>sdf((x-ox)/k,(y-oy)/k,z/k)*k,box:[b[0]*k+ox,b[1]*k+ox,b[2]*k+oy,b[3]*k+oy,b[4]*k]});
  const M=F.mark,mh=M.h*s.depth,fw=(M.frame||.135+M.fat)*s.weight,mr=min(M.r*mh,.36),corner=(M.corner||0)*fw,wall=corner?inset(WALL,corner-M.fat):WALL,grow=corner||M.fat;
  const mark=(k,ox,oy,c1,c2)=>{
    add('solid',c1,(x,y,z)=>ext(poly(x,y,wall)-grow,z,mh,mr),[-1.17-M.fat,-.08+M.fat,-1.3-M.fat,1.3+M.fat,mh],k,ox,oy);
    add('frame',c2,(x,y,z)=>{let d=1e9;for(let i=1;i<5;i++)d=min(d,seg(x,y,FRAME[i-1],FRAME[i]));return ext(d-fw,z,mh,min(mr,fw*.96))},[.28-fw,1.1+fw,-1.05-fw,1.05+fw,mh],k,ox,oy)};
  const total=LETTERS.reduce((t,l)=>t+l[1]*s.width+2*w,0)+gap*4;
  const word=(k,ox,oy,colour)=>{let X=-total/2+w;
    for(const[n,lw,st]of LETTERS){const W=lw*s.width,S=st?.map(([a,b,c,d])=>[[a*s.width,b-.5],[c*s.width,d-.5]]),R=min(W/2,.5);
      const flat=!S?(x,y)=>{const a=abs(x-W/2)-W/2+R,b=abs(y)-.5+R;return abs(hypot(max(a,0),max(b,0))+min(max(a,b),0)-R)-w}
        :F.square?(x,y)=>{let d=1e9;for(const[a,b]of S)d=min(d,box(x,y,a,b,w,a[0]!==b[0]&&a[1]!==b[1]?.3:0));return max(d,abs(y)-.5-w,abs(x-W/2)-W/2-w)}
        :(x,y)=>{let d=1e9;for(const[a,b]of S)d=min(d,seg(x,y,a,b)-w);return d};
      add(n,colour(n),(x,y,z)=>ext(flat(x,y),z,h,r),[-w,W+w,-.5-w,.5+w,h],k,ox+X*k,oy);X+=W+2*w+gap}};
  const mw=2.35;
  if(s.kind==='symbol')mark(1,0,0,1,2);
  if(s.kind==='word')word(1,0,0,n=>n==='O'?2:1);
  if(s.kind==='beside'){const k=.74,all=mw*k+.36+total;mark(k,-all/2+mw*k/2,0,1,1);word(1,all/2-total/2,0,()=>2)}
  if(s.kind==='stacked'){const k=min(.72,3.9/total);mark(.82,0,.68,1,1);word(k,0,.68-1.07-.2-(.5+w)*k,()=>2)}
  return out}
export const bounds=P=>P.reduce((b,{box:c})=>[min(b[0],c[0]),max(b[1],c[1]),min(b[2],c[2]),max(b[3],c[3]),max(b[4],c[4])],[9,-9,9,-9,0]);
export const viewOf=kind=>kind==='symbol'?{yaw:-.28,pitch:.1}:{yaw:-.2,pitch:.1};
// Smooth surface of one piece (surface nets, then pushed exactly onto the shape). Normals come from the shape itself, so it shades cleanly.
export function mesh(p,c=.024){
  const[x0,x1,y0,y1,z1]=p.box,o=[x0-2*c,y0-2*c,-z1-2*c],n=[ceil((x1-x0)/c)+5,ceil((y1-y0)/c)+5,ceil(2*z1/c)+5],[A,B,C]=n,f=new Float32Array(A*B*C),id=new Int32Array(A*B*C).fill(-1),pos=[],nor=[],idx=[],at=(i,j,k)=>i+A*(j+B*k);
  for(let k=0;k<C;k++)for(let j=0;j<B;j++)for(let i=0;i<A;i++)f[at(i,j,k)]=p.sdf(o[0]+i*c,o[1]+j*c,o[2]+k*c);
  const grad=(x,y,z,e=.004)=>{const a=p.sdf(x+e,y,z)-p.sdf(x-e,y,z),b=p.sdf(x,y+e,z)-p.sdf(x,y-e,z),d=p.sdf(x,y,z+e)-p.sdf(x,y,z-e),l=hypot(a,b,d)||1;return[a/l,b/l,d/l]};
  const E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
  for(let k=0;k<C-1;k++)for(let j=0;j<B-1;j++)for(let i=0;i<A-1;i++){const v=[0,1,2,3,4,5,6,7].map(q=>f[at(i+(q&1),j+(q>>1&1),k+(q>>2))]);let x=0,y=0,z=0,m=0;
    for(const[a,b]of E)if(v[a]<0!==v[b]<0){const t=v[a]/(v[a]-v[b]);x+=(a&1)+t*((b&1)-(a&1));y+=(a>>1&1)+t*((b>>1&1)-(a>>1&1));z+=(a>>2)+t*((b>>2)-(a>>2));m++}
    if(!m)continue;let q=[o[0]+(i+x/m)*c,o[1]+(j+y/m)*c,o[2]+(k+z/m)*c];for(let s=0;s<3;s++){const g=grad(...q),d=p.sdf(...q);q=q.map((u,t)=>u-g[t]*d)}
    id[at(i,j,k)]=pos.length/3;pos.push(...q);nor.push(...grad(...q))}
  const quad=(a,b,d,e,flip)=>flip?idx.push(a,d,b,b,d,e):idx.push(a,b,d,b,e,d);
  for(let k=1;k<C-1;k++)for(let j=1;j<B-1;j++)for(let i=1;i<A-1;i++){const s=f[at(i,j,k)]<0;
    if(s!==f[at(i+1,j,k)]<0)quad(id[at(i,j-1,k-1)],id[at(i,j,k-1)],id[at(i,j-1,k)],id[at(i,j,k)],!s);
    if(s!==f[at(i,j+1,k)]<0)quad(id[at(i-1,j,k-1)],id[at(i-1,j,k)],id[at(i,j,k-1)],id[at(i,j,k)],!s);
    if(s!==f[at(i,j,k+1)]<0)quad(id[at(i-1,j-1,k)],id[at(i,j-1,k)],id[at(i-1,j,k)],id[at(i,j,k)],!s)}
  return{pos,nor,idx}}
