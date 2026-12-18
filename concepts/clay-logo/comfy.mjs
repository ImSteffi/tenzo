// Talks to the local ComfyUI (Z-Image-Turbo + depth control). Free, runs on this computer's GPU.
import fs from 'node:fs';
import path from 'node:path';
const C='http://127.0.0.1:8188', wait=ms=>new Promise(r=>setTimeout(r,ms));
export const up=()=>fetch(C+'/system_stats',{signal:AbortSignal.timeout(2500)}).then(r=>r.ok,()=>false);
async function upload(file){const f=new FormData(),name='claylogo_'+path.basename(file);f.append('image',new Blob([fs.readFileSync(file)]),name);f.append('overwrite','true');const r=await fetch(C+'/upload/image',{method:'POST',body:f});if(!r.ok)throw Error('ComfyUI did not take the shape picture');return (await r.json()).name}
export async function paint({prompt,depth,seed,strength=.7,out,width=1024,height=1024}){
  const d=await upload(depth);
  const n=(class_type,inputs)=>({class_type,inputs});
  const g={unet:n('UNETLoader',{unet_name:'z_image_turbo_bf16.safetensors',weight_dtype:'default'}),clip:n('CLIPLoader',{clip_name:'qwen_3_4b.safetensors',type:'lumina2'}),vae:n('VAELoader',{vae_name:'ae.safetensors'}),
    cnp:n('ModelPatchLoader',{name:'Z-Image-Turbo-Fun-Controlnet-Union-2.1-2601-8steps.safetensors'}),depth:n('LoadImage',{image:d}),
    cn:n('ZImageFunControlnet',{model:['unet',0],model_patch:['cnp',0],vae:['vae',0],strength,start_percent:0,end_percent:1,image:['depth',0]}),
    shift:n('ModelSamplingAuraFlow',{model:['cn',0],shift:3}),pos:n('CLIPTextEncode',{text:prompt,clip:['clip',0]}),neg:n('ConditioningZeroOut',{conditioning:['pos',0]}),
    lat:n('EmptySD3LatentImage',{width,height,batch_size:1}),
    ks:n('KSampler',{model:['shift',0],positive:['pos',0],negative:['neg',0],latent_image:['lat',0],seed,steps:9,cfg:1,sampler_name:'euler',scheduler:'simple',denoise:1}),
    dec:n('VAEDecode',{samples:['ks',0],vae:['vae',0]}),save:n('SaveImage',{images:['dec',0],filename_prefix:'claylogo'})};
  const r=await fetch(C+'/prompt',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt:g})}),j=await r.json();
  if(!j.prompt_id)throw Error('ComfyUI refused: '+JSON.stringify(j).slice(0,500));
  for(let i=0;i<600;i++){await wait(500);const h=(await(await fetch(C+'/history/'+j.prompt_id)).json())[j.prompt_id];if(!h)continue;
    if(h.status?.status_str==='error')throw Error('ComfyUI error: '+JSON.stringify(h.status.messages?.at(-1)).slice(0,500));
    const im=h.outputs?.save?.images?.[0];if(im){for(const[f,x]of[[out,{}],[out.replace(/\.png$/,'.webp'),{preview:'webp;90'}]])fs.writeFileSync(f,Buffer.from(await(await fetch(`${C}/view?${new URLSearchParams({...im,...x})}`)).arrayBuffer())); // the page shows the small webp
      return}}
  throw Error('ComfyUI took longer than 5 minutes');
}
