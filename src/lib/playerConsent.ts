import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { TERMS_VERSION, PRIVACY_VERSION } from "@/lib/policyVersions";
import { usernameError } from "@/lib/playerUsername";

const COOKIE="loogans_player_agreement", MAX_AGE=15*60;
type Consent={termsVersion:string;privacyVersion:string;acceptedAt:string;exp:number;username?:string};
function signature(payload:string){
  const secret=process.env.AUTH_SECRET;
  if(!secret || secret.length<32) throw new Error("Player consent signing not configured");
  return createHmac("sha256",secret).update("player-consent:"+payload).digest("base64url");
}
export async function clearPlayerConsent(){ (await cookies()).delete(COOKIE); }
export async function stampPlayerConsent(username:string){
  if(usernameError(username))throw new Error("Invalid username");
  const now=Date.now();
  const payload:Consent={termsVersion:TERMS_VERSION,privacyVersion:PRIVACY_VERSION,acceptedAt:new Date(now).toISOString(),exp:now+MAX_AGE*1000,username};
  const encoded=Buffer.from(JSON.stringify(payload)).toString("base64url");
  (await cookies()).set(COOKIE,encoded+"."+signature(encoded),{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:MAX_AGE});
}
export async function readPlayerConsent():Promise<Consent|null>{
  try{
    const value=(await cookies()).get(COOKIE)?.value;
    if(!value)return null;
    const [payload,sig,extra]=value.split(".");
    if(!payload||!sig||extra)return null;
    const provided=Buffer.from(sig),expected=Buffer.from(signature(payload));
    if(provided.length!==expected.length||!timingSafeEqual(provided,expected))return null;
    const data=JSON.parse(Buffer.from(payload,"base64url").toString("utf8")) as Consent;
    if(data.termsVersion!==TERMS_VERSION||data.privacyVersion!==PRIVACY_VERSION||
       !Number.isFinite(data.exp)||data.exp<=Date.now()||!Number.isFinite(Date.parse(data.acceptedAt)))return null;
    if(data.username!==undefined&&usernameError(data.username))return null;
    return data;
  }catch{return null;}
}
