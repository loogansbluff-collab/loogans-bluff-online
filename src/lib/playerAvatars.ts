import "server-only";
import { del, get, put } from "@vercel/blob";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { pendingAvatarCleanup, finishAvatarCleanup, reserveAvatarUpload, replaceAvatarPath, expediteAvatarCleanup, releaseAvatarUpload, reserveBannerUpload, replaceBannerPath, releaseBannerUpload } from "@/lib/playerDatabase";

const pathPattern=/^player-(?:avatars|banners)\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/;
export const avatarStorageConfigured=()=>Boolean(process.env.BLOB_STORE_ID);
export async function readAvatar(path:string){
  if(!pathPattern.test(path))return null;
  return get(path,{access:"private"});
}
export async function cleanOldAvatars(){
  if(!avatarStorageConfigured())return;
  try{
    for(const path of await pendingAvatarCleanup()){
      if(!pathPattern.test(path))continue;
      try{await del(path);await finishAvatarCleanup(path);}
      catch{console.warn("Avatar cleanup deferred.");}
    }
  }catch{console.warn("Avatar cleanup unavailable.");}
}
export class AvatarInputError extends Error {}
export class AvatarQuotaError extends Error {}
export async function saveAvatar(id:string,file:File){
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)||!file.size||file.size>1024*1024)
    throw new AvatarInputError("Choose a JPEG, PNG or WebP photo.");
  let buffer:Buffer;
  try{
    const input=Buffer.from(await file.arrayBuffer());
    const image=sharp(input,{limitInputPixels:16_000_000,failOn:"error"});
    const meta=await image.metadata();
    if(!meta.format||!["jpeg","png","webp"].includes(meta.format)||(meta.pages??1)>1)throw new Error();
    buffer=await image.rotate().resize(512,512,{fit:"cover"}).webp({quality:76}).toBuffer();
    if(buffer.length>100*1024)buffer=await sharp(buffer).webp({quality:55}).toBuffer();
    if(buffer.length>150*1024)buffer=await sharp(buffer).webp({quality:35}).toBuffer();
    if(buffer.length>150*1024)throw new Error();
  }catch{throw new AvatarInputError("That photo could not be processed. Try another JPEG, PNG or WebP.");}
  const path="player-avatars/"+id+"/"+randomUUID()+".webp";
  if(!await reserveAvatarUpload(id,path))throw new AvatarQuotaError("You can upload a photo once every 24 hours. If another upload is in progress, please wait.");
  let saved:{nextChangeAt:string|null}|null=null;
  try{
    await put(path,buffer,{access:"private",contentType:"image/webp",addRandomSuffix:false});
    saved=await replaceAvatarPath(id,path);
    if(!saved)throw new Error("Account or upload reservation no longer available");
  }catch(error){
    // Do not delete an image directly if a DB commit may have succeeded.
    await releaseAvatarUpload(id,path).catch(()=>{});
    await expediteAvatarCleanup(path).catch(()=>{});
    await cleanOldAvatars();
    throw error;
  }
  await cleanOldAvatars();
  return saved;
}

export async function saveBanner(id:string,file:File){
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)||!file.size||file.size>1024*1024)
    throw new AvatarInputError("Choose a JPEG, PNG or WebP banner.");
  let buffer:Buffer;
  try{
    const input=Buffer.from(await file.arrayBuffer());
    const image=sharp(input,{limitInputPixels:16_000_000,failOn:"error"});
    const meta=await image.metadata();
    if(!meta.format||!["jpeg","png","webp"].includes(meta.format)||(meta.pages??1)>1)throw new Error();
    buffer=await image.rotate().resize(1500,500,{fit:"cover"}).webp({quality:76}).toBuffer();
    if(buffer.length>220*1024)buffer=await sharp(buffer).webp({quality:55}).toBuffer();
    if(buffer.length>350*1024)buffer=await sharp(buffer).webp({quality:35}).toBuffer();
    if(buffer.length>350*1024)throw new Error();
  }catch{throw new AvatarInputError("That banner could not be processed. Try another JPEG, PNG or WebP.");}
  const path="player-banners/"+id+"/"+randomUUID()+".webp";
  if(!await reserveBannerUpload(id,path))throw new AvatarQuotaError("You can upload a banner once every 24 hours. If another upload is in progress, please wait.");
  let saved:{nextChangeAt:string|null}|null=null;
  try{
    await put(path,buffer,{access:"private",contentType:"image/webp",addRandomSuffix:false});
    saved=await replaceBannerPath(id,path);
    if(!saved)throw new Error("Account or upload reservation no longer available");
  }catch(error){
    // Do not delete an image directly if a DB commit may have succeeded.
    await releaseBannerUpload(id,path).catch(()=>{});
    await expediteAvatarCleanup(path).catch(()=>{});
    await cleanOldAvatars();
    throw error;
  }
  await cleanOldAvatars();
  return saved;
}
