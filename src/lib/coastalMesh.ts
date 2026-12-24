// Intersect each terrain triangle with a slightly raised shoreline plane.
// This eliminates the submerged skirts instead of relying on render order
// or depth bias between enormous almost-coplanar land and water polygons.
export function clipRaisedTriangles(positions:number[],colors:number[],indices:number[],floor:number){
  const out:number[]=[];
  const intersect=(a:number,b:number)=>{
    const i=a*3,j=b*3,t=(floor-positions[i+1])/(positions[j+1]-positions[i+1]),n=positions.length/3;
    positions.push(positions[i]+(positions[j]-positions[i])*t,floor,positions[i+2]+(positions[j+2]-positions[i+2])*t);
    colors.push(colors[i]+(colors[j]-colors[i])*t,colors[i+1]+(colors[j+1]-colors[i+1])*t,colors[i+2]+(colors[j+2]-colors[i+2])*t);
    return n;
  };
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2],triangle=[a,b,c];
    if(triangle.every(n=>positions[n*3+1]>=floor)){out.push(a,b,c);continue;}
    if(triangle.every(n=>positions[n*3+1]<floor))continue;
    const polygon:number[]=[];
    triangle.forEach((n,k)=>{
      const next=triangle[(k+1)%3],above=positions[n*3+1]>=floor,other=positions[next*3+1]>=floor;
      if(above)polygon.push(n);
      if(above!==other)polygon.push(intersect(n,next));
    });
    for(let k=1;k+1<polygon.length;k++)out.push(polygon[0],polygon[k],polygon[k+1]);
  }
  return out;
}
