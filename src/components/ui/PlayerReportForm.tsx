"use client";
import {useState} from "react";
export default function PlayerReportForm({username}:{username:string}){
  const [reason,setReason]=useState("inappropriate_image");
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [reported,setReported]=useState(false);
  async function submit(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();if(busy||reported)return;
    setBusy(true);setMessage("");
    try{
      const response=await fetch("/api/player/report",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username,reason})});
      const body=await response.json().catch(()=>null);
      if(!response.ok)throw new Error(body?.error||"Could not submit your report.");
      setReported(true);setMessage("Report submitted for review.");
    }catch(error){setMessage(error instanceof Error?error.message:"Could not submit the report.");}
    finally{setBusy(false);}
  }
  return <details className="mt-6 border-t border-slate-700 pt-4">
    <summary className="cursor-pointer text-sm text-slate-400">Report profile</summary>
    <form onSubmit={submit} className="mt-3 space-y-3">
      <p className="text-xs text-slate-400">Reports require a signed-in player account. <a href="/player-account" className="text-sky-300 underline">Sign in</a></p>
      <label htmlFor="report-reason" className="block text-sm">Reason</label>
      <select id="report-reason" disabled={busy||reported} value={reason} onChange={event=>setReason(event.target.value)} className="w-full max-w-sm rounded-lg border border-slate-600 bg-slate-950 p-2 text-sm"><option value="inappropriate_image">Inappropriate image</option><option value="inappropriate_bio">Inappropriate biography</option><option value="impersonation">Impersonation</option><option value="other">Other</option></select>
      <button type="submit" disabled={busy||reported} className="block rounded-lg border border-slate-600 px-4 py-2 text-sm disabled:opacity-40">{busy?"Submitting…":"Submit report"}</button>
      {message&&<p role="status" className="text-sm text-slate-300">{message}</p>}
    </form>
  </details>;
}
