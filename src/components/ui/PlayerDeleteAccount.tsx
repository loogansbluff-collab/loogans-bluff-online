"use client";
import {useRef,useState} from "react";

export default function PlayerDeleteAccount({deleteAccountAction}:{deleteAccountAction:(form:FormData)=>Promise<void>}){
  const [confirmation,setConfirmation]=useState("");
  const [submitting,setSubmitting]=useState(false);
  const dialog=useRef<HTMLDialogElement>(null);
  const input=useRef<HTMLInputElement>(null);
  const cancel=useRef<HTMLButtonElement>(null);
  const ready=confirmation==="DELETE";
  function open(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!ready||submitting||dialog.current?.open)return;
    dialog.current?.showModal();
    cancel.current?.focus();
  }
  function reset(){
    setConfirmation("");
    input.current?.focus();
  }
  function close(){
    if(!submitting)dialog.current?.close();
  }
  return <>
    <p className="mt-3 text-sm leading-relaxed text-slate-300">Type DELETE to continue to the final account deletion confirmation.</p>
    <form onSubmit={open} className="mt-3 space-y-3">
      <label htmlFor="confirm" className="block text-sm">Confirmation</label>
      <input ref={input} id="confirm" value={confirmation} onChange={e=>setConfirmation(e.target.value)} required autoComplete="off" spellCheck={false} placeholder="DELETE" className="w-full rounded border border-slate-600 bg-slate-950 px-3 py-2"/>
      <button type="submit" disabled={!ready||submitting} className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">Delete my account</button>
    </form>
    <dialog ref={dialog} aria-labelledby="delete-account-title" aria-describedby="delete-account-warning" onClose={reset} onCancel={e=>{if(submitting)e.preventDefault();}} className="fixed inset-0 m-auto max-h-[90dvh] w-11/12 max-w-lg overflow-y-auto rounded-2xl border border-red-400/40 bg-slate-900 p-6 text-white shadow-2xl backdrop:bg-slate-950/80">
      <h2 id="delete-account-title" className="text-xl font-bold text-red-300">Permanently delete your account?</h2>
      <div id="delete-account-warning" className="mt-4 space-y-3 text-sm leading-relaxed text-slate-200">
        <p>You are about to delete your entire Loogans TV Online player account and its associated data, including:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Your username, profile, photo, banner and social links</li>
          <li>Linked sign-in information</li>
          <li>Any saved game history, Loogan Bucks, items, missions and achievements associated with your account</li>
        </ul>
        <p className="font-bold text-red-300">This action cannot be undone.</p>
        <p>Are you sure you want to continue?</p>
      </div>
      <form action={deleteAccountAction} onSubmit={event=>{
        if(!ready||submitting||!dialog.current?.open){event.preventDefault();return;}
        setSubmitting(true);
      }} className="mt-6 flex flex-wrap justify-end gap-3 border-t border-slate-700 pt-5">
        <input type="hidden" name="confirm" value={confirmation}/>
        <input type="hidden" name="finalConfirmation" value="yes-delete-account"/>
        <button ref={cancel} type="button" onClick={close} disabled={submitting} className="rounded-lg border border-slate-500 bg-slate-800 px-4 py-2.5 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 disabled:opacity-50">Cancel</button>
        <button type="submit" disabled={!ready||submitting} className="rounded-lg bg-red-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-red-600 disabled:opacity-50">{submitting?"Deleting…":"Yes, Delete My Account"}</button>
      </form>
    </dialog>
  </>;
}
