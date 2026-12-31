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
  }
  await sql`SELECT path, not_before FROM game.avatar_cleanup LIMIT 0`;
  await sql`SELECT target_id, reporter_id, reason, created_at FROM game.profile_reports LIMIT 0`;
  await sql`SELECT provider, provider_subject, player_id, email, email_verified_at FROM game.identities LIMIT 0`;
  console.log("Player database: restricted role, schema and required permissions verified (read-only).");
} catch {
  console.error("Player database: connection or permissions check failed. No credentials were logged.");
  process.exitCode = 1;
}
