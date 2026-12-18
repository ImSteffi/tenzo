// Draws the exact logo shape as a depth picture (near = bright) that guides the image model, and checks a finished picture against it.
import zlib from 'node:zlib';
import fs from 'node:fs';
import {parts,bounds,viewOf,poly,FRAME,KINDS} from './shapes.mjs';
const {min,max,hypot,abs,sin,cos}=Math, clamp=(x,a=0,b=1)=>min(b,max(a,x));
const tab=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^n>>>1:n>>>1;return n>>>0}),crc=b=>{let c=~0;for(const x of b)c=tab[(c^x)&255]^c>>>8;return ~c>>>0};
function png(file,W,H,raw){const chunk=(t,d)=>{const b=Buffer.concat([Buffer.from(t),d]),l=Buffer.alloc(4),e=Buffer.alloc(4);l.writeUInt32BE(d.length);e.writeUInt32BE(crc(b));return Buffer.concat([l,b,e])};
  const h=Buffer.alloc(13);h.writeUInt32BE(W,0);h.writeUInt32BE(H,4);h[8]=8;h[9]=2;
  fs.writeFileSync(file,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',h),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]))}
// Returns a mask: 0 background, otherwise 1 + the number of the piece.
export function depthPng(file,s){
  const P=parts(s),[x0,x1,y0,y1,z1]=bounds(P),[W,H]=KINDS[s.kind],{yaw,pitch}=viewOf(s.kind),ratio=W/H,mx=(x0+x1)/2,my=(y0+y1)/2,zoom=max((y1-y0)/2/(s.kind==='stacked'?.76:.68),(x1-x0)/2/ratio/.84),
    cy=cos(yaw),sy=sin(yaw),cp=cos(pitch),sp=sin(pitch),raw=Buffer.alloc((W*3+1)*H),mask=new Uint8Array(W*H),B=P.map(({box:b})=>[(b[0]+b[1])/2,(b[2]+b[3])/2,(b[1]-b[0])/2,(b[3]-b[2])/2,b[4]]),start=2.2,far=7;
  const hits=new Float32Array(W*H).fill(99);let near=99,deep=0;
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const u=(i/W-.5)*2*zoom*ratio,v=(.5-j/H)*2*zoom;let t=start;
    for(let k=0;k<60;k++){const w=5-t,b=-v*sp+w*cp,x=u*cy+b*sy+mx,y=v*cp+w*sp+my,z=-u*sy+b*cy;let d=9,g=0;
      for(let q=0;q<P.length;q++){const c=B[q],e=hypot(max(abs(x-c[0])-c[2],0),max(abs(y-c[1])-c[3],0),max(abs(z)-c[4],0));if(e>.1){if(e<d)d=e}else{const f=P[q].sdf(x,y,z);if(f<d){d=f;g=q+1}}}
      if(d<.003&&g){mask[j*W+i]=g;hits[j*W+i]=t;near=min(near,t);deep=max(deep,t);break}t+=d*.97;if(t>far)break}}
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const q=j*W+i,c=mask[q]?Math.round(250-95*(hits[q]-near)/max(deep-near,.6)):Math.round(40+25*clamp((j/H-.5)*2)),o=j*(W*3+1)+1+i*3;raw[o]=raw[o+1]=raw[o+2]=c}
  png(file,W,H,raw);return{mask,W,H,parts:P.map(p=>p.role)}}
function readGrey(file){const b=fs.readFileSync(file);let p=8,W,H,ch,d=[];while(p<b.length){const l=b.readUInt32BE(p),t=b.toString('latin1',p+4,p+8),c=b.subarray(p+8,p+8+l);if(t==='IHDR'){W=c.readUInt32BE(0);H=c.readUInt32BE(4);ch=c[9]===6?4:3}if(t==='IDAT')d.push(c);p+=12+l}
  const r=zlib.inflateSync(Buffer.concat(d)),n=W*ch,o=new Uint8Array(n*H),g=new Float32Array(W*H);
  for(let y=0;y<H;y++){const f=r[y*(n+1)];for(let x=0;x<n;x++){const v=r[y*(n+1)+1+x],a=x>=ch?o[y*n+x-ch]:0,u=y?o[(y-1)*n+x]:0,c=x>=ch&&y?o[(y-1)*n+x-ch]:0;let q=0;if(f===1)q=a;else if(f===2)q=u;else if(f===3)q=(a+u)>>1;else if(f===4){const e=a+u-c,A=abs(e-a),U=abs(e-u),C=abs(e-c);q=A<=U&&A<=C?a:U<=C?u:c}o[y*n+x]=v+q}
    for(let x=0;x<W;x++)g[y*W+x]=o[y*n+x*ch]*.3+o[y*n+x*ch+1]*.59+o[y*n+x*ch+2]*.11}
  return g}
// How well a picture follows the shape. edge: share of the outline that shows in the picture. inside: strong edges in the middle of the solid left slab (a hole there means a wrong mark).
export function check(file,{mask,W,H,parts}){
  const g=readGrey(file),G=(x,y)=>hypot(g[y*W+x+2]-g[y*W+x-2],g[(y+2)*W+x]-g[(y-2)*W+x]);let on=0,all=0,bad=0,mid=0;const solid=parts.indexOf('solid')+1;
  for(let y=12;y<H-12;y+=3)for(let x=12;x<W-12;x+=3){const m=mask[y*W+x],e=!m!==!mask[y*W+x+3]||!m!==!mask[(y+3)*W+x];
    if(e){let b=0;for(let j=-8;j<=8;j+=2)for(let i=-8;i<=8;i+=2)b=max(b,G(x+i,y+j));all++;if(b>14)on++}
    if(solid&&m===solid){const r=Math.round(W*.028);if(x>r&&y>r&&x<W-r&&y<H-r&&mask[y*W+x-r]===m&&mask[y*W+x+r]===m&&mask[(y-r)*W+x]===m&&mask[(y+r)*W+x]===m){mid++;if(G(x,y)>30)bad++}}}
  return{edge:on/all,inside:mid?bad/mid:0}}
