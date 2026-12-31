import assert from "node:assert/strict";
import {validateProfileSettings,BIO_LIMIT,normalizeSocialLink,readSocialLinks} from "../src/lib/playerProfileSettings.ts";
assert.deepEqual(validateProfileSettings({bio:"  Hello!  ",visibility:"private"}),{bio:"Hello!",visibility:"private"});
assert.deepEqual(validateProfileSettings({bio:"",visibility:"public"}),{bio:"",visibility:"public"});
assert.ok(validateProfileSettings({bio:"x".repeat(BIO_LIMIT),visibility:"private"}));
for(const value of [null,{}, {bio:"x".repeat(BIO_LIMIT+1),visibility:"public"},{bio:"Hi",visibility:"friends"},{bio:"Hi\u0000",visibility:"private"},{bio:42,visibility:"private"}])assert.equal(validateProfileSettings(value),null);
console.log("Profile settings validation passed.");

assert.equal(normalizeSocialLink("x","https://twitter.com/LoogansTV?s=20"),"https://x.com/LoogansTV");
assert.equal(normalizeSocialLink("twitch"," https://twitch.tv/loogans_tv/ "),"https://www.twitch.tv/loogans_tv");
assert.equal(normalizeSocialLink("youtube","https://www.youtube.com/@LoogansTV"),"https://www.youtube.com/@LoogansTV");
assert.equal(normalizeSocialLink("youtube","https://www.youtube.com/channel/UC"+"a".repeat(22)),"https://www.youtube.com/channel/UC"+"a".repeat(22));
for(const [platform,url] of [["x","https://x.com.evil.net/user"],["x","https://evil.net@x.com/user"],["x","https://x.com/intent"],["x","https://x.com/user/status/123"],["twitch","https://twitch.tv/directory"],["twitch","https://twitch.tv/user/clip/test"],["youtube","https://youtube.com/redirect?q=https://bad.example"],["youtube","https://youtu.be/Example"],["youtube","javascript:alert(1)"],["youtube","http://youtube.com/@user"],["x","https://x.com:123/user"],["x","https://x.com\\@evil.net/user"],["x","https://x.com/%2Fuser"]])assert.equal(normalizeSocialLink(platform,url),null,url);
assert.equal(normalizeSocialLink("x",""),"");
const valid={x:"https://x.com/LoogansTV",twitch:"",youtube:"https://www.youtube.com/@LoogansTV"};
assert.deepEqual(validateProfileSettings({bio:"",visibility:"public",socialLinks:valid}),{bio:"",visibility:"public",socialLinks:valid});
assert.equal(validateProfileSettings({bio:"",visibility:"public",socialLinks:{...valid,website:"https://example.com"}}),null);
assert.equal(validateProfileSettings({bio:"",visibility:"public",socialLinks:{...valid,x:"https://example.com"}}),null);
assert.deepEqual(readSocialLinks({social_x:"https://evil.example",social_twitch:"",social_youtube:valid.youtube}),{x:"",twitch:"",youtube:valid.youtube});
console.log("Social link validation passed.");

for(const [platform,expected] of [["x","https://x.com/LoogansTV"],["twitch","https://www.twitch.tv/LoogansTV"],["youtube","https://www.youtube.com/@LoogansTV"]]){
  assert.equal(normalizeSocialLink(platform," @LoogansTV "),expected);
  assert.equal(normalizeSocialLink(platform,expected),expected);
  for(const bad of ["@","@bad/user","@user?redirect=evil","@@user","@user@example.com","@user name","https://example.com/profile"])assert.equal(normalizeSocialLink(platform,bad),null);
}
assert.equal(normalizeSocialLink("x","@intent"),null);
assert.equal(normalizeSocialLink("twitch","@redirect"),null);
assert.equal(normalizeSocialLink("x","@bad.name"),null);
assert.deepEqual(validateProfileSettings({bio:"",visibility:"public",socialLinks:{x:"@LoogansTV",twitch:"",youtube:"@LoogansTV"}}),{bio:"",visibility:"public",socialLinks:valid});
console.log("Handle expansion tests passed.");
