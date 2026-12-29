// Place the bottom of the bubble just above the world-space head. Clamp
// the entire bubble to the viewport, even if the player tilts the camera.
export function forestSpeechPosition(nx:number,ny:number,behind:boolean,width:number,height:number,bubbleWidth:number,bubbleHeight:number){
  const margin=12, gap=9;
  const minX=margin+bubbleWidth/2,maxX=Math.max(minX,width-margin-bubbleWidth/2);
  const minY=margin+bubbleHeight+gap,maxY=Math.max(minY,height-margin);
  const x=behind||!Number.isFinite(nx)?width/2:(nx+1)*width/2;
  const y=behind||!Number.isFinite(ny)?minY:(1-ny)*height/2;
  return {x:Math.min(maxX,Math.max(minX,x)),y:Math.min(maxY,Math.max(minY,y))};
}
