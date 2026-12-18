// The chat AI. Returns {reply, designs}, with every field checked here. Throws an Error with a plain sentence when the AI cannot answer.
import path from 'node:path';
import {spawn} from 'node:child_process';
import {FACES,GAPS,KINDS} from './shapes.mjs';
import {COLOURS,MATERIALS,readable} from './refs.mjs';
const text=(v,n)=>String(v??'').replace(/[\u0000-\u001f\u007f<>]+/g,' ').replace(/\s+/g,' ').trim().slice(0,n);
const one=(v,o,other)=>Object.hasOwn(o,v)?v:other,num=(v,a,b)=>{v=Number(v);return Number.isFinite(v)?Math.min(b,Math.max(a,v)):1};
export function cleanDesign(d){
  if(!d||typeof d!=='object')return null;const colour=one(d.colour,COLOURS,'lime');
  return readable({name:text(d.name,32)||'New logo',kind:one(d.kind,KINDS,'word'),face:one(d.face,FACES,'block'),weight:num(d.weight,.7,1.2),width:num(d.width,.8,1.35),depth:num(d.depth,.5,1.3),gap:one(d.gap,GAPS,'normal'),
    material:one(d.material,MATERIALS,'matte'),colour,colour2:one(d.colour2,COLOURS,colour),back:one(d.back,COLOURS,'cream'),note:text(d.note,80)})}
export function ask(here,wsl,request){return new Promise((ok,no)=>{
  const p=spawn('wsl.exe',['-d','ubuntu','--exec','bash',wsl(path.join(here,'chat.sh'))],{windowsHide:true});let out='',err='',done=false;
  const end=(f,v)=>{if(!done){done=true;clearTimeout(t);f(v)}},t=setTimeout(()=>{p.kill();end(no,Error('it took too long'))},85e3);
  p.stdout.on('data',d=>{if(out.length<2e6)out+=d});p.stderr.on('data',d=>err=(err+d).slice(-500));p.stdin.on('error',()=>{});
  p.on('error',()=>end(no,Error('WSL did not start')));
  p.on('close',c=>{
    if(c===127)return end(no,Error('Claude is not installed in WSL'));if(c===124)return end(no,Error('it took too long'));
    let j;try{j=JSON.parse(out)}catch{return end(no,Error(/log ?in|auth/i.test(out+err)?'Claude is logged out. Open WSL and run: claude':'it did not answer properly'))}
    if(j.is_error)return end(no,Error(/log ?in|auth|credential|401/i.test(String(j.result))?'Claude is logged out. Open WSL and run: claude':/limit/i.test(String(j.result))?'your Claude usage limit is reached for now':'it reported an error'));
    let a=j.structured_output;if(!a)try{a=JSON.parse(j.result)}catch{}
    const reply=text(a?.reply,600);if(!reply||!Array.isArray(a.designs))return end(no,Error('it did not answer properly'));
    end(ok,{reply,designs:a.designs.slice(0,4).map(cleanDesign).filter(Boolean)})});
  p.stdin.end(JSON.stringify(request))})}
