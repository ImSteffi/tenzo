export const dynamic = "force-dynamic";
/** Base URL of a hosted LOD scene (meta.json, chunks, scene.voxel.*). Set DEFAULT_DEMO_SCENE_URL; unset = not available. */
const base = process.env.DEFAULT_DEMO_SCENE_URL ?? "";
export async function GET() {
 const headers={"Cache-Control":"no-store"};
 if(!base)return Response.json({available:false},{headers});
 try {
  const options={cache:"no-store" as const,signal:AbortSignal.timeout(7000)};
  const response=await fetch(base+"meta.json",options);
  if(!response.ok)return Response.json({available:false},{headers});
  const meta=await response.json();
  const files=Object.values(meta).flatMap(value=>{
   if(!value||typeof value!=="object"||!("files" in value))return [];
   const list=(value as {files?:unknown}).files;
   return Array.isArray(list)?list.filter((file):file is string=>typeof file==="string"&&/^[a-zA-Z0-9_.-]+$/.test(file)):[];
  });
  if(files.length===0)return Response.json({available:false},{headers});
  const collision=await fetch(base+"scene.voxel.json",options);
  if(!collision.ok)return Response.json({available:false},{headers});
  const voxel=await collision.json();
  const resources=[...new Set([...files,"scene.voxel.bin"])];
  const checks=await Promise.all(resources.map(file=>fetch(base+file,{...options,method:"HEAD"})));
  return Response.json({available:!!voxel&&checks.every(result=>result.ok),base},{headers});
 }catch{return Response.json({available:false},{headers});}
}
