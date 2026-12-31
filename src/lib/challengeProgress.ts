// Keep the displayed percentage below 100 until every required item is saved.
export function challengeProgress(progress:number,target:number){
  const percent=Math.floor(progress*100/target);
  const color=progress===target?"#22c55e":percent<25?"#9f414c":percent<50?"#d97706":"#3b82f6";
  return {percent,color};
}
