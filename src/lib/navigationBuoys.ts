import { BOAT_BOUNDS } from "./ocean";

export type NavigationBuoy={x:number;z:number;kind:"perimeter"|"marina";orange:boolean;phase:number;yaw:number};

// The limit is derived directly from boatNavigation's existing world bounds.
// Inset only enough to leave a visible marker just inside the playable sea.
// Equal spacing at each side keeps all four corners clearly connected.
export function navigationBuoys():NavigationBuoy[]{
  const b=BOAT_BOUNDS,west=b.west+6,east=b.east-6,north=b.north+2.5,south=b.south-6;
  const result:NavigationBuoy[]=[];
  const add=(x:number,z:number,kind:NavigationBuoy["kind"],orange:boolean)=>{
    const i=result.length;
    result.push({x,z,kind,orange,phase:i*2.39996,yaw:Math.PI/4+(i%4)*Math.PI/2});
  };
  const corners=[[west,north],[east,north],[east,south],[west,south],[west,north]];
  // ~42m between buoys; readable at the speedboat's eye level without
  // overwhelming the ocean with constant markers or adding a HUD.
  for(let k=0;k<4;k++){
    const a=corners[k],c=corners[k+1],count=Math.ceil(Math.hypot(c[0]-a[0],c[1]-a[1])/42);
    for(let i=0;i<count;i++){
      const t=i/count;
      add(a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t,"perimeter",result.length%2===1);
    }
  }
  // A distinct double-marker channel runs from open water back to the
  // marina. Alternating red/orange pairs are visible from either direction,
  // unlike an ordinary perimeter-only loop which gives no indication of home.
  const junctionZ=260;
  for(let x=365;x<east-14;x+=38){
    add(x,junctionZ-8,"marina",false);add(x,junctionZ+8,"marina",true);
  }
  add(east-5,junctionZ-8,"marina",false);add(east-5,junctionZ+8,"marina",true);
  // Entry funnel in the clear water south of the pier.
  add(350,251,"marina",false);add(313,251,"marina",true);
  return result;
}
export const oceanNavigationBuoys=navigationBuoys();
