import "server-only";
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { findOrCreateGooglePlayer, playerExists } from "@/lib/playerDatabase";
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
      return !!(await readPlayerConsent()) && playerAuthConfigured() && account?.provider === "google" &&
        typeof account.providerAccountId === "string" && !!account.providerAccountId &&
        profile?.email_verified === true && typeof profile.email === "string" && !!profile.email;
    },
    async jwt({token, account, profile}) {
      if (account) {
        if (account.provider !== "google" || profile?.email_verified !== true ||
            typeof profile.email !== "string" || !account.providerAccountId) return null;
        const consent = await readPlayerConsent();
        if (!consent) return null;
        const id = await findOrCreateGooglePlayer(account.providerAccountId, profile.email, consent);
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
