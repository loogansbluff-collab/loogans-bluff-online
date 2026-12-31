import { neon } from "@neondatabase/serverless";

const raw = process.env.PLAYER_DATABASE_URL;
if (!raw && process.argv.includes("--if-configured")) {
  console.log("Player database: not configured for this build; skipping live check.");
  process.exit(0);
}
try {
  const url = new URL(raw);
  if (!["postgresql:", "postgres:"].includes(url.protocol) ||
      url.username !== "loogans_game_app" || !url.password ||
      url.password === "YOUR_PASSWORD" || url.pathname !== "/neondb" ||
      url.searchParams.get("sslmode") !== "require") throw new Error();
  const sql = neon(raw);
  const [checks] = await sql`
    SELECT current_user='loogans_game_app' AS restricted_role,
           current_database()='neondb' AS correct_database,
           has_schema_privilege(current_user, 'game', 'USAGE') AS game_schema,
           (SELECT bool_and(has_table_privilege(current_user, tab, priv))
            FROM unnest(ARRAY['game.players','game.identities']) AS t(tab)
            CROSS JOIN unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE']) AS p(priv)) AS game_permissions
  `;
  if (!checks?.restricted_role || !checks?.correct_database ||
      !checks?.game_schema || !checks?.game_permissions) throw new Error();
  await sql`SELECT id, username, terms_version, privacy_version, policies_accepted_at, avatar_path, avatar_changed_at, avatar_pending_path, avatar_pending_until, bio, profile_visibility, banner_path, banner_changed_at, banner_pending_path, banner_pending_until, profile_shared_at, profile_hidden FROM game.players LIMIT 0`;
  if(process.env.VERCEL_ENV==="production")await sql`SELECT social_x, social_twitch, social_youtube FROM game.players LIMIT 0`;
  if(process.env.VERCEL_ENV==="production"){
    await sql`SELECT player_id,source_key,item_key,collected_at FROM game.inventory_discoveries LIMIT 0`;
    const [inventory]=await sql`SELECT (has_table_privilege(current_user,'game.inventory_discoveries','SELECT') AND has_table_privilege(current_user,'game.inventory_discoveries','INSERT')) AS permitted`;
    if(!inventory?.permitted)throw new Error();
    await sql`SELECT player_id,event_type,event_key,points,earned_at FROM game.points_ledger LIMIT 0`;
    const [points]=await sql`SELECT
      has_table_privilege(current_user,'game.points_ledger','SELECT') AS readable,
      NOT (has_table_privilege(current_user,'game.points_ledger','INSERT') OR
           has_table_privilege(current_user,'game.points_ledger','UPDATE') OR
           has_table_privilege(current_user,'game.points_ledger','DELETE')) AS protected,
      EXISTS(SELECT 1 FROM pg_trigger WHERE tgrelid='game.inventory_discoveries'::regclass
        AND tgname='award_inventory_points' AND tgenabled='O') AS trigger_ready,
      NOT EXISTS(SELECT 1 FROM game.inventory_discoveries d LEFT JOIN game.points_ledger l
        ON l.player_id=d.player_id AND l.event_type='discovery' AND l.event_key=d.source_key
        WHERE l.player_id IS NULL OR l.points<>d.points_awarded) AS credited,
      NOT EXISTS(SELECT 1 FROM game.points_ledger l LEFT JOIN game.inventory_discoveries d
        ON l.player_id=d.player_id AND l.event_key=d.source_key
        WHERE l.event_type='discovery' AND d.player_id IS NULL) AS no_orphans`;
    if(!points?.readable||!points?.protected||!points?.trigger_ready||!points?.credited||!points?.no_orphans)throw new Error();
    console.log("Player points ledger verified: protected, trigger active, all discoveries credited exactly once.");
    const [missions]=await sql`SELECT
      has_table_privilege(current_user,'game.town_mission_progress','SELECT') AS readable,
      NOT (has_table_privilege(current_user,'game.town_mission_catalog','INSERT,UPDATE,DELETE')
        OR has_table_privilege(current_user,'game.town_mission_definitions','INSERT,UPDATE,DELETE')) AS protected,
      NOT EXISTS(SELECT 1 FROM game.town_mission_progress m LEFT JOIN game.points_ledger l
        ON l.player_id=m.player_id AND l.event_type='mission' AND l.event_key=m.mission_id
        WHERE (m.progress>=m.target AND (l.player_id IS NULL OR l.points<>m.bonus))
          OR (m.progress<m.target AND l.player_id IS NOT NULL)) AS credited,
      NOT EXISTS(SELECT 1 FROM game.points_ledger l LEFT JOIN game.town_mission_progress m
        ON m.player_id=l.player_id AND m.mission_id=l.event_key
        WHERE l.event_type='mission' AND m.player_id IS NULL) AS no_orphans`;
    if(!missions?.readable||!missions?.protected||!missions?.credited||!missions?.no_orphans)throw new Error();
    console.log("Town Discovery missions verified: all eligible bonuses credited only once.");
  }
  await sql`SELECT path, not_before FROM game.avatar_cleanup LIMIT 0`;
  await sql`SELECT target_id, reporter_id, reason, created_at FROM game.profile_reports LIMIT 0`;
  await sql`SELECT provider, provider_subject, player_id, email, email_verified_at FROM game.identities LIMIT 0`;
  console.log("Player database: restricted role, schema and required permissions verified (read-only).");
} catch {
  console.error("Player database: connection or permissions check failed. No credentials were logged.");
  process.exitCode = 1;
}
