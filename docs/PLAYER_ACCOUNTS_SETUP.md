# Google player accounts (staged, not released)

The existing wallet authentication, demo UI and public tables are unchanged. The new player account uses only the production secret PLAYER_DATABASE_URL and the restricted loogans_game_app role. Its existing game.players and game.identities schema is expected; the build check does not modify any data.

The already configured OAuth callback is https://looganstv.online/api/auth/callback/google. Auth.js Google authentication uses AUTH_GOOGLE_ID, AUTH_GOOGLE_SECRET, AUTH_SECRET and AUTH_URL. /player-account is intentionally not linked from the homepage. No Google sign-in is available on preview without its own secrets and callback.

The build runs a read-only database check when PLAYER_DATABASE_URL is available. A failed check stops the candidate build and does not log credentials. No production release until approval. Verify first sign-in, repeat sign-in (same player UUID), sign-out, and account deletion, plus guest gameplay. Update privacy and cookie policy before opening sign-in to the public. Existing guest collection restrictions remain unchanged; inventory, missions, progress and rewards are separate work.
