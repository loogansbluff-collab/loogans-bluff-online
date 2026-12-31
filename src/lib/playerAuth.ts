import "server-only";
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { findOrCreateGooglePlayer, playerExists, googlePlayerExists, signInExistingGooglePlayer, getPlayerProfile } from "@/lib/playerDatabase";
import { playerSignupsOpen } from "@/lib/playerSignupPolicy";
import { readPlayerConsent } from "@/lib/playerConsent";

export function playerAuthConfigured() {
  return !!(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET &&
    process.env.AUTH_SECRET && process.env.AUTH_URL && process.env.PLAYER_DATABASE_URL);
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [Google],
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 7 },
  pages: { signIn: "/player-account", error: "/player-account" },
  logger: { error() { console.error("Player authentication failed"); }, warn() {}, debug() {} },
  callbacks: {
    async signIn({account, profile}) {
      if(!playerAuthConfigured()||account?.provider!=="google"||!account.providerAccountId||
        profile?.email_verified!==true||typeof profile.email!=="string"||!profile.email)return false;
      if (!playerSignupsOpen()) {
        return await googlePlayerExists(account.providerAccountId) ? true : "/player-account?error=signups_closed";
      }
      return !!(await readPlayerConsent()) || await googlePlayerExists(account.providerAccountId);
    },
    async jwt({token, account, profile}) {
      if (account) {
        if (account.provider !== "google" || profile?.email_verified !== true ||
            typeof profile.email !== "string" || !account.providerAccountId) return null;
        const consent = playerSignupsOpen() ? await readPlayerConsent() : null;
        const id = consent ? await findOrCreateGooglePlayer(account.providerAccountId, profile.email, consent)
          : await signInExistingGooglePlayer(account.providerAccountId,profile.email);
        if(!id)return null;
        // Stable player UUID, not a wallet address or the Google email.
        return { sub: id };
      }
      return token;
    },
    session({session, token}) {
      if (token.sub) session.user.id = token.sub;
      return session;
    }
  }
});

// Use this on all future authenticated player endpoints. Checking the DB
// makes a previously issued token unusable after its player is deleted.
export async function currentPlayerId() {
  if (!playerAuthConfigured()) return null;
  const session = await auth();
  const id = session?.user?.id;
  return id && await playerExists(id) ? id : null;
}

// For future game actions: authenticated alone is not activated.
export async function currentActivatedPlayerId(){
  const id=await currentPlayerId();
  const profile=id?await getPlayerProfile(id):null;
  return profile?.username&&profile.policiesCurrent?id:null;
}
