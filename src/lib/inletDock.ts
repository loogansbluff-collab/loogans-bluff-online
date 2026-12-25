// A small day-use pier on the sheltered west coast. No rental spawn here.
export const inletDock={x:-630,halfWidth:2.2,startZ:196,endZ:223,deckY:.61} as const;
export function inletDockSolid(x:number,z:number){
  const p=inletDock;
  return Math.abs(x-p.x)<p.halfWidth+.20&&z>=198-.2&&z<=p.endZ+.2;
}
