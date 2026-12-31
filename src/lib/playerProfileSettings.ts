export const BIO_LIMIT=250;
export const SOCIAL_PLATFORMS=[
  {key:"x",label:"X",placeholder:"@yourname or full URL"},
  {key:"twitch",label:"Twitch",placeholder:"@yourname or full URL"},
  {key:"youtube",label:"YouTube",placeholder:"@yourname or full URL"}
] as const;
export type SocialPlatform=typeof SOCIAL_PLATFORMS[number]["key"];
export type SocialLinks=Record<SocialPlatform,string>;
export const EMPTY_SOCIAL_LINKS:SocialLinks={x:"",twitch:"",youtube:""};
export type ProfileVisibility="private"|"public";
export type PlayerProfileSettings={bio:string;visibility:ProfileVisibility;socialLinks?:SocialLinks};

// Only canonical HTTPS profile/channel URLs are saved; never arbitrary sites,
// redirect endpoints, post/video URLs, credentials, or URL query parameters.
export function normalizeSocialLink(platform:SocialPlatform,input:unknown):string|null{
  if(typeof input!=="string"||input.length>300)return null;
  let value=input.trim();
  if(!value)return "";
  // Expand explicit @handles, then apply the exact same URL validation.
  if(/^@[A-Za-z0-9_.-]{1,100}$/.test(value)){
    value=platform==="x"?"https://x.com/"+value.slice(1):platform==="twitch"?"https://www.twitch.tv/"+value.slice(1):"https://www.youtube.com/"+value;
  }
  if(!/^https:\/\//i.test(value)||/[\\\s\u0000-\u001f\u007f]/.test(value))return null;
  let url:URL;try{url=new URL(value);}catch{return null;}
  if(url.protocol!=="https:"||url.username||url.password||url.port)return null;
  const host=url.hostname.toLowerCase();
  const path=url.pathname.replace(/\/$/,"");
  if(platform==="x"){
    if(!["x.com","www.x.com","twitter.com","www.twitter.com"].includes(host))return null;
    if(!/^\/[A-Za-z0-9_]{1,15}$/.test(path)||/^\/(home|explore|search|intent|share|i|login|logout|signup|settings|messages|notifications|compose|oauth|privacy|tos|about|help|download|account)$/i.test(path))return null;
    return "https://x.com"+path;
  }
  if(platform==="twitch"){
    if(!["twitch.tv","www.twitch.tv"].includes(host)||!/^\/[A-Za-z0-9_]{1,25}$/.test(path)||/^\/(directory|downloads|login|signup|settings|search|videos|subscriptions|inventory|wallet|drops|turbo|jobs|p|oauth|redirect)$/i.test(path))return null;
    return "https://www.twitch.tv"+path;
  }
  if(!["youtube.com","www.youtube.com","m.youtube.com"].includes(host))return null;
  if(!/^\/(?:@[A-Za-z0-9_.-]{1,100}|channel\/UC[A-Za-z0-9_-]{22}|(?:c|user)\/[A-Za-z0-9_.-]{1,100})$/.test(path)||/\/(?:\.|\.\.)$/.test(path))return null;
  return "https://www.youtube.com"+path;
}
export function readSocialLinks(input:Record<string,unknown>):SocialLinks{
  return {x:normalizeSocialLink("x",input.social_x)??"",twitch:normalizeSocialLink("twitch",input.social_twitch)??"",youtube:normalizeSocialLink("youtube",input.social_youtube)??""};
}
export function validateProfileSettings(input:unknown):PlayerProfileSettings|null{
  if(!input||typeof input!=="object")return null;
  const {bio,visibility,socialLinks}=input as Record<string,unknown>;
  if(typeof bio!=="string"||bio.length>BIO_LIMIT||/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(bio))return null;
  if(visibility!=="private"&&visibility!=="public")return null;
  if(socialLinks===undefined)return {bio:bio.trim(),visibility};
  if(!socialLinks||typeof socialLinks!=="object"||Array.isArray(socialLinks))return null;
  const raw=socialLinks as Record<string,unknown>;
  if(Object.keys(raw).some(key=>!SOCIAL_PLATFORMS.some(platform=>platform.key===key)))return null;
  const x=normalizeSocialLink("x",raw.x),twitch=normalizeSocialLink("twitch",raw.twitch),youtube=normalizeSocialLink("youtube",raw.youtube);
  if(x===null||twitch===null||youtube===null)return null;
  return {bio:bio.trim(),visibility,socialLinks:{x,twitch,youtube}};
}
