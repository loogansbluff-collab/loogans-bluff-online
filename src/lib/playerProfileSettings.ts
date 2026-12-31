export const BIO_LIMIT=250;
export type ProfileVisibility="private"|"public";
export type PlayerProfileSettings={bio:string;visibility:ProfileVisibility};
export function validateProfileSettings(input:unknown):PlayerProfileSettings|null{
  if(!input||typeof input!=="object")return null;
  const {bio,visibility}=input as Record<string,unknown>;
  if(typeof bio!=="string"||bio.length>BIO_LIMIT||/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(bio))return null;
  if(visibility!=="private"&&visibility!=="public")return null;
  return {bio:bio.trim(),visibility};
}
