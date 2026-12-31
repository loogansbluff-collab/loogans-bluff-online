import { currentActivatedPlayerId } from "@/lib/playerAuth";
import { updatePlayerProfileSettings } from "@/lib/playerDatabase";
import { validateProfileSettings } from "@/lib/playerProfileSettings";

export const runtime="nodejs";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
const error=(message:string,status:number)=>Response.json({error:message},{status,headers});
export async function POST(request:Request){
  if(request.headers.get("origin")!==new URL(request.url).origin)return error("Invalid request origin.",403);
  if(!request.headers.get("content-type")?.startsWith("application/json"))return error("Invalid request.",415);
  if(Number(request.headers.get("content-length"))>8192)return error("Profile is too long.",413);
  try{
    const id=await currentActivatedPlayerId();
    if(!id)return error("Sign in first.",401);
    const body=await request.json().catch(()=>null);
    const settings=validateProfileSettings(body);
    if(!settings)return error("Enter a biography of up to 250 characters, a valid visibility setting and valid X, Twitch or YouTube @handles or profile links (or leave them blank).",400);
    const saved=await updatePlayerProfileSettings(id,settings);
    if(!saved)return error("Account unavailable.",404);
    return Response.json(saved,{headers});
  }catch{
    console.error("Player profile settings update failed.");
    return error("Could not save your profile. Please try again.",503);
  }
}
