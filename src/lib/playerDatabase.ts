import {westPropertyNames} from "@/data/westPropertyNames";
import "server-only";
import townChallenges from "@/data/townChallenges.json";
import caveChallenge from "@/data/goldCaveChallenge.json";
import {readTownChallengeProgress,readPublicGameStats,type TownChallengeProgress} from "@/lib/playerGameStats";
export type {TownChallengeProgress} from "@/lib/playerGameStats";
import { randomUUID } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { playerSignupsOpen } from "@/lib/playerSignupPolicy";
import { usernameError } from "@/lib/playerUsername";
import { validateProfileSettings, readSocialLinks, type ProfileVisibility } from "@/lib/playerProfileSettings";
import { inventoryDiscovery,inventoryItemByKey,pointsForRarity,INVENTORY_RATE_LIMIT,INVENTORY_RATE_WINDOW_SECONDS,type InventoryEntry } from "@/lib/playerInventory";
import {townData} from "@/data/town";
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
  // Also enforce at the write boundary in case another caller attempts signup.
  if (!playerSignupsOpen()) return signInExistingGooglePlayer(subject, email);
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
    DELETE FROM game.players WHERE id=${id}::uuid RETURNING id, avatar_path, banner_path
  ), cleanup AS (
    INSERT INTO game.avatar_cleanup(path) SELECT path FROM (SELECT avatar_path AS path FROM removed UNION SELECT banner_path AS path FROM removed) AS files WHERE path IS NOT NULL
    ON CONFLICT(path) DO UPDATE SET not_before=NOW()
  ) SELECT id FROM removed`;
  return rows.length === 1;
}

export async function getPlayerProfile(id: string) {
  if (!playerIdPattern.test(id)) return null;
  const sql = playerSql();
  const rows = await sql`SELECT id::text AS id, username, avatar_path IS NOT NULL AS "hasAvatar", bio, social_x, social_twitch, social_youtube, profile_visibility, profile_shared_at IS NOT NULL AS "shared", profile_hidden AS "hidden", banner_path IS NOT NULL AS "hasBanner", to_char((banner_changed_at+INTERVAL '24 hours') AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "nextBannerChangeAt", to_char((avatar_changed_at+INTERVAL '24 hours') AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "nextAvatarChangeAt", created_at::text AS "createdAt",
    last_login_at::text AS "lastLoginAt",
    (terms_version=${TERMS_VERSION} AND privacy_version=${PRIVACY_VERSION} AND policies_accepted_at IS NOT NULL) AS "policiesCurrent"
    FROM game.players WHERE id=${id}::uuid`;
  const row=rows[0];
  return row ? {id:String(row.id),username:typeof row.username==="string"?row.username:null,createdAt:String(row.createdAt),lastLoginAt:String(row.lastLoginAt),policiesCurrent:row.policiesCurrent===true,hasAvatar:row.hasAvatar===true,nextAvatarChangeAt:typeof row.nextAvatarChangeAt==="string"?row.nextAvatarChangeAt:null,bio:typeof row.bio==="string"?row.bio:"",socialLinks:readSocialLinks(row),visibility:(row.profile_visibility==="public"&&row.shared===true?"public":"private") as ProfileVisibility,profileHidden:row.hidden===true,hasBanner:row.hasBanner===true,nextBannerChangeAt:typeof row.nextBannerChangeAt==="string"?row.nextBannerChangeAt:null} : null;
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
    AND NOT EXISTS(SELECT 1 FROM game.players WHERE avatar_path=${path} OR banner_path=${path})`;
}

export async function pendingAvatarCleanup(){
  const sql=playerSql();
  const rows=await sql`SELECT path FROM game.avatar_cleanup c WHERE not_before<=NOW()
    AND NOT EXISTS(SELECT 1 FROM game.players p WHERE p.avatar_path=c.path OR p.banner_path=c.path)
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
  const [row]=await sql`UPDATE game.players SET bio=${settings.bio},social_x=COALESCE(${settings.socialLinks?.x??null},social_x),social_twitch=COALESCE(${settings.socialLinks?.twitch??null},social_twitch),social_youtube=COALESCE(${settings.socialLinks?.youtube??null},social_youtube),profile_visibility=${settings.visibility}, profile_shared_at=CASE WHEN ${settings.visibility}='public' THEN COALESCE(profile_shared_at,NOW()) ELSE NULL END
    WHERE id=${id}::uuid AND username IS NOT NULL AND terms_version=${TERMS_VERSION}
      AND privacy_version=${PRIVACY_VERSION} AND policies_accepted_at IS NOT NULL
    RETURNING bio,profile_visibility,social_x,social_twitch,social_youtube`;
  return row?{...settings,socialLinks:readSocialLinks(row)}:null;
}

export async function getBannerPath(id:string):Promise<string|null>{
  if(!playerIdPattern.test(id))return null;
  const sql=playerSql();
  const [row]=await sql`SELECT banner_path FROM game.players WHERE id=${id}::uuid`;
  return typeof row?.banner_path==="string"?row.banner_path:null;
}

// Reserve one upload at a time. A failed upload does not consume the 24-hour allowance.
export async function reserveBannerUpload(id:string,path:string){
  const sql=playerSql();
  const rows=await sql`WITH reserved AS (
    UPDATE game.players SET banner_pending_path=${path}, banner_pending_until=NOW()+INTERVAL '2 minutes'
    WHERE id=${id}::uuid
      AND (banner_changed_at IS NULL OR banner_changed_at<=NOW()-INTERVAL '24 hours')
      AND (banner_pending_until IS NULL OR banner_pending_until<=NOW())
    RETURNING id
  ) INSERT INTO game.avatar_cleanup(path,not_before)
    SELECT ${path},NOW()+INTERVAL '15 minutes' FROM reserved RETURNING path`;
  return rows.length===1;
}

export async function releaseBannerUpload(id:string,path:string){
  const sql=playerSql();
  await sql`UPDATE game.players SET banner_pending_path=NULL,banner_pending_until=NULL
    WHERE id=${id}::uuid AND banner_pending_path=${path}`;
}

export async function replaceBannerPath(id:string,path:string|null){
  const sql=playerSql();
  // A row lock serializes removal, replacement and account deletion. Removal
  // is allowed only after the 24-hour lock expires and never resets the last upload timestamp.
  const result=await sql.transaction([
    sql`SELECT id FROM game.players WHERE id=${id}::uuid FOR UPDATE`,
    sql`INSERT INTO game.avatar_cleanup(path) SELECT banner_path FROM game.players
      WHERE id=${id}::uuid AND banner_path IS NOT NULL
      AND ((${path}::text IS NULL AND (banner_changed_at IS NULL OR banner_changed_at<=NOW()-INTERVAL '24 hours')) OR (${path}::text IS NOT NULL AND banner_pending_path=${path} AND banner_pending_until>NOW()))
      ON CONFLICT(path) DO UPDATE SET not_before=NOW()`,
    sql`UPDATE game.players SET banner_path=${path},
      banner_changed_at=CASE WHEN ${path}::text IS NOT NULL THEN NOW() ELSE banner_changed_at END,
      banner_pending_path=NULL,banner_pending_until=NULL
      WHERE id=${id}::uuid
      AND ((${path}::text IS NULL AND (banner_changed_at IS NULL OR banner_changed_at<=NOW()-INTERVAL '24 hours')) OR (${path}::text IS NOT NULL AND banner_pending_path=${path} AND banner_pending_until>NOW()))
      RETURNING to_char((banner_changed_at+INTERVAL '24 hours') AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "nextChangeAt"`,
    sql`DELETE FROM game.avatar_cleanup WHERE path=${path} AND EXISTS
      (SELECT 1 FROM game.players WHERE id=${id}::uuid AND banner_path=${path})`
  ],{isolationLevel:"ReadCommitted"});
  const row=result[2][0];
  return row?{nextChangeAt:typeof row.nextChangeAt==="string"?row.nextChangeAt:null}:null;
}


const validPublicName=(value:string)=>/^[A-Za-z0-9_]{3,20}$/.test(value);
export async function getPublicProfile(username:string){
  if(!validPublicName(username))return null;
  const sql=playerSql();
  // Read the profile and its aggregates in the same statement. The public
  // visibility gate also protects progress; no private inventory rows leave SQL.
  const [row]=await sql`SELECT p.username,p.bio,p.social_x,p.social_twitch,p.social_youtube,p.created_at::text AS "createdAt",
    p.avatar_path IS NOT NULL AS "hasAvatar",p.banner_path IS NOT NULL AS "hasBanner",
    (SELECT COALESCE(SUM(l.points),0) FROM game.points_ledger l WHERE l.player_id=p.id) AS points,
    (SELECT COUNT(*) FROM game.inventory_discoveries d WHERE d.player_id=p.id) AS discoveries,
    (SELECT COALESCE(jsonb_agg(jsonb_build_object('challenge_id',c.challenge_id,'progress',c.progress,'target',c.target,'completedAt',b.earned_at::text)),'[]'::jsonb)
      FROM game.collection_challenge_progress c LEFT JOIN game.challenge_badges b
        ON b.player_id=c.player_id AND b.challenge_id=c.challenge_id WHERE c.player_id=p.id) AS challenges
    FROM game.players p WHERE lower(p.username)=lower(${username})
      AND p.profile_visibility='public' AND p.profile_shared_at IS NOT NULL AND NOT p.profile_hidden
      AND p.terms_version=${TERMS_VERSION} AND p.privacy_version=${PRIVACY_VERSION} AND p.policies_accepted_at IS NOT NULL`;
  return row?{username:String(row.username),bio:String(row.bio),socialLinks:readSocialLinks(row),createdAt:String(row.createdAt),hasAvatar:row.hasAvatar===true,hasBanner:row.hasBanner===true,stats:readPublicGameStats(row)}:null;
}
export async function getPublicProfileImage(username:string,kind:"avatar"|"banner"){
  if(!validPublicName(username))return null;
  const sql=playerSql();
  const [row]=await sql`SELECT CASE WHEN ${kind}='avatar' THEN avatar_path ELSE banner_path END AS path
    FROM game.players WHERE lower(username)=lower(${username})
      AND profile_visibility='public' AND profile_shared_at IS NOT NULL AND NOT profile_hidden
      AND terms_version=${TERMS_VERSION} AND privacy_version=${PRIVACY_VERSION} AND policies_accepted_at IS NOT NULL`;
  return typeof row?.path==="string"?row.path:null;
}
export async function reportPlayerProfile(reporter:string,username:string,reason:string){
  if(!playerIdPattern.test(reporter)||!validPublicName(username)||!["inappropriate_image","inappropriate_bio","impersonation","other"].includes(reason))return false;
  const sql=playerSql();
  const results=await sql.transaction([
    sql`SELECT pg_advisory_xact_lock(hashtextextended(${"report:"+reporter},0))`,
    sql`INSERT INTO game.profile_reports(target_id,reporter_id,reason)
      SELECT id,${reporter}::uuid,${reason} FROM game.players WHERE lower(username)=lower(${username})
        AND id<>${reporter}::uuid AND profile_visibility='public' AND profile_shared_at IS NOT NULL AND NOT profile_hidden
        AND terms_version=${TERMS_VERSION} AND privacy_version=${PRIVACY_VERSION} AND policies_accepted_at IS NOT NULL
        AND (SELECT count(*) FROM game.profile_reports WHERE reporter_id=${reporter}::uuid AND created_at>NOW()-INTERVAL '24 hours')<10
      ON CONFLICT(target_id,reporter_id) DO NOTHING RETURNING target_id`
  ],{isolationLevel:"ReadCommitted"});
  return results[1].length===1;
}

export async function getPlayerInventory(id:string):Promise<InventoryEntry[]>{
  if(!playerIdPattern.test(id))return [];
  const sql=playerSql();
  const rows=await sql`SELECT d.item_key,d.source_key,d.collected_at::text AS "collectedAt",l.points AS "pointsAwarded"
    FROM game.inventory_discoveries d JOIN game.points_ledger l
      ON l.player_id=d.player_id AND l.event_type='discovery' AND l.event_key=d.source_key
    WHERE d.player_id=${id}::uuid ORDER BY d.collected_at DESC,d.source_key ASC`;
  return rows.flatMap(row=>{
    const item=inventoryDiscovery(row.item_key,row.source_key);
    if(!item)return [];
    const building=townData.buildings.find(b=>b.id===item.buildingId);
    return [{
      key:item.key,name:item.name,category:item.category,rarity:item.rarity,
      location:item.kind==="residential"?"West Highway — Property "+String(item.lot).padStart(3,"0")+" — "+(westPropertyNames[item.lot-1]??"Residence")+" — Interior"
        :item.kind==="fuelShop"?"West Highway — "+item.stationName+" — Interior"
        :item.kind==="cave"?"Gold Rush Trail — Cave "+String(item.caveNumber).padStart(3,"0")
        :item.kind==="interior"
        ?"Town — "+(building?.name??item.buildingId)+" — Interior"+(item.roomId.includes("/")?(item.roomId.endsWith("/6")?" — Office":" — Room "+item.roomId.split("/")[1]):"")
        :item.kind==="exterior"?"Town — "+(building?.name??item.buildingId)+" — Exterior"
        :"Town — "+(building?.name??item.buildingId)+" — Dumpster",
      quantity:1,collectedAt:String(row.collectedAt),pointsAwarded:Number(row.pointsAwarded)
    }];
  });
}
export async function getPlayerPoints(id:string):Promise<number>{
  if(!playerIdPattern.test(id))throw new Error("Invalid player");
  const sql=playerSql();
  const [row]=await sql`SELECT COALESCE(SUM(points),0) AS total FROM game.points_ledger WHERE player_id=${id}::uuid`;
  const total=Number(row?.total);
  if(!Number.isSafeInteger(total)||total<0)throw new Error("Invalid points balance");
  return total;
}
export async function getTownChallenges(id:string):Promise<TownChallengeProgress[]>{
  if(!playerIdPattern.test(id))throw new Error("Invalid player");
  const sql=playerSql();
  const rows=await sql`SELECT c.challenge_id,c.progress,c.target,b.earned_at::text AS "completedAt"
    FROM game.collection_challenge_progress c LEFT JOIN game.challenge_badges b
      ON b.player_id=c.player_id AND b.challenge_id=c.challenge_id
    WHERE c.player_id=${id}::uuid`;
  return readTownChallengeProgress(rows);
}
export async function getNewChallengeBadges(id:string,source:string):Promise<{name:string}[]>{
  if(!playerIdPattern.test(id))throw new Error("Invalid player");
  const sql=playerSql();
  const rows=await sql`SELECT challenge_id FROM game.challenge_badges
    WHERE player_id=${id}::uuid AND trigger_source_key=${source}`;
  return rows.flatMap(row=>{
    const def=[...townChallenges,caveChallenge].find(c=>c.id===row.challenge_id);
    return def?[{name:def.name}]:[];
  });
}
export async function collectInventoryItem(id:string,key:string):Promise<"collected"|"already"|"rate-limited"|"unavailable">{
  const item=inventoryItemByKey(key);
  if(!playerIdPattern.test(id)||!item?.enabled)return "unavailable";
  const sql=playerSql();
  // Serialize claims for this account across devices and concurrent requests.
  const result=await sql.transaction([
    sql`SELECT pg_advisory_xact_lock(hashtextextended(${"inventory:"+id},0))`,
    sql`INSERT INTO game.inventory_discoveries(player_id,source_key,item_key,points_awarded)
      SELECT id,${item.source},${item.key},${pointsForRarity(item.rarity)} FROM game.players WHERE id=${id}::uuid AND username IS NOT NULL
        AND terms_version=${TERMS_VERSION} AND privacy_version=${PRIVACY_VERSION} AND policies_accepted_at IS NOT NULL
        AND (SELECT count(*) FROM game.inventory_discoveries WHERE player_id=${id}::uuid AND collected_at>NOW()-make_interval(secs=>${INVENTORY_RATE_WINDOW_SECONDS}::double precision))<${INVENTORY_RATE_LIMIT}
      ON CONFLICT(player_id,source_key) DO NOTHING RETURNING item_key`,
    sql`SELECT EXISTS(SELECT 1 FROM game.inventory_discoveries WHERE player_id=${id}::uuid AND source_key=${item.source}) AS claimed,
      EXISTS(SELECT 1 FROM game.players WHERE id=${id}::uuid AND username IS NOT NULL AND terms_version=${TERMS_VERSION} AND privacy_version=${PRIVACY_VERSION} AND policies_accepted_at IS NOT NULL) AS eligible`
  ],{isolationLevel:"ReadCommitted"});
  if(result[1].length)return "collected";
  if(result[2][0]?.claimed)return "already";
  return result[2][0]?.eligible?"rate-limited":"unavailable";
}
