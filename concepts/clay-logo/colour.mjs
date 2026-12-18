// Moves a finished picture onto the exact colours of the recipe: background and logo land on their hex values, white highlights stay white.
// One smooth colour change for the whole picture, so edges, shadows and reflections stay clean. Uses sharp from the Tenzo project.
import sharp from 'sharp';
const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),median=a=>a.sort((x,y)=>x-y)[a.length>>1];
const SOLID=['matte','satin','gloss','balloon'];
export const canFix=r=>r.colour===r.colour2&&SOLID.includes(r.material);
export async function fixColours(png,webp,{mask,W,H},logo,back){
  const {data}=await sharp(png).removeAlpha().raw().toBuffer({resolveWithObject:true}),A=[[],[],[]],B=[[],[],[]];
  for(let p=0;p<W*H;p+=7)for(let c=0;c<3;c++)(mask[p]?A:B)[c].push(data[p*3+c]);
  const b=B.map(median),l=A.map(median),b2=rgb(back),l2=rgb(logo),white=[255,255,255];
  // The change is fixed by three directions: background to logo, background to white, and the one across both (kept as it is).
  const u=sub(l,b),v=sub(white,b),n=cross(u,v),det=dot(n,n);if(det<1e6)return false;
  const U=sub(l2,b2),V=sub(white,b2),ku=cross(v,n).map(x=>x/det),kv=cross(n,u).map(x=>x/det),kn=n.map(x=>x/det);
  const M=[0,1,2].map(i=>[0,1,2].map(j=>U[i]*ku[j]+V[i]*kv[j]+n[i]*kn[j]));
  for(let p=0;p<W*H*3;p+=3){const d=[data[p]-b[0],data[p+1]-b[1],data[p+2]-b[2]];for(let i=0;i<3;i++)data[p+i]=Math.min(255,Math.max(0,Math.round(b2[i]+dot(M[i],d))))}
  const out=()=>sharp(data,{raw:{width:W,height:H,channels:3}});await out().png().toFile(png);await out().webp({quality:92}).toFile(webp);
  return{from:[l,b],to:[l2,b2]}}
