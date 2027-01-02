"use client";
import {useState} from "react";
import {BIO_LIMIT,SOCIAL_PLATFORMS,normalizeSocialLink,type SocialLinks,type ProfileVisibility} from "@/lib/playerProfileSettings";
export default function PlayerProfileSettings({initialBio,initialSocialLinks,initialVisibility,username,hidden}:{initialBio:string;initialSocialLinks:SocialLinks;initialVisibility:ProfileVisibility;username:string;hidden:boolean}){
  const [bio,setBio]=useState(initialBio);
  const [socialLinks,setSocialLinks]=useState(initialSocialLinks);
  const [visibility,setVisibility]=useState(initialVisibility);
  const [saved,setSaved]=useState({bio:initialBio,visibility:initialVisibility,socialLinks:initialSocialLinks});
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [failed,setFailed]=useState(false);
  const changed=bio!==saved.bio||visibility!==saved.visibility||SOCIAL_PLATFORMS.some(({key})=>socialLinks[key]!==saved.socialLinks[key]);
  const link="https://loogans.online/player/"+encodeURIComponent(username);
  const [shareMessage,setShareMessage]=useState("");
  async function copyLink(){
    try{await navigator.clipboard.writeText(link);setShareMessage("Profile link copied.");}
    catch{setShareMessage("Copy the address shown below.");}
  }
  async function share(){
    try{if(navigator.share)await navigator.share({title:username+" | Loogans Online",url:link});else await copyLink();}
    catch{setShareMessage("You can copy the link to share it instead.");}
  }
  async function save(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(busy||!changed)return;
    const invalid=SOCIAL_PLATFORMS.find(({key})=>normalizeSocialLink(key,socialLinks[key])===null);
    if(invalid){setFailed(true);setMessage("Enter a valid "+invalid.label+" @handle or full profile/channel link, or leave it blank.");return;}
    setBusy(true);setMessage("");setFailed(false);
    try{
      const response=await fetch("/api/player/profile",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({bio,visibility,socialLinks})});
      const result=await response.json().catch(()=>null);
      if(!response.ok||!result)throw new Error(result?.error||"Could not save your profile.");
      setBio(result.bio);setVisibility(result.visibility);setSocialLinks(result.socialLinks);setSaved({bio:result.bio,visibility:result.visibility,socialLinks:result.socialLinks});
      setMessage("Profile settings saved.");
    }catch(e){setFailed(true);setMessage(e instanceof Error?e.message:"Could not save your profile.");}
    finally{setBusy(false);}
  }
  return <section className="rounded-2xl border border-slate-700/80 bg-slate-900 p-6" aria-labelledby="profile-settings">
    <h2 id="profile-settings" className="text-lg font-bold text-white">Profile settings</h2>
    <form onSubmit={save} className="mt-5 space-y-6">
      <div>
        <div className="flex items-end justify-between gap-2"><label htmlFor="player-bio" className="text-sm font-semibold text-slate-100">About me</label><span className="text-xs tabular-nums text-slate-400">{bio.length}/{BIO_LIMIT}</span></div>
        <textarea id="player-bio" value={bio} disabled={busy} onChange={e=>{setBio(e.target.value);setMessage("");}} maxLength={BIO_LIMIT} rows={4} placeholder="Tell other players a little about yourself…" className="mt-2 w-full resize-y rounded-lg border border-slate-600 bg-slate-950 px-3 py-3 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-1 focus:ring-emerald-400"/>
        <p className="mt-1.5 text-xs text-slate-400">Optional. Keep personal contact information out of your bio.</p>
      </div>
      <fieldset disabled={busy} className="space-y-3">
        <legend className="text-sm font-semibold text-slate-100">Social links</legend>
        <p className="text-xs leading-relaxed text-slate-400">Optional. Enter your @handle or full profile/channel URL for X, Twitch or YouTube. You can change or remove them anytime.</p>
        {SOCIAL_PLATFORMS.map(({key,label,placeholder})=><div key={key}>
          <label htmlFor={"social-"+key} className="block text-xs font-semibold text-slate-200">{label}</label>
          <input id={"social-"+key} inputMode="text" autoCapitalize="none" autoComplete="off" spellCheck={false} maxLength={300} value={socialLinks[key]} placeholder={placeholder} onChange={e=>{setSocialLinks(current=>({...current,[key]:e.target.value}));setMessage("");}} className="mt-1.5 w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-1 focus:ring-emerald-400"/>
        </div>)}
      </fieldset>
      <fieldset disabled={busy}>
        <legend className="text-sm font-semibold text-slate-100">Profile visibility</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {([{value:"private",name:"Private",description:"Only you can view your profile."},{value:"public",name:"Public",description:"Anyone with the link can view your profile."}] as const).map(option=><label key={option.value} className={"flex cursor-pointer gap-3 rounded-xl border p-3 "+(visibility===option.value?"border-emerald-400/70 bg-emerald-400/10":"border-slate-700 bg-slate-950/50")}>
            <input type="radio" name="profile-visibility" value={option.value} checked={visibility===option.value} onChange={()=>{setVisibility(option.value);setMessage("");}} className="mt-1 accent-emerald-400"/>
            <span><span className="block text-sm font-semibold">{option.name}</span><span className="mt-1 block text-xs leading-relaxed text-slate-400">{option.description}</span></span>
          </label>)}
        </div>
        <p className="mt-2 text-xs leading-relaxed text-slate-400">Saving Public makes your username, bio, photo, banner, social links, lifetime Loogan Bucks earned, discovery count, challenge progress and unlocked badges visible to anyone with the link. Your private inventory details and account information are not shared. Switch to Private anytime to stop sharing.</p>
      </fieldset>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy||!changed} className="rounded-lg bg-emerald-400 px-5 py-2.5 text-sm font-bold text-slate-950 disabled:opacity-40">{busy?"Saving…":"Save settings"}</button>
        {changed&&<button type="button" disabled={busy} onClick={()=>{setBio(saved.bio);setVisibility(saved.visibility);setSocialLinks(saved.socialLinks);setMessage("");}} className="rounded-lg border border-slate-600 px-4 py-2.5 text-sm text-slate-200">Cancel</button>}
        {message&&<p role={failed?"alert":"status"} className={"text-sm "+(failed?"text-amber-200":"text-emerald-300")}>{message}</p>}
      </div>
    </form>
    <div className="mt-6 border-t border-slate-700 pt-5">
      <h3 className="text-sm font-semibold">Share my profile</h3>
      {saved.visibility==="public"&&!hidden?<div className="mt-3 space-y-3">
        <a href={link} target="_blank" rel="noopener noreferrer" className="block break-all rounded-lg border border-slate-700 bg-slate-950 p-2.5 text-xs text-sky-300 underline">{link}</a>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={()=>void copyLink()} className="rounded-lg border border-slate-600 px-3 py-2 text-sm font-semibold">Copy link</button>
          <a href={"https://twitter.com/intent/tweet?text="+encodeURIComponent("Check out my Loogans Online player profile!")+"&url="+encodeURIComponent(link)} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-slate-600 px-3 py-2 text-sm font-semibold">Share on X</a>
          <button type="button" onClick={()=>void share()} className="rounded-lg border border-slate-600 px-3 py-2 text-sm font-semibold">Share…</button>
        </div>
        <p className="text-xs text-slate-400">Copy the link to share it on Instagram or any other platform.</p>
        {shareMessage&&<p role="status" className="text-sm text-emerald-300">{shareMessage}</p>}
      </div>:<p className="mt-2 text-sm text-slate-400">{hidden?"Profile sharing is unavailable while this profile is under moderation.":"Choose Public and save settings to enable sharing."}</p>}
    </div>
  </section>;
}
