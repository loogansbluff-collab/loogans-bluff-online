import {getPublicProfileImage} from "@/lib/playerDatabase";
import {readAvatar,avatarStorageConfigured} from "@/lib/playerAvatars";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
export async function GET(_request:Request,{params}:{params:Promise<{username:string;kind:string}>}){
  try{
    const {username,kind}=await params;
    if((kind!=="avatar"&&kind!=="banner")||!avatarStorageConfigured())return new Response(null,{status:404,headers});
    const path=await getPublicProfileImage(username,kind);
    if(!path)return new Response(null,{status:404,headers});
    const result=await readAvatar(path);
    if(result?.statusCode!==200||!result.stream)return new Response(null,{status:404,headers});
    return new Response(result.stream,{headers:{...headers,"Content-Type":"image/webp"}});
  }catch{return new Response(null,{status:503,headers});}
}
