"use client";
import {useState} from "react";
import {USERNAME_NOTE,usernameError} from "@/lib/playerUsername";
export default function PlayerSignupForm({action,configured,error,signupsOpen,closedMessage}:{action:(form:FormData)=>Promise<void>;configured:boolean;error?:string;signupsOpen:boolean;closedMessage:string}){
  const [mode,setMode]=useState<"signup"|"signin">(signupsOpen?"signup":"signin"),[name,setName]=useState(""),[agreed,setAgreed]=useState(false);
  const creating=signupsOpen&&mode==="signup",problem=usernameError(name);
  return <form action={action} className="mt-6 space-y-5">
    {signupsOpen&&<div className="flex gap-2 rounded-lg bg-slate-950 p-1">
      <button type="button" onClick={()=>setMode("signup")} className={`flex-1 rounded px-3 py-2 text-sm ${creating?"bg-slate-700 text-white":"text-slate-300"}`}>Create account</button>
      <button type="button" onClick={()=>setMode("signin")} className={`flex-1 rounded px-3 py-2 text-sm ${!creating?"bg-slate-700 text-white":"text-slate-300"}`}>Sign in</button>
    </div>}
    {!signupsOpen&&error!==closedMessage&&<p role="status" className="rounded border border-amber-500/40 p-3 text-sm text-amber-200">{closedMessage}</p>}
    <input type="hidden" name="mode" value={creating?"signup":"signin"}/>
    {error&&<p role="alert" className="rounded border border-amber-500/40 p-3 text-sm text-amber-200">{error}</p>}
    {creating&&<>
      <div>
        <label htmlFor="username" className="block text-sm font-semibold">Choose your username</label>
        <input id="username" name="username" value={name} onChange={e=>setName(e.target.value)} maxLength={20} minLength={3} required pattern="[A-Za-z0-9_]{3,20}" autoComplete="off" placeholder="YourUsername" className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-3 text-white"/>
        <p className="mt-2 text-xs text-slate-400">3–20 letters, numbers or underscores.</p>
        <p className="mt-2 text-xs font-medium text-amber-200">{USERNAME_NOTE}</p>
        {name&&problem&&<p className="mt-2 text-xs text-red-300">{problem}</p>}
      </div>
      <p className="text-xs text-slate-400">Profile photos are optional. After signing up, preview your photo carefully before saving. Once saved, a photo cannot be changed or removed for 24 hours. Please use an appropriate image.</p>
      <label className="flex items-start gap-3 rounded-lg border border-slate-700 p-4 text-sm leading-6 text-slate-200">
        <input type="checkbox" name="agreement" value="accepted" checked={agreed} onChange={e=>setAgreed(e.target.checked)} required className="mt-1 h-5 w-5 shrink-0 accent-emerald-400"/>
        <span>I agree to the <a href="/terms" target="_blank" rel="noopener noreferrer" className="font-semibold text-sky-300 underline">Terms and Conditions</a> and acknowledge the <a href="/privacy" target="_blank" rel="noopener noreferrer" className="font-semibold text-sky-300 underline">Privacy Policy</a>.</span>
      </label>
    </>}
    <button disabled={!configured||(creating&&(!agreed||!!problem))} className="w-full rounded-lg bg-white px-4 py-3 font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-45">Continue with Google</button>
    {!configured&&<p role="status" className="text-sm text-amber-200">Google sign-in is not connected in this preview.</p>}
    <p className="text-center text-xs text-slate-400">{creating?"Registration is free.":"Returning players can sign in without creating a new account."}</p>
  </form>;
}
