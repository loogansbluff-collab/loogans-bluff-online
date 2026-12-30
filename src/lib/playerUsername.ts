export const USERNAME_NOTE="Choose carefully! Your username cannot be changed once your account is activated, so make sure you like it.";
export function usernameError(value:unknown):string|null{
  if(typeof value!=="string"||!/^[A-Za-z0-9_]{3,20}$/.test(value))return "Use 3–20 letters, numbers or underscores.";
  const n=value.toLowerCase(), compact=n.replace(/_/g,"");
  const reserved=/^(admin(istrator)?|moderator|mod|staff|support|system|official|looganstv|loogansboss|jagex|google|guest|unknown)\d*$/;
  if(reserved.test(compact)||/fuck|shit|cunt|nigg|bitch|naz[i1]/.test(compact))return "Please choose a different username.";
  return null;
}
