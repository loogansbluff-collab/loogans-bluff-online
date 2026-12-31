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
  // The checked-in catalog is generated from the actual inventory definitions.
  const missionCatalog=JSON.parse(readFileSync(new URL("../src/data/townMissionCatalog.json",import.meta.url),"utf8"));
  const missionDefinitions=JSON.parse(readFileSync(new URL("../src/data/townMissions.json",import.meta.url),"utf8"));
  if(missionCatalog.length!==465||new Set(missionCatalog.map(x=>x.source_key)).size!==465||missionDefinitions.length!==6||missionDefinitions.reduce((sum,x)=>sum+x.bonus,0)!==350)throw new Error("Invalid mission catalog");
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
    sql`CREATE TABLE IF NOT EXISTS game.town_mission_catalog (
      source_key TEXT PRIMARY KEY, item_key TEXT NOT NULL UNIQUE, legacy_key TEXT,
      kind TEXT NOT NULL CHECK(kind IN ('dumpster','interior','exterior')),
      character TEXT NOT NULL CHECK(character IN ('larry','barry','garry')),
      tool_side SMALLINT NOT NULL CHECK(tool_side IN (-1,1))
    )`,
    sql`CREATE TABLE IF NOT EXISTS game.town_mission_definitions (
      id TEXT PRIMARY KEY, metric TEXT NOT NULL CHECK(metric IN ('total','dumpster','interior','exterior','characters','tools')),
      target INTEGER NOT NULL CHECK(target>0), bonus INTEGER NOT NULL CHECK(bonus>0)
    )`,
    sql`REVOKE ALL ON game.town_mission_catalog,game.town_mission_definitions FROM PUBLIC,loogans_game_app`,
    sql`DELETE FROM game.town_mission_catalog`,
    sql`INSERT INTO game.town_mission_catalog(source_key,item_key,legacy_key,kind,character,tool_side)
      SELECT source_key,item_key,legacy_key,kind,character,tool_side
      FROM jsonb_to_recordset(${JSON.stringify(missionCatalog)}::jsonb)
      AS x(source_key TEXT,item_key TEXT,legacy_key TEXT,kind TEXT,character TEXT,tool_side SMALLINT)`,
    sql`DELETE FROM game.town_mission_definitions`,
    sql`INSERT INTO game.town_mission_definitions(id,metric,target,bonus)
      SELECT id,metric,target,bonus FROM jsonb_to_recordset(${JSON.stringify(missionDefinitions)}::jsonb)
      AS x(id TEXT,metric TEXT,target INTEGER,bonus INTEGER)`,
    sql`CREATE OR REPLACE VIEW game.town_mission_progress AS
      WITH counts AS (
        SELECT d.player_id, COUNT(*) AS total,
          COUNT(*) FILTER(WHERE c.kind='dumpster') AS dumpsters,
          COUNT(*) FILTER(WHERE c.kind='interior') AS interiors,
          COUNT(*) FILTER(WHERE c.kind='exterior') AS exteriors,
          COUNT(DISTINCT c.character) AS characters,
          COUNT(DISTINCT (c.character,c.tool_side)) AS tools
        FROM game.inventory_discoveries d
        JOIN game.town_mission_catalog c ON c.source_key=d.source_key
          AND (c.item_key=d.item_key OR c.legacy_key=d.item_key)
        GROUP BY d.player_id
      )
      SELECT p.id AS player_id,m.id AS mission_id,m.target,m.bonus,
        LEAST(m.target,COALESCE(CASE m.metric
          WHEN 'total' THEN c.total WHEN 'dumpster' THEN c.dumpsters
          WHEN 'interior' THEN c.interiors WHEN 'exterior' THEN c.exteriors
          WHEN 'characters' THEN c.characters WHEN 'tools' THEN c.tools END,0))::integer AS progress
      FROM game.players p CROSS JOIN game.town_mission_definitions m
      LEFT JOIN counts c ON c.player_id=p.id`,
    sql`REVOKE ALL ON game.town_mission_progress FROM PUBLIC,loogans_game_app`,
    sql`GRANT SELECT ON game.town_mission_progress TO loogans_game_app`,
    sql`CREATE OR REPLACE FUNCTION game.award_inventory_points() RETURNS trigger
      LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
      BEGIN
        INSERT INTO game.points_ledger(player_id,event_type,event_key,points,earned_at)
        VALUES(NEW.player_id,'discovery',NEW.source_key,NEW.points_awarded,NEW.collected_at)
        ON CONFLICT(player_id,event_type,event_key) DO NOTHING;
        INSERT INTO game.points_ledger(player_id,event_type,event_key,points,earned_at,trigger_source_key)
        SELECT player_id,'mission',mission_id,bonus,NEW.collected_at,NEW.source_key
        FROM game.town_mission_progress
        WHERE player_id=NEW.player_id AND progress>=target
        ON CONFLICT(player_id,event_type,event_key) DO NOTHING;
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
    // Backfill qualifying missions for existing accounts. A unique ledger key
    // prevents repeated deployment or sign-in from paying a second bonus.
    sql`INSERT INTO game.points_ledger(player_id,event_type,event_key,points)
      SELECT player_id,'mission',mission_id,bonus FROM game.town_mission_progress
      WHERE progress>=target ON CONFLICT(player_id,event_type,event_key) DO NOTHING`
  ],{isolationLevel:"ReadCommitted"});
  console.log("Player profile, inventory, points and Town Discovery mission schema verified; qualifying awards credited.");
}catch{
  console.error("Player agreement migration failed. No credentials were logged.");
  process.exitCode=1;
}
