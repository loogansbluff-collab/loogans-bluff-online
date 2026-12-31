import { neon } from "@neondatabase/serverless";
// Run only during an explicitly approved production deployment, and only
// when the existing owner credential points to the same Neon database.
if(process.env.VERCEL_ENV!=="production" || !process.env.PLAYER_DATABASE_URL){
  console.log("Player agreement migration: skipped outside configured production.");
  process.exit(0);
}
try {
  const player=new URL(process.env.PLAYER_DATABASE_URL);
  const ownerRaw=process.env.DATABASE_URL??process.env.POSTGRES_URL;
  const owner=new URL(ownerRaw);
  const endpoint=u=>u.hostname.replace(/-pooler(?=\.)/,"");
  if(player.username!=="loogans_game_app"||owner.username!=="neondb_owner"||
      endpoint(player)!==endpoint(owner)||player.pathname!==owner.pathname||player.pathname!=="/neondb")throw new Error();
  const sql=neon(ownerRaw);
  const [role]=await sql`SELECT current_user='neondb_owner' AS owner_ok, current_database()='neondb' AS database_ok`;
  if(!role?.owner_ok||!role?.database_ok)throw new Error();
  await sql`ALTER TABLE game.players
    ADD COLUMN IF NOT EXISTS terms_version TEXT,
    ADD COLUMN IF NOT EXISTS privacy_version TEXT,
    ADD COLUMN IF NOT EXISTS policies_accepted_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS username TEXT`;
  await sql`CREATE UNIQUE INDEX IF NOT EXISTS players_username_lower_unique ON game.players (lower(username)) WHERE username IS NOT NULL`;
  await sql`ALTER TABLE game.players ADD COLUMN IF NOT EXISTS avatar_path TEXT,
      ADD COLUMN IF NOT EXISTS avatar_changed_at TIMESTAMPTZ,
      ADD COLUMN IF NOT EXISTS avatar_pending_path TEXT,
      ADD COLUMN IF NOT EXISTS avatar_pending_until TIMESTAMPTZ`;
  await sql`CREATE TABLE IF NOT EXISTS game.avatar_cleanup (
    path TEXT PRIMARY KEY, not_before TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  await sql`GRANT SELECT, INSERT, UPDATE, DELETE ON game.avatar_cleanup TO loogans_game_app`;
  await sql`ALTER TABLE game.players ADD COLUMN IF NOT EXISTS bio TEXT NOT NULL DEFAULT '' CHECK (char_length(bio)<=250),
    ADD COLUMN IF NOT EXISTS profile_visibility TEXT NOT NULL DEFAULT 'private' CHECK (profile_visibility IN ('private','public'))`;
  console.log("Player agreement, usernames, avatars and profile settings schema verified; legacy tables unchanged.");
}catch{
  console.error("Player agreement migration failed. No credentials were logged.");
  process.exitCode=1;
}
