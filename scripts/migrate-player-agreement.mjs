import { neon } from "@neondatabase/serverless";
import { readFileSync } from "node:fs";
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
  // This catalog is the frozen membership of the first town release.
  // Future expansions use new challenge IDs and their own member snapshots.
  const catalog=JSON.parse(readFileSync(new URL("../src/data/townMissionCatalog.json",import.meta.url),"utf8"));
  const challenges=JSON.parse(readFileSync(new URL("../src/data/townChallenges.json",import.meta.url),"utf8"));
  const townMembers=challenges.flatMap(def=>catalog.filter(x=>x.kind===def.kind)
    .map(x=>({challenge_id:def.id,source_key:x.source_key,item_key:x.item_key,legacy_key:x.legacy_key})));
  if(catalog.length!==465||new Set(catalog.map(x=>x.source_key)).size!==465||
    challenges.length!==3||new Set(challenges.map(x=>x.id)).size!==3||
    townMembers.length!==465||challenges.some(def=>townMembers.filter(x=>x.challenge_id===def.id).length!==def.target))throw new Error("Invalid locked challenge catalog");
  const cave=JSON.parse(readFileSync(new URL("../src/data/goldCaveChallenge.json",import.meta.url),"utf8"));
  if(cave.target!==96||cave.members.length!==96||new Set(cave.members.map(x=>x.source_key)).size!==96||cave.members.some((x,i)=>x.source_key!=="gold-cave:"+String(i+1).padStart(3,"0")||x.item_key!==x.source_key||x.legacy_key!==null))throw new Error("Invalid locked cave catalog");
  const {members:caveMembers,...caveDef}=cave;
  challenges.push(caveDef);
  const members=[...townMembers,...caveMembers.map(x=>({...x,challenge_id:cave.id}))];
  // One transaction installs the award trigger and credits existing discoveries.
  // The inventory table lock prevents concurrent inserts from falling between
  // backfill and trigger installation. The migration can run on every deploy.
  await sql.transaction([
    sql`ALTER TABLE game.inventory_discoveries ADD COLUMN IF NOT EXISTS points_awarded SMALLINT NOT NULL DEFAULT 10 CHECK(points_awarded IN (10,25,50,100,250))`,
    sql`CREATE TABLE IF NOT EXISTS game.points_ledger (
      player_id UUID NOT NULL REFERENCES game.players(id) ON DELETE CASCADE,
      event_type TEXT NOT NULL CHECK(char_length(event_type) BETWEEN 1 AND 40),
      event_key TEXT NOT NULL CHECK(char_length(event_key) BETWEEN 1 AND 160),
      points INTEGER NOT NULL CHECK(points>0),
      earned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY(player_id,event_type,event_key)
    )`,
    // The application can read points, but only this owner-controlled
    // trigger can award them. Its search path is fixed to trusted objects.
    sql`REVOKE ALL ON game.points_ledger FROM PUBLIC, loogans_game_app`,
    sql`GRANT SELECT ON game.points_ledger TO loogans_game_app`,
    sql`ALTER TABLE game.points_ledger ADD COLUMN IF NOT EXISTS trigger_source_key TEXT`,
    // Historical mission tables and already-awarded mission ledger rows are retained.
    sql`CREATE TABLE IF NOT EXISTS game.collection_challenges (
      id TEXT PRIMARY KEY, target INTEGER NOT NULL CHECK(target>0)
    )`,
    sql`CREATE TABLE IF NOT EXISTS game.collection_challenge_members (
      challenge_id TEXT NOT NULL REFERENCES game.collection_challenges(id),
      source_key TEXT NOT NULL, item_key TEXT NOT NULL, legacy_key TEXT,
      PRIMARY KEY(challenge_id,source_key), UNIQUE(source_key)
    )`,
    sql`CREATE TABLE IF NOT EXISTS game.challenge_badges (
      player_id UUID NOT NULL REFERENCES game.players(id) ON DELETE CASCADE,
      challenge_id TEXT NOT NULL REFERENCES game.collection_challenges(id),
      earned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      trigger_source_key TEXT,
      PRIMARY KEY(player_id,challenge_id)
    )`,
    sql`REVOKE ALL ON game.collection_challenges,game.collection_challenge_members,game.challenge_badges FROM PUBLIC,loogans_game_app`,
    sql`GRANT SELECT ON game.challenge_badges TO loogans_game_app`,
    // Seed members only when a challenge is first published. Never rewrite a
    // published target or silently add/remove items from its membership.
    sql`WITH fresh AS (
      INSERT INTO game.collection_challenges(id,target)
      SELECT id,target FROM jsonb_to_recordset(${JSON.stringify(challenges)}::jsonb) AS x(id TEXT,target INTEGER)
      ON CONFLICT(id) DO NOTHING RETURNING id
    )
    INSERT INTO game.collection_challenge_members(challenge_id,source_key,item_key,legacy_key)
      SELECT m.challenge_id,m.source_key,m.item_key,m.legacy_key
      FROM jsonb_to_recordset(${JSON.stringify(members)}::jsonb) AS m(challenge_id TEXT,source_key TEXT,item_key TEXT,legacy_key TEXT)
      JOIN fresh f ON f.id=m.challenge_id`,
    // Abort the entire transaction if a published definition or member changes.
    sql`WITH expected_defs AS (
      SELECT id,target FROM jsonb_to_recordset(${JSON.stringify(challenges)}::jsonb) AS x(id TEXT,target INTEGER)
    ), expected_members AS (
      SELECT * FROM jsonb_to_recordset(${JSON.stringify(members)}::jsonb) AS x(challenge_id TEXT,source_key TEXT,item_key TEXT,legacy_key TEXT)
    ), actual_defs AS (
      SELECT c.id,c.target FROM game.collection_challenges c JOIN expected_defs e ON e.id=c.id
    ), actual_members AS (
      SELECT m.challenge_id,m.source_key,m.item_key,m.legacy_key FROM game.collection_challenge_members m JOIN expected_defs e ON e.id=m.challenge_id
    )
    SELECT 1 / CASE WHEN
      NOT EXISTS((SELECT * FROM expected_defs EXCEPT SELECT * FROM actual_defs) UNION ALL (SELECT * FROM actual_defs EXCEPT SELECT * FROM expected_defs))
      AND NOT EXISTS((SELECT * FROM expected_members EXCEPT SELECT * FROM actual_members) UNION ALL (SELECT * FROM actual_members EXCEPT SELECT * FROM expected_members))
      THEN 1 ELSE 0 END AS locked_catalog_verified`,
    sql`CREATE OR REPLACE VIEW game.collection_challenge_progress AS
      WITH counts AS (
        SELECT d.player_id,m.challenge_id,COUNT(*) AS total
        FROM game.inventory_discoveries d JOIN game.collection_challenge_members m
          ON m.source_key=d.source_key AND (m.item_key=d.item_key OR m.legacy_key=d.item_key)
        GROUP BY d.player_id,m.challenge_id
      )
      SELECT p.id AS player_id,c.id AS challenge_id,c.target,COALESCE(n.total,0)::integer AS progress
      FROM game.players p CROSS JOIN game.collection_challenges c
      LEFT JOIN counts n ON n.player_id=p.id AND n.challenge_id=c.id`,
    sql`REVOKE ALL ON game.collection_challenge_progress FROM PUBLIC,loogans_game_app`,
    sql`GRANT SELECT ON game.collection_challenge_progress TO loogans_game_app`,
    sql`CREATE OR REPLACE FUNCTION game.award_inventory_points() RETURNS trigger
      LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
      BEGIN
        INSERT INTO game.points_ledger(player_id,event_type,event_key,points,earned_at)
        VALUES(NEW.player_id,'discovery',NEW.source_key,NEW.points_awarded,NEW.collected_at)
        ON CONFLICT(player_id,event_type,event_key) DO NOTHING;
        INSERT INTO game.challenge_badges(player_id,challenge_id,earned_at,trigger_source_key)
        SELECT player_id,challenge_id,NEW.collected_at,NEW.source_key
        FROM game.collection_challenge_progress
        WHERE player_id=NEW.player_id AND progress=target
        ON CONFLICT(player_id,challenge_id) DO NOTHING;
        RETURN NEW;
      END;
      $$`,
    sql`REVOKE ALL ON FUNCTION game.award_inventory_points() FROM PUBLIC, loogans_game_app`,
    sql`DROP TRIGGER IF EXISTS award_inventory_points ON game.inventory_discoveries`,
    sql`CREATE TRIGGER award_inventory_points AFTER INSERT ON game.inventory_discoveries
      FOR EACH ROW EXECUTE FUNCTION game.award_inventory_points()`,
    sql`INSERT INTO game.points_ledger(player_id,event_type,event_key,points,earned_at)
      SELECT player_id,'discovery',source_key,points_awarded,collected_at FROM game.inventory_discoveries
      ON CONFLICT(player_id,event_type,event_key) DO NOTHING`,
    // Recognize completed challenges from existing discoveries without points.
    sql`INSERT INTO game.challenge_badges(player_id,challenge_id)
      SELECT player_id,challenge_id FROM game.collection_challenge_progress
      WHERE progress=target ON CONFLICT(player_id,challenge_id) DO NOTHING`
  ],{isolationLevel:"ReadCommitted"});
  console.log("Player profile, inventory, points, locked town challenges and permanent badges verified.");
}catch{
  console.error("Player agreement migration failed. No credentials were logged.");
  process.exitCode=1;
}
