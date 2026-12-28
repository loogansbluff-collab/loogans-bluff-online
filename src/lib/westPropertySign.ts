// Shared dimensions for every two-sided West Highway property sign.
// The post only enters the bottom edge of the board and is thinner than it,
// so the name remains unobstructed on both faces.
export const WEST_PROPERTY_SIGN = {
  width:2.56,height:1.20,depth:.12,centerY:1.58,
  postWidth:.16,postDepth:.085,postHeight:1.01,
  faceWidth:2.52,faceHeight:1.16,faceZ:.066,
  canvasWidth:640,canvasHeight:300,maxTextWidth:570,
} as const;

export function propertySignLayout(name:string,measure:(text:string,fontSize:number)=>number){
  const words=name.split(" ");
  const splits=words.slice(1).map((_,i)=>[words.slice(0,i+1).join(" "),words.slice(i+1).join(" ")]);
  for(let size=88;size>=34;size-=2){
    if(measure(name,size)<=WEST_PROPERTY_SIGN.maxTextWidth)return {size,lines:[name]};
    const fitting=splits.filter(lines=>lines.every(line=>measure(line,size)<=WEST_PROPERTY_SIGN.maxTextWidth));
    if(fitting.length){
      fitting.sort((a,b)=>Math.abs(measure(a[0],size)-measure(a[1],size))-Math.abs(measure(b[0],size)-measure(b[1],size)));
      return {size,lines:fitting[0]};
    }
  }
  // No unbounded text: scale even an unexpectedly long future name to fit.
  const size=Math.min(34,34*WEST_PROPERTY_SIGN.maxTextWidth/Math.max(1,measure(name,34)));
  return {size,lines:[name]};
}
