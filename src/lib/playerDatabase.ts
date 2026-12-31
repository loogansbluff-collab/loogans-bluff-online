import "server-only";
import { randomUUID } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { usernameError } from "@/lib/playerUsername";
import { validateProfileSettings, type ProfileVisibility } from "@/lib/playerProfileSettings";
import { TERMS_VERSION, PRIVACY_VERSION } from "@/lib/policyVersions";

// Deliberately never fall back to DATABASE_URL or POSTGRES_URL.
function playerSql() {
  const raw = process.env.PLAYER_DATABASE_URL;
  if (!raw) throw new Error("Player database not configured");
  let url: URL;
  try { url = new URL(raw); } catch { throw new Error("Invalid player database configuration"); }
  if (!["postgresql:", "postgres:"].includes(url.protocol) ||
      url.username !== "loogans_game_app" || !url.password ||
      url.password === "YOUR_PASSWORD" || url.pathname !== "/neondb" ||
      url.searchParams.get("sslmode") !== "require") {
    throw new Error("Invalid restricted player database configuration");
  }
  return neon(raw);
}

export async function findOrCreateGooglePlayer(subject: string, email: string, consent: {termsVersion:string; privacyVersion:string; acceptedAt:string;username?:string}) {
  if (!subject || !email) throw new Error("Missing verified Google identity");
  const sql = playerSql(), candidate = randomUUID();
  // One transaction and an identity-specific lock prevent duplicate players
  // when two callbacks for the same Google identity arrive concurrently.
  const results = await sql.transaction([
    sql`SELECT pg_advisory_xact_lock(hashtextextended(${"google:" + subject}, 0))`,
    sql`INSERT INTO game.players (id, terms_version, privacy_version, policies_accepted_at)
         SELECT ${candidate}::uuid, ${consent.termsVersion}, ${consent.privacyVersion}, ${consent.acceptedAt}::timestamptz WHERE NOT EXISTS (
           SELECT 1 FROM game.identities WHERE provider='google' AND provider_subject=${subject}
         )`,
    sql`INSERT INTO game.identities (provider, provider_subject, player_id, email, email_verified_at)
         SELECT 'google', ${subject}, id, ${email}, NOW() FROM game.players WHERE id=${candidate}::uuid`,
    sql`UPDATE game.identities SET email=${email}, email_verified_at=NOW()
         WHERE provider='google' AND provider_subject=${subject}`,
    sql`UPDATE game.players SET last_login_at=NOW(),
           policies_accepted_at=CASE WHEN terms_version IS DISTINCT FROM ${consent.termsVersion} OR privacy_version IS DISTINCT FROM ${consent.privacyVersion} OR policies_accepted_at IS NULL THEN ${consent.acceptedAt}::timestamptz ELSE policies_accepted_at END,
           terms_version=${consent.termsVersion}, privacy_version=${consent.privacyVersion}
         WHERE id=(SELECT player_id FROM game.identities WHERE provider='google' AND provider_subject=${subject})
         RETURNING id::text AS id`,
  ], {isolationLevel:"ReadCommitted"});
  const id = results[4]?.[0]?.id;
  if (typeof id !== "string") throw new Error("Player account unavailable");
  if (consent.username) await claimUsername(id, consent.username);
  return id;
}

const playerIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function playerExists(id: string) {
  if (!playerIdPattern.test(id)) return false;
  const sql = playerSql();
  const rows = await sql`SELECT 1 FROM game.players WHERE id=${id}::uuid`;
  return rows.length === 1;
}

export async function deletePlayer(id: string) {
  if (!playerIdPattern.test(id)) return false;
  const sql = playerSql();
  // Foreign key cascade removes that player's Google identity.
  const rows = await sql`WITH removed AS (
    DELETE FROM game.players WHERE id=${id}::uuid RETURNING id, avatar_path
  ), cleanup AS (
    INSERT INTO game.avatar_cleanup(path) SELECT avatar_path FROM removed WHERE avatar_path IS NOT NULL
    ON CONFLICT(path) DO UPDATE SET not_before=NOW()
  ) SELECT id FROM removed`;
  return rows.length === 1;
}

export async function getPlayerProfile(id: string) {
  if (!playerIdPattern.test(id)) return null;
  const sql = playerSql();
  const rows = await sql`SELECT id::text AS id, username, avatar_path IS NOT NULL AS "hasAvatar", bio, profile_visibility, to_char((avatar_changed_at+INTERVAL '24 hours') AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "nextAvatarChangeAt", created_at::text AS "createdAt",
    last_login_at::text AS "lastLoginAt",
    (terms_version=${TERMS_VERSION} AND privacy_version=${PRIVACY_VERSION} AND policies_accepted_at IS NOT NULL) AS "policiesCurrent"
    FROM game.players WHERE id=${id}::uuid`;
  const row=rows[0];
  return row ? {id:String(row.id),username:typeof row.username==="string"?row.username:null,createdAt:String(row.createdAt),lastLoginAt:String(row.lastLoginAt),policiesCurrent:row.policiesCurrent===true,hasAvatar:row.hasAvatar===true,nextAvatarChangeAt:typeof row.nextAvatarChangeAt==="string"?row.nextAvatarChangeAt:null,bio:typeof row.bio==="string"?row.bio:"",visibility:(row.profile_visibility==="public"?"public":"private") as ProfileVisibility} : null;
}

export async function googlePlayerExists(subject:string){
  const sql=playerSql();
  const rows=await sql`SELECT 1 FROM game.identities WHERE provider='google' AND provider_subject=${subject}`;
  return rows.length===1;
}
export async function signInExistingGooglePlayer(subject:string,email:string){
  const sql=playerSql();
  const results=await sql.transaction([
    sql`SELECT pg_advisory_xact_lock(hashtextextended(${"google:"+subject},0))`,
    sql`UPDATE game.identities SET email=${email}, email_verified_at=NOW() WHERE provider='google' AND provider_subject=${subject}`,
    sql`UPDATE game.players SET last_login_at=NOW() WHERE id=(SELECT player_id FROM game.identities WHERE provider='google' AND provider_subject=${subject}) RETURNING id::text AS id`
  ],{isolationLevel:"ReadCommitted"});
  const id=results[2]?.[0]?.id;
  return typeof id==="string"?id:null;
}
export async function usernameAvailable(name:string){
  if(usernameError(name))return false;
  const sql=playerSql();
  return (await sql`SELECT 1 FROM game.players WHERE lower(username)=lower(${name})`).length===0;
}
export async function claimUsername(id:string,name:string):Promise<"saved"|"taken"|"locked"|"invalid">{
  if(!playerIdPattern.test(id)||usernameError(name))return "invalid";
  const sql=playerSql();
  try{
    const rows=await sql`UPDATE game.players SET username=${name} WHERE id=${id}::uuid AND username IS NULL RETURNING username`;
    return rows.length===1?"saved":"locked";
  }catch(error){
    if(typeof error==="object"&&error!==null&&"code" in error&&error.code==="23505")return "taken";
    throw error;
  }
}
export async function acceptCurrentPolicies(id:string){
  if(!playerIdPattern.test(id))return false;
  const sql=playerSql();
  const rows=await sql`UPDATE game.players SET terms_version=${TERMS_VERSION},privacy_version=${PRIVACY_VERSION},policies_accepted_at=NOW()
    WHERE id=${id}::uuid AND (terms_version IS DISTINCT FROM ${TERMS_VERSION} OR privacy_version IS DISTINCT FROM ${PRIVACY_VERSION} OR policies_accepted_at IS NULL) RETURNING id`;
  return rows.length===1;
}

/** Avatar paths are generated on the server, never accepted from clients. */
export async function getAvatarPath(id:string):Promise<string|null>{
  if(!playerIdPattern.test(id))return null;
  const sql=playerSql();
  const [row]=await sql`SELECT avatar_path FROM game.players WHERE id=${id}::uuid`;
  return typeof row?.avatar_path==="string"?row.avatar_path:null;
}

// Reserve one upload at a time. A failed upload does not consume the 24-hour allowance.
export async function reserveAvatarUpload(id:string,path:string){
  const sql=playerSql();
  const rows=await sql`WITH reserved AS (
    UPDATE game.players SET avatar_pending_path=${path}, avatar_pending_until=NOW()+INTERVAL '2 minutes'
    WHERE id=${id}::uuid
      AND (avatar_changed_at IS NULL OR avatar_changed_at<=NOW()-INTERVAL '24 hours')
      AND (avatar_pending_until IS NULL OR avatar_pending_until<=NOW())
    RETURNING id
  ) INSERT INTO game.avatar_cleanup(path,not_before)
    SELECT ${path},NOW()+INTERVAL '15 minutes' FROM reserved RETURNING path`;
  return rows.length===1;
}

export async function releaseAvatarUpload(id:string,path:string){
  const sql=playerSql();
  await sql`UPDATE game.players SET avatar_pending_path=NULL,avatar_pending_until=NULL
    WHERE id=${id}::uuid AND avatar_pending_path=${path}`;
}

export async function replaceAvatarPath(id:string,path:string|null){
  const sql=playerSql();
  // A row lock serializes removal, replacement and account deletion. Removal
  // is allowed only after the 24-hour lock expires and never resets the last upload timestamp.
  const result=await sql.transaction([
    sql`SELECT id FROM game.players WHERE id=${id}::uuid FOR UPDATE`,
    sql`INSERT INTO game.avatar_cleanup(path) SELECT avatar_path FROM game.players
      WHERE id=${id}::uuid AND avatar_path IS NOT NULL
      AND ((${path}::text IS NULL AND (avatar_changed_at IS NULL OR avatar_changed_at<=NOW()-INTERVAL '24 hours')) OR (${path}::text IS NOT NULL AND avatar_pending_path=${path} AND avatar_pending_until>NOW()))
      ON CONFLICT(path) DO UPDATE SET not_before=NOW()`,
    sql`UPDATE game.players SET avatar_path=${path},
      avatar_changed_at=CASE WHEN ${path}::text IS NOT NULL THEN NOW() ELSE avatar_changed_at END,
      avatar_pending_path=NULL,avatar_pending_until=NULL
      WHERE id=${id}::uuid
      AND ((${path}::text IS NULL AND (avatar_changed_at IS NULL OR avatar_changed_at<=NOW()-INTERVAL '24 hours')) OR (${path}::text IS NOT NULL AND avatar_pending_path=${path} AND avatar_pending_until>NOW()))
      RETURNING to_char((avatar_changed_at+INTERVAL '24 hours') AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "nextChangeAt"`,
    sql`DELETE FROM game.avatar_cleanup WHERE path=${path} AND EXISTS
      (SELECT 1 FROM game.players WHERE id=${id}::uuid AND avatar_path=${path})`
  ],{isolationLevel:"ReadCommitted"});
  const row=result[2][0];
  return row?{nextChangeAt:typeof row.nextChangeAt==="string"?row.nextChangeAt:null}:null;
}

export async function expediteAvatarCleanup(path:string){
  const sql=playerSql();
  await sql`UPDATE game.avatar_cleanup SET not_before=NOW() WHERE path=${path}
    AND NOT EXISTS(SELECT 1 FROM game.players WHERE avatar_path=${path})`;
}

export async function pendingAvatarCleanup(){
  const sql=playerSql();
  const rows=await sql`SELECT path FROM game.avatar_cleanup c WHERE not_before<=NOW()
    AND NOT EXISTS(SELECT 1 FROM game.players p WHERE p.avatar_path=c.path)
    ORDER BY not_before LIMIT 20`;
  return rows.map(row=>String(row.path));
}
export async function finishAvatarCleanup(path:string){
  const sql=playerSql();
  await sql`DELETE FROM game.avatar_cleanup WHERE path=${path}`;
}

export async function updatePlayerProfileSettings(id:string, input:unknown){
  const settings=validateProfileSettings(input);
  if(!settings||!playerIdPattern.test(id))return null;
  const sql=playerSql();
  const [row]=await sql`UPDATE game.players SET bio=${settings.bio},profile_visibility=${settings.visibility}
    WHERE id=${id}::uuid AND username IS NOT NULL AND terms_version=${TERMS_VERSION}
      AND privacy_version=${PRIVACY_VERSION} AND policies_accepted_at IS NOT NULL
    RETURNING bio,profile_visibility`;
  return row?settings:null;
}
