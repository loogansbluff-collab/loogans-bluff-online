import {currentActivatedPlayerId} from "@/lib/playerAuth";
import {reportPlayerProfile} from "@/lib/playerDatabase";
export const runtime="nodejs";
const headers={"Cache-Control":"private, no-store"};
export async function POST(request:Request){
  if(request.headers.get("origin")!==new URL(request.url).origin)return Response.json({error:"Invalid request."},{status:403,headers});
  if(!request.headers.get("content-type")?.startsWith("application/json")||Number(request.headers.get("content-length"))>2048)return Response.json({error:"Invalid request."},{status:400,headers});
  try{
    const id=await currentActivatedPlayerId();
    if(!id)return Response.json({error:"Sign in to report a profile."},{status:401,headers});
    const data=await request.json().catch(()=>null);
    if(typeof data?.username!=="string"||typeof data?.reason!=="string")return Response.json({error:"Choose a reason."},{status:400,headers});
    const result=await reportPlayerProfile(id,data.username,data.reason);
    return result?Response.json({ok:true},{headers}):Response.json({error:"Report not accepted. You may have already reported this profile, reached the daily limit, or cannot report your own profile."},{status:400,headers});
  }catch{return Response.json({error:"Could not submit the report. Try again later."},{status:503,headers});}
}
