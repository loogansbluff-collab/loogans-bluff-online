import { currentPlayerId, playerAuthConfigured, signIn, signOut } from "@/lib/playerAuth";
import { deletePlayer, getPlayerProfile, usernameAvailable, claimUsername, acceptCurrentPolicies } from "@/lib/playerDatabase";
import { playerSignupsOpen, SIGNUPS_CLOSED_MESSAGE } from "@/lib/playerSignupPolicy";
import { clearPlayerConsent, stampPlayerConsent } from "@/lib/playerConsent";
import PlayerSignupForm from "@/components/ui/PlayerSignupForm";
import GooglePlayerDashboard from "@/components/ui/GooglePlayerDashboard";
import { redirect } from "next/navigation";
import { avatarStorageConfigured, cleanOldAvatars } from "@/lib/playerAvatars";
import { usernameError, USERNAME_NOTE } from "@/lib/playerUsername";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const metadata = { title: "Player account | Loogans TV Online", robots: {index:false, follow:false} };

async function startGoogle(form:FormData) {
  "use server";
  if (!playerAuthConfigured()) redirect("/player-account");
  await clearPlayerConsent();
  if(form.get("mode")==="signup"){
    if(!playerSignupsOpen())redirect("/player-account?error=signups_closed");
    const username=form.get("username");
    if(form.get("agreement")!=="accepted"||typeof username!=="string"||usernameError(username))redirect("/player-account?error=invalid");
    if(!(await usernameAvailable(username)))redirect("/player-account?error=taken");
    await stampPlayerConsent(username);
  }else if(form.get("mode")!=="signin")redirect("/player-account");
  await signIn("google", {redirectTo:"/player-account"});
}
async function endSession() {
  "use server";
  await clearPlayerConsent();
  await signOut({redirectTo:"/"});
}
async function removeAccount(form: FormData) {
  "use server";
  if (form.get("confirm") !== "DELETE" || form.get("finalConfirmation") !== "yes-delete-account") redirect("/player-account");
  const id = await currentPlayerId();
  if (id) { await deletePlayer(id); await cleanOldAvatars(); }
  await clearPlayerConsent();
  await signOut({redirectTo:"/"});
}

async function finishProfile(form:FormData){
  "use server";
  const id=await currentPlayerId();
  if(!id)redirect("/player-account");
  const profile=await getPlayerProfile(id);
  if(!profile)redirect("/player-account");
  if(!profile.policiesCurrent){
    if(form.get("agreement")!=="accepted")redirect("/player-account?error=invalid");
    await acceptCurrentPolicies(id);
  }
  if(!profile.username){
    const username=form.get("username");
    if(typeof username!=="string"||usernameError(username))redirect("/player-account?error=invalid");
    const outcome=await claimUsername(id,username);
    if(outcome==="taken")redirect("/player-account?error=taken");
    if(outcome==="invalid")redirect("/player-account?error=invalid");
  }
  redirect("/player-account");
}
export default async function PlayerAccount({searchParams}:{searchParams:Promise<{error?:string}>}) {
  const code=(await searchParams).error;
  const signupsOpen=playerSignupsOpen();
  const error=code==="signups_closed"?SIGNUPS_CLOSED_MESSAGE:code==="taken"?"That username is already taken. Please choose another.":code==="invalid"?"Please check your username and agreement.":code?(signupsOpen?"Sign-in was unsuccessful. If you are new, choose Create account.":"Sign-in was unsuccessful. Please use your existing Google account."):undefined;
  const configured = playerAuthConfigured();
  let id: string | null = null, unavailable = false;
  if (configured) {
    try { id = await currentPlayerId(); } catch { unavailable = true; }
  }
  const profile=id ? await getPlayerProfile(id).catch(()=>null) : null;
  if(profile?.username&&profile.policiesCurrent)return <GooglePlayerDashboard player={{...profile,username:profile.username}} avatarEnabled={avatarStorageConfigured()} onSignOut={endSession} onDelete={removeAccount}/>;
  if(profile)return <main className="min-h-screen bg-slate-950 px-4 py-12 text-white"><section className="mx-auto max-w-md rounded-xl border border-slate-700 bg-slate-900 p-6">
    <h1 className="text-2xl font-bold">Finish activating your account</h1>
    {error&&<p role="alert" className="mt-4 text-amber-200">{error}</p>}
    <form action={finishProfile} className="mt-5 space-y-5">
      {!profile.username&&<div><label htmlFor="chooseName" className="block text-sm font-semibold">Choose your username</label><input id="chooseName" name="username" required minLength={3} maxLength={20} pattern="[A-Za-z0-9_]{3,20}" autoComplete="off" className="mt-2 w-full rounded border border-slate-600 bg-slate-950 p-3"/><p className="mt-2 text-xs text-amber-200">{USERNAME_NOTE}</p></div>}
      {!profile.policiesCurrent&&<label className="flex gap-3 text-sm"><input type="checkbox" name="agreement" value="accepted" required className="h-5 w-5"/><span>I agree to the updated <a href="/terms" target="_blank" rel="noopener noreferrer" className="text-sky-300 underline">Terms and Conditions</a> and acknowledge the <a href="/privacy" target="_blank" rel="noopener noreferrer" className="text-sky-300 underline">Privacy Policy</a>.</span></label>}
      <button className="w-full rounded bg-emerald-400 px-4 py-3 font-semibold text-slate-950">Activate account</button>
    </form>
    <form action={endSession}><button className="mt-4 text-sky-300 underline">Sign out</button></form>
  </section></main>;
  return <main className="min-h-screen bg-slate-950 px-4 py-12 text-white">
    <section className="mx-auto max-w-md rounded-xl border border-slate-700 bg-slate-900 p-6">
      <a className="text-sm text-sky-300 underline" href="/">Back to Loogans TV Online</a>
      <h1 className="mt-6 text-2xl font-bold">{signupsOpen?"Create your free player account":"Sign in to your player account"}</h1>
      <p className="mt-3 text-slate-300">{signupsOpen?"Create or sign in to your account with Google.":"Sign in with your existing Google account."}</p>
      {unavailable&&<p role="alert" className="mt-4 text-amber-200">The account service is temporarily unavailable. Please try again later.</p>}
      <PlayerSignupForm action={startGoogle} configured={configured&&!unavailable} error={error} signupsOpen={signupsOpen} closedMessage={SIGNUPS_CLOSED_MESSAGE}/>
    </section>
  </main>;
}
