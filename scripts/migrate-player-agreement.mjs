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
  await sql`ALTER TABLE game.players ADD COLUMN IF NOT EXISTS banner_path TEXT,
    ADD COLUMN IF NOT EXISTS banner_changed_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS banner_pending_path TEXT,
    ADD COLUMN IF NOT EXISTS banner_pending_until TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS profile_shared_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS profile_hidden BOOLEAN NOT NULL DEFAULT FALSE`;
  await sql`CREATE TABLE IF NOT EXISTS game.profile_reports (
    target_id UUID NOT NULL REFERENCES game.players(id) ON DELETE CASCADE,
    reporter_id UUID NOT NULL REFERENCES game.players(id) ON DELETE CASCADE,
    reason TEXT NOT NULL CHECK(reason IN ('inappropriate_image','inappropriate_bio','impersonation','other')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY(target_id,reporter_id),
    CHECK(target_id<>reporter_id)
  )`;
  await sql`CREATE INDEX IF NOT EXISTS profile_reports_reporter_time ON game.profile_reports(reporter_id,created_at)`;
  await sql`GRANT SELECT, INSERT ON game.profile_reports TO loogans_game_app`;
  await sql`ALTER TABLE game.players ADD COLUMN IF NOT EXISTS social_x TEXT NOT NULL DEFAULT '' CHECK (char_length(social_x)<=300),
    ADD COLUMN IF NOT EXISTS social_twitch TEXT NOT NULL DEFAULT '' CHECK (char_length(social_twitch)<=300),
    ADD COLUMN IF NOT EXISTS social_youtube TEXT NOT NULL DEFAULT '' CHECK (char_length(social_youtube)<=300)`;
  await sql`CREATE TABLE IF NOT EXISTS game.inventory_discoveries (
    player_id UUID NOT NULL REFERENCES game.players(id) ON DELETE CASCADE,
    source_key TEXT NOT NULL CHECK(char_length(source_key) BETWEEN 1 AND 160),
    item_key TEXT NOT NULL CHECK(char_length(item_key) BETWEEN 1 AND 100),
    collected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY(player_id,source_key)
  )`;
  await sql`GRANT SELECT, INSERT ON game.inventory_discoveries TO loogans_game_app`;
  console.log("Player profile and inventory schema verified; legacy tables unchanged.");
}catch{
  console.error("Player agreement migration failed. No credentials were logged.");
  process.exitCode=1;
}
