// Temporary registration pause. Reopen explicitly with PLAYER_SIGNUPS_OPEN=true
// in Vercel (and redeploy); absent or any other value defaults to closed.
export function playerSignupsOpen() {
  return process.env.PLAYER_SIGNUPS_OPEN === "true";
}
export const SIGNUPS_CLOSED_MESSAGE = "New accounts are temporarily closed.";
