"use client";
import { useState } from "react";
export default function PlayerSignupForm({action,configured}:{action:(form:FormData)=>Promise<void>;configured:boolean}){
  const [agreed,setAgreed]=useState(false);
  return <form action={action} className="mt-6 space-y-5">
    <label className="flex items-start gap-3 rounded-lg border border-slate-700 p-4 text-sm leading-6 text-slate-200">
      <input type="checkbox" name="agreement" value="accepted" checked={agreed} onChange={e=>setAgreed(e.target.checked)} required className="mt-1 h-5 w-5 shrink-0 accent-emerald-400"/>
      <span>I agree to the <a href="/terms" target="_blank" rel="noopener noreferrer" className="font-semibold text-sky-300 underline">Terms and Conditions</a> and acknowledge the <a href="/privacy" target="_blank" rel="noopener noreferrer" className="font-semibold text-sky-300 underline">Privacy Policy</a>.</span>
    </label>
    <button disabled={!agreed||!configured} className="w-full rounded-lg bg-white px-4 py-3 font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-45">Continue with Google</button>
    {!configured&&<p role="status" className="text-sm text-amber-200">Google sign-in is not connected in this preview.</p>}
    <p className="text-center text-xs text-slate-400">Registration is free.</p>
  </form>;
}
