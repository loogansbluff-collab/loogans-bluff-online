type Point={x:number;z:number};
const unit=(x:number,z:number)=>{const d=Math.hypot(x,z)||1;return {x:x/d,z:z/d};};
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z);

// Normalize both adjacent tangents before computing the miter. Remove tiny
// samples that would make the offset edges fold across one another at a turn.
export function footpathRibbon(points:readonly Point[],halfWidth:number){
  if(points.length<2)return [];
  const survey=[points[0]];
  for(const p of points.slice(1,-1))if(distance(p,survey[survey.length-1])>=halfWidth*1.55)survey.push(p);
  const end=points[points.length-1];
  if(survey.length>1&&distance(end,survey[survey.length-1])<halfWidth*.72)survey.pop();
  if(distance(end,survey[survey.length-1])>1e-5)survey.push(end);
  return survey.map((p,i)=>{
    const a=survey[Math.max(0,i-1)],b=survey[Math.min(survey.length-1,i+1)];
    const prev=i===0?unit(b.x-p.x,b.z-p.z):unit(p.x-a.x,p.z-a.z);
    const next=i===survey.length-1?prev:unit(b.x-p.x,b.z-p.z);
    const tangent=unit(prev.x+next.x,prev.z+next.z);
    const miter=halfWidth/Math.max(.6,tangent.x*next.x+tangent.z*next.z);
    const nx=-tangent.z*miter,nz=tangent.x*miter;
    return {left:{x:p.x+nx,z:p.z+nz},right:{x:p.x-nx,z:p.z-nz}};
  });
}
