"use client";
import { useRef, useState } from "react";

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
export default function PlayerAvatar({initialHasAvatar,enabled}:{initialHasAvatar:boolean;enabled:boolean}){
  const input=useRef<HTMLInputElement>(null);
  const [hasAvatar,setHasAvatar]=useState(initialHasAvatar);
  const [version,setVersion]=useState(0);
  const [failed,setFailed]=useState(false);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [isError,setIsError]=useState(false);
  async function update(file?:File){
    if(busy||!enabled)return;
    setBusy(true);setMessage("");setIsError(false);
    try{
      let body:FormData|undefined;
      if(file){
        const photo=await resizePhoto(file);
        body=new FormData();body.append("photo",photo,"avatar.webp");
      }
      const response=await fetch("/api/player/avatar",{method:file?"POST":"DELETE",body});
      const result=await response.json().catch(()=>null);
      if(!response.ok)throw new Error(result?.error||"Could not update your photo. Please try again.");
      setHasAvatar(Boolean(file));setFailed(false);setVersion(v=>v+1);
      setMessage(file?"Profile photo saved.":"Profile photo removed.");
    }catch(e){setIsError(true);setMessage(e instanceof Error?e.message:"Could not update your photo.");}
    finally{setBusy(false);}
  }
  return <section className="mt-6 flex flex-wrap items-center gap-5 rounded-xl border border-slate-800 bg-slate-900 p-4" aria-label="Profile photo">
    {/* Native img prevents the Next image optimizer from caching private, authenticated photos. */}
    <img width={112} height={112} className="h-28 w-28 rounded-full border-2 border-emerald-400/50 bg-slate-950 object-cover" src={hasAvatar&&!failed?"/api/player/avatar?v="+version:DEFAULT} onError={()=>setFailed(true)} alt="Your profile photo"/>
    <div className="min-w-0 flex-1">
      <h2 className="font-bold">Profile photo</h2>
      <p className="mt-1 text-sm text-slate-400">Optional. Change it whenever you like. JPG, PNG or WebP, up to 5 MB.</p>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={event=>{const file=event.target.files?.[0];event.target.value="";if(file)void update(file);}}/>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" disabled={busy||!enabled} onClick={()=>input.current?.click()} className="rounded-lg bg-emerald-400 px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-50">{busy?"Saving…":hasAvatar?"Change photo":"Upload photo"}</button>
        {hasAvatar&&<button type="button" disabled={busy||!enabled} onClick={()=>void update()} className="rounded-lg border border-slate-600 px-4 py-2 text-sm disabled:opacity-50">Remove photo</button>}
      </div>
      {!enabled&&<p className="mt-2 text-sm text-amber-200">Photo storage is not available yet.</p>}
      {message&&<p role={isError?"alert":"status"} className={"mt-2 text-sm "+(isError?"text-amber-200":"text-emerald-300")}>{message}</p>}
    </div>
  </section>;
}
