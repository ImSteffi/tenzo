// Tenzo logo generator. Run: node server.mjs, then open http://localhost:4790
// Pictures come from the local ComfyUI, 3D models are built in the page from shapes.mjs. The chat uses the Claude Code login in WSL. Nothing here uses a paid API.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {depthPng,check} from './depth.mjs';
import {KINDS} from './shapes.mjs';
import * as comfy from './comfy.mjs';
import {REFS,IDEAS,COLOURS,promptOf,mix} from './refs.mjs';
import {ask} from './chat.mjs';
import {canFix,fixColours} from './colour.mjs';
const HERE=path.dirname(fileURLToPath(import.meta.url)),DATA=path.join(HERE,'data'),PORT=Number(process.env.PORT)||4790,FILE=path.join(DATA,'state.json'),LIVE=4;
fs.mkdirSync(path.join(DATA,'depth'),{recursive:true});
const inData=f=>path.join(DATA,f),wsl=p=>'/mnt/'+p[0].toLowerCase()+p.slice(2).replaceAll('\\','/');

/* ---------- state ---------- */
// items: every generated logo, oldest first. gen counts the rounds of Generate.
let S=fs.existsSync(FILE)?JSON.parse(fs.readFileSync(FILE,'utf8')):{v:3,seq:10,gen:0,items:[],picks:[],live:[],chat:[],used:[]};
const SOURCES=JSON.parse(fs.readFileSync(path.join(DATA,'refs','sources.json'),'utf8'));
for(const w of S.items)if(w.status==='painting')w.status='queued';
const save=()=>{fs.writeFileSync(FILE+'.tmp',JSON.stringify(S,null,1));fs.renameSync(FILE+'.tmp',FILE)};save();
const find=id=>S.items.find(w=>w.id===id),source=id=>find(id)||REFS.find(r=>r.id===id);
const say=(role,text,more={})=>{S.chat.push({role,text,at:Date.now(),...more});S.chat=S.chat.slice(-200);save()};

/* ---------- pictures, one at a time ---------- */
let busy=false,message='',thinking=false;
async function ready(){if(await comfy.up())return;message='Starting the image generator';
  spawn('wsl.exe',['-d','ubuntu','--','bash','-lc','exec /code/ComfyUI/start.sh > /tmp/comfy-claylogo.log 2>&1'],{stdio:'ignore',detached:true,windowsHide:true}).unref();
  for(let i=0;i<90;i++){await new Promise(r=>setTimeout(r,2000));if(await comfy.up())return}throw Error('The image generator did not start. Its log is /tmp/comfy-claylogo.log in WSL.')}
// Each picture is checked against the exact shape. A poor one (wrong mark, unclear letters) is painted again, at most three times, and the best is kept.
async function paint(w){
  const r=w.recipe,[W,H]=KINDS[r.kind],f=w.id+'.webp',d=inData(`depth/${w.id}.png`),shape=depthPng(d,r);let best;
  await ready();
  for(let i=0;i<3;i++){message=`Painting ${w.name}${i?', once more to get the shape right':''}`;const t=inData(`try-${w.id}.png`),seed=w.seed+i*101;
    await comfy.paint({prompt:promptOf(r),depth:d,seed,strength:Math.min(1,.85+i*.07),width:W,height:H,out:t});
    const c=check(t,shape),score=c.edge-c.inside*3;if(!best||score>best.score){best={score,seed,edge:+c.edge.toFixed(3),inside:+c.inside.toFixed(3)};for(const x of['png','webp'])fs.renameSync(inData(`try-${w.id}.${x}`),inData(`${w.id}.${x}`))}else for(const x of['png','webp'])fs.unlinkSync(inData(`try-${w.id}.${x}`));
    if(c.edge>.8&&c.inside<.06)break}
  if(canFix(r))await fixColours(inData(`${w.id}.png`),inData(f),shape,COLOURS[r.colour][0],COLOURS[r.back][0]);
  Object.assign(w,{img:f,status:'ready',check:best});console.log(w.id,r.kind,r.material,best)}
async function work(){if(busy)return;busy=true;
  for(let w;w=S.items.find(i=>i.status==='queued'&&i.gen===S.gen)||S.items.find(i=>i.status==='queued');){w.status='painting';delete w.error;
    try{await paint(w)}catch(e){console.error(e);w.error=e.message;w.status='error'}save()}
  busy=false;message=''}
function goLive(id){S.live=[id,...S.live.filter(x=>x!==id)].slice(0,LIVE)}

/* ---------- chat and Generate ---------- */
const WANT={any:[],word:['word'],both:['beside','stacked'],symbol:['symbol']};
const card=w=>w.style?{name:w.name,photo:true,style:w.style,recipe:w.recipe}:{name:w.name,recipe:w.recipe};
async function turn(text,want){
  const picks=S.picks.map(source).filter(Boolean),ideas=S.picks.map(i=>IDEAS.find(d=>d.id===i)).filter(Boolean),count=4,history=S.chat.slice(-10).map(({role,text,made})=>({role,text,made}));
  say('you',text,{picks:[...S.picks]});thinking=true;
  let reply,designs;
  try{const a=await ask(HERE,wsl,{picked:picks.map(card),ideas:ideas.map(d=>({name:d.name,...d.part})),latest:S.gen?S.items.filter(w=>w.gen===S.gen).map(card):[],chat:history,make:want==='both'?'beside or stacked':want,count,message:text});
    ({reply,designs}=a);if(WANT[want].length)designs.forEach((d,i)=>{if(!WANT[want].includes(d.kind))d.kind=WANT[want][i%WANT[want].length]});
    if(!text&&!designs.length)throw Error('it returned no designs')}
  catch(e){const go=S.picks.length&&!/\?\s*$/.test(text);designs=go?mix(picks,ideas,WANT[want],count,S.used):[];
    reply=`The chat AI could not answer: ${e.message}. `+(go?`I mixed your picks without it${text?', so your message was not used':''}.`:'Nothing was generated.');S.used=S.used.slice(-400)}
  thinking=false;
  if(designs.length){S.gen++;for(const{name,...recipe}of designs)S.items.push({id:`logo-${++S.seq}`,gen:S.gen,name,recipe,seed:1+Math.floor(Math.random()*1e9),status:'queued'})}
  say('ai',reply,designs.length?{made:designs.map(d=>d.name)}:{});if(designs.length)work();
}

/* ---------- web ---------- */
const TYPES={html:'text/html; charset=utf-8',png:'image/png',webp:'image/webp',jpg:'image/jpeg',mjs:'text/javascript; charset=utf-8'},HOSTS=[`localhost:${PORT}`,`127.0.0.1:${PORT}`];
const hex=c=>COLOURS[c][0],view=w=>({id:w.id,gen:w.gen,name:w.name,kind:w.recipe.kind,status:w.status,img:w.img,error:w.error,shape:w.recipe&&{...w.recipe,colour:hex(w.recipe.colour),colour2:hex(w.recipe.colour2),back:hex(w.recipe.back)}});
http.createServer(async(q,a)=>{
  const json=(o,c=200)=>{a.writeHead(c,{'Content-Type':'application/json','Cache-Control':'no-store'});a.end(JSON.stringify(o))};
  if(!HOSTS.includes(q.headers.host))return json({error:'Refused'},403);
  const u=new URL(q.url,'http://x');
  const file=(f,t)=>fs.stat(f,(e,s)=>{if(e)return json({error:'Not found'},404);const tag=`"${s.size}-${Math.floor(s.mtimeMs)}"`,h={'Cache-Control':'no-cache',ETag:tag};if(q.headers['if-none-match']===tag){a.writeHead(304,h);return a.end()}
    a.writeHead(200,{...h,'Content-Type':TYPES[t],'Content-Length':s.size});fs.createReadStream(f).pipe(a)});
  if(q.method==='GET'){
    if(u.pathname==='/')return file(path.join(HERE,'index.html'),'html');
    if(u.pathname==='/shapes.mjs')return file(path.join(HERE,'shapes.mjs'),'mjs');
    if(u.pathname==='/state')return json({busy,message,thinking,left:S.items.filter(w=>['queued','painting'].includes(w.status)).length,gen:S.gen,picks:S.picks,live:S.live,chat:S.chat.slice(-60),ideas:IDEAS.map(({id,name,css})=>({id,name,css})),refs:REFS.map(({id,name,wide,style})=>({id,name,wide,style,img:`refs/${id}.jpg`,source:SOURCES[id]})),items:S.items.filter(w=>!w.hidden).map(view)});
    const m=/^\/data\/((?:refs\/)?[\w-]+\.(webp|png|jpg))$/.exec(u.pathname);return m?file(inData(m[1]),m[2]):json({error:'Not found'},404);
  }
  let from;try{from=q.headers.origin&&new URL(q.headers.origin).host}catch{from='bad'}
  if(q.method!=='POST'||(from&&from!==q.headers.host))return json({error:'Refused'},403);
  let b='';for await(const c of q){b+=c;if(b.length>2e4)return json({error:'Too long'},413)}
  let d;try{d=JSON.parse(b||'{}')}catch{}
  if(!d||typeof d!=='object')return json({error:'Bad request'},400);
  const w=find(d.id);
  if(u.pathname==='/picks'&&Array.isArray(d.picks)){S.picks=[...new Set(d.picks)].filter(i=>find(i)?.img||REFS.some(x=>x.id===i)||IDEAS.some(x=>x.id===i)).slice(0,12);save();return json({picks:S.picks})}
  if(u.pathname==='/chat'){
    const text=String(d.text??'').trim();
    if(thinking)return json({error:'Wait for the answer first'},409);
    if(text.length>1000)return json({error:'That message is too long'},400);
    if(!text&&!S.picks.length)return json({error:'Pick something or type a message first'},400);
    turn(text,Object.hasOwn(WANT,d.want)?d.want:'any').catch(e=>{console.error(e);thinking=false});return json({ok:true})}
  if(u.pathname==='/retry'&&w?.status==='error'){w.status='queued';delete w.error;save();work();return json({ok:true})}
  if(u.pathname==='/live'&&w?.img){d.on?goLive(w.id):S.live=S.live.filter(x=>x!==w.id);save();return json({live:S.live})}
  json({error:'Not found'},404);
}).listen(PORT,'127.0.0.1',()=>{console.log(`Tenzo logo generator: http://localhost:${PORT}`);work()});
