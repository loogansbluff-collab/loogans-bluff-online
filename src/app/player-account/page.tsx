import { currentPlayerId, playerAuthConfigured, signIn, signOut } from "@/lib/playerAuth";
import { deletePlayer } from "@/lib/playerDatabase";
import { redirect } from "next/navigation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const metadata = { title: "Player account | Loogans TV Online", robots: {index:false, follow:false} };

async function startGoogle() {
  "use server";
  if (!playerAuthConfigured()) redirect("/player-account");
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
  return <main className="min-h-screen bg-slate-950 px-4 py-12 text-white">
    <section className="mx-auto max-w-md rounded-xl border border-slate-700 bg-slate-900 p-6">
      <a className="text-sm text-sky-300 underline" href="/">Back to Loogans TV Online</a>
      <h1 className="mt-6 text-2xl font-bold">Player account</h1>
      {!configured || unavailable ? <p className="mt-4">Player accounts are not available in this build. You can still play as a guest.</p> :
      id ? <>
        <p className="mt-4">You are signed in with Google.</p>
        <form action={endSession}><button className="mt-5 rounded bg-slate-700 px-4 py-2">Sign out</button></form>
        <details className="mt-8 border-t border-slate-700 pt-4">
          <summary className="cursor-pointer text-red-300">Delete my account</summary>
          <p className="mt-3 text-sm">This permanently deletes your player account and linked Google identity. Type DELETE to confirm.</p>
          <form action={removeAccount} className="mt-3 space-y-3">
            <label htmlFor="confirm" className="block text-sm">Confirmation</label>
            <input id="confirm" name="confirm" required autoComplete="off" className="w-full rounded border border-slate-600 bg-slate-950 px-3 py-2"/>
            <button className="rounded bg-red-700 px-4 py-2">Permanently delete account</button>
          </form>
        </details>
      </> : <>
        <p className="mt-4">Create or sign in to a free player account with Google.</p>
        <p className="mt-3 text-sm text-slate-300">Your Google account email and a unique Google identifier are used to create and manage your game account.</p>
        <form action={startGoogle}><button className="mt-5 w-full rounded bg-white px-4 py-3 font-semibold text-slate-950">Continue with Google</button></form>
      </>}
      <div className="mt-6 flex gap-4 text-sm text-sky-300"><a href="/privacy">Privacy</a><a href="/terms">Terms</a></div>
    </section>
  </main>;
}
