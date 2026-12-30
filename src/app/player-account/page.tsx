import { currentPlayerId, playerAuthConfigured, signIn, signOut } from "@/lib/playerAuth";
import { deletePlayer, getPlayerProfile } from "@/lib/playerDatabase";
import { stampPlayerConsent } from "@/lib/playerConsent";
import PlayerSignupForm from "@/components/ui/PlayerSignupForm";
import GooglePlayerDashboard from "@/components/ui/GooglePlayerDashboard";
import { redirect } from "next/navigation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const metadata = { title: "Player account | Loogans TV Online", robots: {index:false, follow:false} };

async function startGoogle(form:FormData) {
  "use server";
  if (!playerAuthConfigured() || form.get("agreement")!=="accepted") redirect("/player-account");
  await stampPlayerConsent();
  await signIn("google", {redirectTo:"/player-account"});
}
async function endSession() {
  "use server";
  await signOut({redirectTo:"/player-account"});
}
async function removeAccount(form: FormData) {
  "use server";
  if (form.get("confirm") !== "DELETE") redirect("/player-account");
  const id = await currentPlayerId();
  if (id) await deletePlayer(id);
  await signOut({redirectTo:"/player-account"});
}

export default async function PlayerAccount() {
  const configured = playerAuthConfigured();
  let id: string | null = null, unavailable = false;
  if (configured) {
    try { id = await currentPlayerId(); } catch { unavailable = true; }
  }
  const profile=id ? await getPlayerProfile(id).catch(()=>null) : null;
  if(profile)return <GooglePlayerDashboard player={profile} onSignOut={endSession} onDelete={removeAccount}/>;
  return <main className="min-h-screen bg-slate-950 px-4 py-12 text-white">
    <section className="mx-auto max-w-md rounded-xl border border-slate-700 bg-slate-900 p-6">
      <a className="text-sm text-sky-300 underline" href="/">Back to Loogans TV Online</a>
      <h1 className="mt-6 text-2xl font-bold">Create your free player account</h1>
      <p className="mt-3 text-slate-300">Create or sign in to your account with Google.</p>
      {unavailable&&<p role="alert" className="mt-4 text-amber-200">The account service is temporarily unavailable. You can still explore as a guest.</p>}
      <PlayerSignupForm action={startGoogle} configured={configured&&!unavailable}/>
      <a href="/" className="mt-6 block text-center text-sky-300 underline">Continue as a guest</a>
    </section>
  </main>;
}
