"use client";
import { useEffect, useRef, useState } from "react";

const DEFAULT="/town-postcard.webp";
const MAX_FILE=5*1024*1024;
async function resizePhoto(file:File):Promise<Blob>{
  if(!["image/jpeg","image/png","image/webp"].includes(file.type))throw new Error("Choose a JPEG, PNG or WebP image.");
  if(!file.size||file.size>MAX_FILE)throw new Error("Choose an image up to 5 MB.");
  const bitmap=await createImageBitmap(file);
  try{
    if(bitmap.width*bitmap.height>64_000_000)throw new Error("This image is too large to process.");
    const canvas=document.createElement("canvas");
    canvas.width=1500;canvas.height=500;
    const ctx=canvas.getContext("2d");
    if(!ctx)throw new Error("Image editing is unavailable in this browser.");
    const w=Math.min(bitmap.width,bitmap.height*3),h=w/3;
    ctx.drawImage(bitmap,(bitmap.width-w)/2,(bitmap.height-h)/2,w,h,0,0,1500,500);
    const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/webp",0.88));
    if(!blob)throw new Error("Could not process this image.");
    return blob;
  }finally{bitmap.close();}
}
export default function PlayerBanner({initialHasBanner,initialNextChangeAt,enabled}:{initialHasBanner:boolean;initialNextChangeAt:string|null;enabled:boolean}){
  const input=useRef<HTMLInputElement>(null);
  const [hasBanner,setHasBanner]=useState(initialHasBanner);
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
    }catch(e){setIsError(true);setMessage(e instanceof Error?e.message:"Could not preview your banner.");}
    finally{setBusy(false);}
  }
  async function update(remove=false){
    if(busy||!enabled||locked||(!remove&&!preview))return;
    setBusy(true);setMessage("");setIsError(false);
    try{
      let body:FormData|undefined;
      if(!remove&&preview){
        body=new FormData();body.append("photo",preview.blob,"banner.webp");
      }
      const response=await fetch("/api/player/banner",{method:remove?"DELETE":"POST",body});
      const result=await response.json().catch(()=>null);
      if(!response.ok)throw new Error(result?.error||"Could not update your banner. Please try again.");
      setHasBanner(!remove);setFailed(false);setVersion(v=>v+1);
      setNextChangeAt(result.nextChangeAt??null);setNow(Date.now());setPreview(null);
      setMessage(remove?"Profile banner removed.":"Profile banner saved.");
    }catch(e){setIsError(true);setMessage(e instanceof Error?e.message:"Could not update your banner.");}
    finally{setBusy(false);}
  }
  return <section aria-label="Profile banner">
    <div className="relative aspect-[3/1] w-full overflow-hidden bg-slate-800">
      <img src={preview?preview.url:hasBanner&&!failed?"/api/player/banner?v="+version:DEFAULT} alt={preview?"Preview of new profile banner":"Current profile banner"} className="h-full w-full object-cover" onError={()=>setFailed(true)}/>
      {!preview&&<div className="absolute inset-0 flex items-center justify-center bg-black/20">
        <button type="button" disabled={busy||!enabled||locked} onClick={()=>input.current?.click()} className="rounded-lg border border-white/45 bg-slate-950/80 px-4 py-2 text-sm font-semibold text-white shadow-lg disabled:opacity-65">{locked?"Banner locked":busy?"Preparing…":"Change banner"}</button>
      </div>}
    </div>
    <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={event=>{const file=event.target.files?.[0];event.target.value="";if(file)void choose(file);}}/>
    <div className="border-b border-slate-700/60 px-5 py-3 text-xs text-slate-400 sm:px-7">
      {preview?<div className="space-y-3"><p className="font-semibold text-amber-200">Preview your banner carefully. After saving, you cannot change or remove it for 24 hours. Nothing has been uploaded yet.</p>
        <div className="flex flex-wrap gap-2"><button type="button" disabled={busy||locked} onClick={()=>void update()} className="rounded-lg bg-emerald-400 px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-50">{busy?"Saving…":"Save banner"}</button><button type="button" disabled={busy} onClick={()=>{setPreview(null);setMessage("");}} className="rounded-lg border border-slate-600 px-4 py-2 text-sm text-white">Cancel</button></div></div>:
        <div className="flex flex-wrap items-center justify-between gap-2"><p>Recommended: 1500 × 500 pixels · JPG, PNG or WebP · Up to 5 MB.</p>{hasBanner&&<button type="button" disabled={busy||!enabled||locked} onClick={()=>void update(true)} className="rounded-lg border border-slate-600 px-3 py-1.5 text-xs font-semibold text-slate-200 disabled:opacity-40">Remove banner</button>}</div>}
      {locked&&now>0&&<p className="mt-2 text-amber-200">{hasBanner?"Next banner change or removal: ":"Next banner change: "}{new Date(lockUntil).toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"})}.</p>}
      {!enabled&&<p className="mt-2 text-amber-200">Banner storage is unavailable.</p>}
      {message&&<p role={isError?"alert":"status"} className={"mt-2 "+(isError?"text-amber-200":"text-emerald-300")}>{message}</p>}
    </div>
  </section>;
}
