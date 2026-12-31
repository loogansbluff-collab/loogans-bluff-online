"use client";
import { useEffect, useRef, useState } from "react";

const DEFAULT="/loogans-tv-online.webp";
const MAX_FILE=5*1024*1024;
async function resizePhoto(file:File):Promise<Blob>{
  if(!["image/jpeg","image/png","image/webp"].includes(file.type))throw new Error("Choose a JPEG, PNG or WebP image.");
  if(!file.size||file.size>MAX_FILE)throw new Error("Choose an image up to 5 MB.");
  const bitmap=await createImageBitmap(file);
  try{
    if(bitmap.width*bitmap.height>64_000_000)throw new Error("This image is too large to process.");
    const canvas=document.createElement("canvas");
    canvas.width=canvas.height=512;
    const ctx=canvas.getContext("2d");
    if(!ctx)throw new Error("Image editing is unavailable in this browser.");
    const size=Math.min(bitmap.width,bitmap.height);
    ctx.drawImage(bitmap,(bitmap.width-size)/2,(bitmap.height-size)/2,size,size,0,0,512,512);
    const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/webp",0.88));
    if(!blob)throw new Error("Could not process this image.");
    return blob;
  }finally{bitmap.close();}
}
export default function PlayerAvatar({initialHasAvatar,initialNextChangeAt,enabled,username,memberSince}:{initialHasAvatar:boolean;initialNextChangeAt:string|null;enabled:boolean;username:string;memberSince:string}){
  const input=useRef<HTMLInputElement>(null);
  const [hasAvatar,setHasAvatar]=useState(initialHasAvatar);
  const [nextChangeAt,setNextChangeAt]=useState(initialNextChangeAt);
  const [now,setNow]=useState(0);
  const [version,setVersion]=useState(0);
  const [failed,setFailed]=useState(false);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [isError,setIsError]=useState(false);
  const [preview,setPreview]=useState<{blob:Blob;url:string}|null>(null);
  const lockUntil=nextChangeAt?Date.parse(nextChangeAt):0;
  const locked=lockUntil>now;
  useEffect(()=>{
    const tick=()=>setNow(Date.now());
    tick();
    const timer=window.setInterval(tick,1000*30);
    return ()=>window.clearInterval(timer);
  },[]);
  useEffect(()=>()=>{if(preview)URL.revokeObjectURL(preview.url);},[preview]);
  async function choose(file:File){
    if(busy||!enabled||locked)return;
    setBusy(true);setMessage("");setIsError(false);
    try{
      const blob=await resizePhoto(file);
      setPreview({blob,url:URL.createObjectURL(blob)});
    }catch(e){setIsError(true);setMessage(e instanceof Error?e.message:"Could not preview your photo.");}
    finally{setBusy(false);}
  }
  async function update(remove=false){
    if(busy||!enabled||locked||(!remove&&!preview))return;
    setBusy(true);setMessage("");setIsError(false);
    try{
      let body:FormData|undefined;
      if(!remove&&preview){
        body=new FormData();body.append("photo",preview.blob,"avatar.webp");
      }
      const response=await fetch("/api/player/avatar",{method:remove?"DELETE":"POST",body});
      const result=await response.json().catch(()=>null);
      if(!response.ok)throw new Error(result?.error||"Could not update your photo. Please try again.");
      setHasAvatar(!remove);setFailed(false);setVersion(v=>v+1);
      setNextChangeAt(result.nextChangeAt??null);setNow(Date.now());setPreview(null);
      setMessage(remove?"Profile photo removed.":"Profile photo saved.");
    }catch(e){setIsError(true);setMessage(e instanceof Error?e.message:"Could not update your photo.");}
    finally{setBusy(false);}
  }
  return <section className="relative px-5 pb-6 sm:px-7" aria-label="Player profile and photo">
    <div className="flex flex-wrap items-start gap-5 sm:gap-6">
      {/* Native img prevents the Next image optimizer from caching authenticated photos. */}
      <img width={128} height={128} className="-mt-10 h-32 w-32 shrink-0 rounded-full border-4 border-slate-900 bg-slate-950 object-cover ring-2 ring-emerald-400/80 shadow-xl" src={hasAvatar&&!failed?"/api/player/avatar?v="+version:DEFAULT} onError={()=>setFailed(true)} alt="Your current profile photo"/>
      <div className="min-w-0 flex-1 pt-4">
        <h1 className="break-words text-2xl font-bold tracking-tight text-white sm:text-3xl">{username}</h1>
        <p className="mt-1 text-sm text-slate-400">Member since {memberSince}</p>
        <p className="mt-3 text-xs leading-relaxed text-slate-400">Profile photo · JPG, PNG or WebP, up to 5 MB. Changes and removal lock for 24 hours after saving.</p>
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={event=>{const file=event.target.files?.[0];event.target.value="";if(file)void choose(file);}}/>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" disabled={busy||!enabled||locked} onClick={()=>input.current?.click()} className="rounded-lg bg-emerald-400 px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-50">{hasAvatar?"Choose new photo":"Choose photo"}</button>
          {hasAvatar&&<button type="button" disabled={busy||!enabled||locked} onClick={()=>void update(true)} className="rounded-lg border border-slate-600 px-4 py-2 text-sm disabled:opacity-50">Remove photo</button>}
        </div>
        {locked&&now>0&&<p className="mt-2 text-sm text-amber-200">{hasAvatar?"Next photo change or removal: ":"Next photo change: "}{new Date(lockUntil).toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"})}.</p>}
        {!enabled&&<p className="mt-2 text-sm text-amber-200">Photo storage is not available yet.</p>}
      </div>
    </div>
    {preview&&<div className="mt-5 rounded-lg border border-emerald-400/30 bg-slate-950 p-4">
      <h3 className="font-semibold">Preview your new photo</h3>
      <div className="mt-3 flex flex-wrap items-center gap-4">
        <img src={preview.url} alt="Preview of the selected photo before saving" width={128} height={128} className="h-32 w-32 rounded-full object-cover ring-2 ring-emerald-400"/>
        <div className="min-w-0 flex-1">
          <p className="text-sm text-amber-200">Check your photo carefully. Use an appropriate image. Once saved, you cannot change or remove this photo for 24 hours.</p>
          <p className="mt-1 text-xs text-slate-400">Nothing has been uploaded yet.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" disabled={busy||locked} onClick={()=>void update()} className="rounded-lg bg-emerald-400 px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-50">{busy?"Saving…":"Save photo"}</button>
            <button type="button" disabled={busy} onClick={()=>{setPreview(null);setMessage("");}} className="rounded-lg border border-slate-600 px-4 py-2 text-sm disabled:opacity-50">Cancel</button>
          </div>
        </div>
      </div>
    </div>}
    {message&&<p role={isError?"alert":"status"} className={"mt-3 text-sm "+(isError?"text-amber-200":"text-emerald-300")}>{message}</p>}
  </section>;
}
