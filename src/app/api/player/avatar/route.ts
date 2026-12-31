import { currentActivatedPlayerId } from "@/lib/playerAuth";
import { getAvatarPath, replaceAvatarPath } from "@/lib/playerDatabase";
import { avatarStorageConfigured, readAvatar, saveAvatar, cleanOldAvatars, AvatarInputError, AvatarQuotaError } from "@/lib/playerAvatars";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
const error=(message:string,status:number)=>Response.json({error:message},{status,headers});
function sameOrigin(request:Request){
  const origin=request.headers.get("origin");
  if(!origin)return false;
  try {return origin===new URL(request.url).origin;}
  catch{return false;}
}
export async function GET(){
  try{
    const id=await currentActivatedPlayerId();
    if(!id)return error("Sign in first.",401);
    const path=await getAvatarPath(id);
    if(!avatarStorageConfigured()||!path)return error("No profile photo.",404);
    const result=await readAvatar(path);
    if(result?.statusCode!==200||!result.stream)return error("No profile photo.",404);
    return new Response(result.stream,{headers:{...headers,"Content-Type":"image/webp"}});
  }catch{return error("Photo temporarily unavailable.",503);}
}
export async function POST(request:Request){
  if(!sameOrigin(request))return error("Invalid request origin.",403);
  try{
    const id=await currentActivatedPlayerId();
    if(!id)return error("Sign in first.",401);
    if(!avatarStorageConfigured())return error("Photo storage is not connected.",503);
    if(Number(request.headers.get("content-length"))>1_100_000)return error("Photo is too large.",413);
    const form=await request.formData().catch(()=>null);
    const file=form?.get("photo");
    if(!(file instanceof File))return error("Choose a photo first.",400);
    const result=await saveAvatar(id,file);
    return Response.json({ok:true,nextChangeAt:result?.nextChangeAt??null},{headers});
  }catch(e){
    if(e instanceof AvatarInputError)return error(e.message,400);
    if(e instanceof AvatarQuotaError)return error(e.message,429);
    console.error("Player photo upload failed.");
    return error("Could not save your photo. Please try again.",503);
  }
}
export async function DELETE(request:Request){
  if(!sameOrigin(request))return error("Invalid request origin.",403);
  try{
    const id=await currentActivatedPlayerId();
    if(!id)return error("Sign in first.",401);
    const result=await replaceAvatarPath(id,null);
    if(!result)return error("Your profile photo cannot be removed until 24 hours after saving it.",429);
    await cleanOldAvatars();
    return Response.json({ok:true,nextChangeAt:result.nextChangeAt},{headers});
  }catch{return error("Could not remove your photo. Please try again.",503);}
}
