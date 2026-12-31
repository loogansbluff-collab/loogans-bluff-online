// Round to one decimal while reserving 100% for genuine completion.
export function challengeProgress(progress:number,target:number){
  const ratio=progress/target;
  const percent=progress===target?100:Math.min(99.9,Math.round(ratio*1000)/10);
  const color=progress===target?"#22c55e":ratio<0.25?"#9f414c":ratio<0.5?"#d97706":"#3b82f6";
  return {percent,color};
}
