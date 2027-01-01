import {BoxGeometry,BufferGeometry,Color,CylinderGeometry,Float32BufferAttribute,IcosahedronGeometry,TorusGeometry,Vector3} from "three";

// Original low-poly inert discovery props, built into one coloured mesh each.
// Dimensions are normalized to fit the small chamber and inventory thumbnail.
export function buildCaveModel(model:number){
  const pos:number[]=[],colors:number[]=[];
  const steel=0x9ba5a5,iron=0x444849,wood=0x855333,leather=0x8e5b39,brass=0xc8a65c,black=0x282e30,cloth=0x557052,red=0xa13e32,paper=0xcfbd90,glass=0x76b4c4;
  function add(g:BufferGeometry,c:number,x:number,y:number,z:number,rz=0,rx=0){
    g.rotateX(rx);g.rotateZ(rz);g.translate(x,y,z);
    const a=g.attributes.position,rgb=new Color(c);
    for(let i=0;i<(g.index?.count??a.count);i++){const j=g.index?g.index.getX(i):i;pos.push(a.getX(j),a.getY(j),a.getZ(j));colors.push(rgb.r,rgb.g,rgb.b);}
    g.dispose();
  }
  const box=(c:number,x:number,y:number,z:number,w:number,h:number,d:number,a=0)=>add(new BoxGeometry(w,h,d),c,x,y,z,a);
  const tube=(c:number,x:number,y:number,z:number,r:number,h:number,rz=0,rx=0,top=r)=>add(new CylinderGeometry(top,r,h,12),c,x,y,z,rz,rx);
  const rock=(c:number,x:number,y:number,z:number,w:number,h:number,d:number,a=0)=>add(new IcosahedronGeometry(1,1).scale(w,h,d),c,x,y,z,a);
  const ring=(c:number,x:number,y:number,z:number,r:number,t:number,flat=false)=>add(new TorusGeometry(r,t,8,24),c,x,y,z,0,flat?Math.PI/2:0);
  const rod=(c:number,a:number[],b:number[],r:number)=>{const dx=b[0]-a[0],dy=b[1]-a[1];tube(c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,Math.hypot(dx,dy),-Math.atan2(dx,dy));};
  const handle=(h=74)=>tube(wood,0,h/2,0,4,h);
  const caseBox=(c:number,w=68,h=35,d=40)=>{box(c,0,h/2,0,w,h,d);box(iron,0,h,0,w+2,4,d+2);box(steel,0,h*.6,d/2+1,10,8,3);ring(iron,0,h+7,0,7,2);};
  const dial=(c:number,r=18,y=22)=>{tube(c,0,y,0,r,8,0,Math.PI/2);tube(paper,0,y,5,r*.82,2,0,Math.PI/2);box(black,0,y+3,7,2,r*.7,2,-.6);};
  const optics=(n:number)=>{for(let i=0;i<n;i++){const x=(i-(n-1)/2)*25;tube(black,x,18,0,12,55,0,Math.PI/2);tube(steel,x,18,27,14,7,0,Math.PI/2);tube(glass,x,18,32,10,2,0,Math.PI/2);}if(n===2)box(iron,0,18,0,20,10,18);};
  const device=(c:number,w=30,h=56)=>{box(c,0,h/2,0,w,h,15);box(glass,0,h*.68,8,w*.74,h*.32,2);for(let i=0;i<3;i++)box(black,(i-1)*w*.23,h*.24,9,w*.13,5,2);};
  const spool=(c:number)=>{tube(c,0,22,0,16,30,0,Math.PI/2);for(const z of [-16,16])tube(iron,0,22,z,23,5,0,Math.PI/2);for(let z=-10;z<=10;z+=4)ring(c,0,22,z,17,2);};
  const lantern=(c:number)=>{tube(c,0,6,0,18,12);tube(glass,0,27,0,12,32);tube(c,0,47,0,18,10);for(const x of [-13,13])box(iron,x,27,0,3,32,3);ring(iron,0,55,0,13,2);};
  const feather=(c:number)=>{rod(paper,[0,0,0],[0,68,0],1.5);for(let i=0;i<8;i++){const y=9+i*7,w=13*Math.sin((i+1)*Math.PI/10);for(const s of [-1,1])box(i%3===0?paper:c,s*w/2,y,0,w,8,2,s*.45);}};
  const book=(c:number,w=38,h=48)=>{box(c,0,h/2,0,w,h,8);box(paper,0,h/2,-1,w-4,h-4,8);box(c,0,h/2,5,w,h,2);box(brass,0,h*.65,7,w*.64,4,1);};
  switch(model){
    case 0: ring(iron,0,10,0,26,4,true);box(steel,0,8,0,42,5,12);for(const x of [-1,1])box(steel,x*22,12,0,5,10,24);break;
    case 1:case 2:case 3:case 4:case 7:case 13:handle(model===3?42:74);box(model===4?iron:steel,model===1||model===3?9:0,model===3?44:76,0,model===2?30:model===4?35:25,model===1?21:14,12);if(model===1||model===3)box(steel,24,model===3?44:76,0,11,25,5);break;
    case 5:case 6:handle();rod(steel,[-29,65,0],[0,79,0],5);rod(steel,[0,79,0],[26,66,0],5);break;
    case 8:tube(iron,0,8,0,24,10);ring(steel,0,14,0,23,2,true);box(iron,37,11,0,30,5,7);break;
    case 9:rock(iron,0,24,0,22,23,22);tube(steel,0,45,0,14,6);ring(iron,0,44,0,25,2);rod(steel,[15,25,0],[35,38,0],5);break;
    case 10:box(steel,0,15,0,18,30,8,.3);break;
    case 11:for(let i=0;i<13;i++){const a=i/12*Math.PI*1.55;rock(iron,Math.cos(a)*22,24+Math.sin(a)*22,0,5,5,4);}break;
    case 12:for(let i=0;i<4;i++){tube(steel,(i-1.5)*10,24,0,2.5,48,0,0,.2);box(iron,(i-1.5)*10+4,46,0,10,4,5);}break;
    case 14:box(wood,-26,30,0,18,25,10);box(steel,8,30,0,54,16,3,-.22);for(let i=0;i<9;i++)rock(steel,-12+i*6,18+i*1.2,0,3,4,2);break;
    case 15:box(iron,0,6,0,36,12,28);box(iron,0,22,0,20,25,18);box(steel,0,40,0,58,13,21);rock(steel,34,40,0,17,7,9);break;
    case 16:case 17:for(let i=0;i<12;i++){const a=i/12*Math.PI;rod(wood,[Math.sin(a)*26,5+i*6,0],[Math.sin(a+Math.PI/12)*26,11+i*6,0],3);}rod(paper,[0,5,0],[0,77,0],.65);if(model===17)box(wood,0,40,0,55,9,12);break;
    case 18:box(leather,0,16,0,10,32,8);box(steel,0,37,0,15,30,4);rock(steel,0,55,0,7,10,2);break;
    case 19:case 20:case 21:case 22:case 25:case 29:case 30:case 31:caseBox([iron,red,steel,wood,cloth,red,wood,leather][[19,20,21,22,25,29,30,31].indexOf(model)],model===19?78:58,model===19?15:model===30?33:36,model===19?22:38);if(model===22||model===30||model===31)for(const x of [-18,18])box(brass,x,19,21,5,36,3);break;
    case 23:case 24:rock(model===23?cloth:leather,0,26,0,24,26,14);box(leather,0,32,15,38,22,5);for(const x of [-15,15])ring(iron,x,28,-13,14,3);break;
    case 26:for(const x of [-18,18])for(const z of [-14,14])tube(iron,x,20,z,2,42,0,0);box(cloth,0,40,0,40,5,35);box(cloth,0,65,-15,40,44,5);break;
    case 27:for(const x of [-15,15]){add(new TorusGeometry(20,2,8,24).scale(.55,1.6,1),wood,x,34,0);for(let y=10;y<60;y+=9)box(paper,x,y,0,20,1,2);}break;
    case 28:handle();box(steel,0,10,0,24,28,5);ring(iron,0,80,0,8,3);break;
    case 32:optics(2);break;
    case 33:case 35:optics(1);tube(model===35?brass:iron,0,18,-15,9,35,0,Math.PI/2);break;
    case 34:device(cloth,42,32);tube(glass,14,21,9,8,3,0,Math.PI/2);break;
    case 36:dial(brass,22);ring(iron,0,48,0,5,2);break;
    case 37:lantern(brass);break;
    case 38:box(iron,0,8,0,42,15,38);ring(steel,0,18,0,16,3,true);tube(black,0,19,0,7,4);break;
    case 39:case 42:case 45:box(iron,0,8,0,50,16,25);tube(steel,0,25,0,15,32,0,Math.PI/2);rod(steel,[0,30,0],[24,51,0],3);tube(black,25,52,0,5,10);break;
    case 40:dial(steel);tube(brass,0,4,0,5,8);break;
    case 41:tube(steel,0,27,0,11,54);tube(black,0,54,0,12,9);break;
    case 43:caseBox(red,56,36,36);tube(black,16,31,22,10,6,0,Math.PI/2);box(steel,-14,26,21,15,15,2);break;
    case 44:caseBox(red,33,43,20);tube(black,12,48,0,5,8);break;
    case 46:box(iron,0,5,0,38,10,30);tube(steel,0,22,0,4,32);box(steel,0,39,0,68,5,8);for(const x of [-28,28]){tube(brass,x,27,0,1,25);tube(brass,x,14,0,14,4);}break;
    case 47:for(const x of [-18,18])rod(wood,[x,0,0],[0,48,0],3);tube(brass,0,53,0,14,10);tube(steel,0,64,0,8,32,0,Math.PI/2);break;
    case 48:case 49:case 50:case 51:device(model===48?cloth:model===49?0xc87935:black,model===51?52:30,model===51?32:53);if(model===50||model===51)tube(iron,10,65,0,2,25);if(model===48)tube(glass,0,35,10,8,4,0,Math.PI/2);break;
    case 52:rod(iron,[0,10,0],[20,74,0],3);ring(black,0,8,0,21,3,true);box(cloth,20,74,0,15,12,12);break;
    case 53:case 54:case 55:spool(model===53?red:model===54?steel:paper);break;
    case 56:for(let i=0;i<6;i++)ring(paper,0,4+i*4,0,20,3,true);break;
    case 57:box(red,0,9,0,10,18,32);ring(steel,0,11,-20,5,2);break;
    case 58:ring(leather,0,22,0,22,4);box(black,0,44,0,14,12,9);break;
    case 59:tube(black,0,22,0,8,44);tube(steel,0,44,0,13,12);tube(glass,0,51,0,10,2);break;
    case 60:lantern(cloth);box(black,0,51,0,24,3,22);break;
    case 61:for(let i=0;i<5;i++){ring(steel,0,4+i*6,0,16+i*2,1,true);for(let j=0;j<8;j++){const a=j*Math.PI/4;tube(steel,Math.cos(a)*(16+i*2),4+i*6,Math.sin(a)*(16+i*2),1,7);}}break;
    case 62:caseBox(leather,50,33,26);break;
    case 63:tube(brass,0,15,0,16,28,0,0,7);rock(iron,0,3,0,5,5,5);ring(brass,0,31,0,5,2);break;
    case 64:case 65:case 66:case 67:feather([0x655041,0x9d927b,0x252b30,0x72523b][model-64]);break;
    case 68:case 69:rod(paper,[0,0,0],[18,55,0],4);for(let i=0;i<4;i++)rod(paper,[i*4,14+i*10,0],[-15+i*5,34+i*12,0],model===69?4:2.5);if(model===69)rock(paper,19,44,0,14,20,4);break;
    case 70:rock(0x9c8a70,0,6,0,28,6,25);rock(iron,0,11,0,10,2,12);for(let i=0;i<4;i++)rock(iron,(i-1.5)*9,11,16,4,2,5);break;
    case 71:rod(paper,[0,0,0],[6,61,0],1.6);rod(black,[5,49,0],[6,67,0],1.5);break;
    case 72:for(let i=0;i<9;i++)for(let j=0;j<5;j++){const a=j*1.256+i*.7,r=14*Math.sin((i+1)*Math.PI/10);rock(wood,Math.cos(a)*r,4+i*4,Math.sin(a)*r,5,5,5);}break;
    case 73:rock(0x826e52,0,18,0,24,25,5);feather(0x9b9f69);break;
    case 74:case 75:book(model===74?cloth:leather);break;
    case 76:case 77:box(paper,0,24,0,49,48,2);for(let i=0;i<5;i++)box(model===76?wood:iron,0,9+i*6,2,34-i*3,2,1,i*.17);if(model===77)box(iron,0,32,2,29,18,1);break;
    case 78:rock(leather,0,24,0,20,24,10);tube(steel,0,48,0,5,8);ring(wood,0,25,0,28,2);break;
    case 79:rock(cloth,0,16,-4,25,16,22);box(cloth,0,3,22,42,4,24);break;
    case 80:case 81:case 82:case 83:case 88:case 89:for(let i=0;i<3;i++)rock([0xe6b53c,0xc9d1dc,0xa8663c,0x564c46,0x302b31,0x92724b][[80,81,82,83,88,89].indexOf(model)],(i-1)*12,10+i*3,i%2*8,15-i*2,10+i*3,12);break;
    case 84:case 85:case 86:case 87:for(let i=0;i<5;i++){const c=[0x9862c7,0xe5a7b9,0x806c61,0xc1e2e6][model-84],x=(i-2)*9,h=34-i*4;tube(c,x,h/2,i%2*8,6,h, .14*(i-2),0,3);tube(c,x-2,h+4,i%2*8,3,8,0,0,0);}break;
    case 90:rock(0x69736c,0,20,0,10,20,3);box(iron,0,5,0,5,10,3);break;
    case 91:rock(0xa59474,0,22,0,26,26,6);for(let i=0;i<22;i++){const a=i*.45,r=2+i*.7;rock(wood,Math.cos(a)*r,22+Math.sin(a)*r,6,2.6,2.6,2);}break;
    case 92:dial(brass,22);ring(brass,0,50,0,6,2);break;
    case 93:case 95:tube(model===93?steel:brass,0,22,0,22,5,0,Math.PI/2);ring(iron,0,22,3,15,1.5);box(brass,0,22,4,8,20,1);break;
    case 94:rock(brass,0,24,0,23,27,4);ring(iron,0,24,5,15,2);box(iron,0,23,6,7,25,1);break;
    default:throw new Error("Unknown cave prop");
  }
  const g=new BufferGeometry();g.setAttribute("position",new Float32BufferAttribute(pos,3));g.setAttribute("color",new Float32BufferAttribute(colors,3));g.computeBoundingBox();
  const b=g.boundingBox!,size=b.getSize(new Vector3()),center=b.getCenter(new Vector3());g.translate(-center.x,-b.min.y,-center.z);g.scale(.72/Math.max(size.x,size.y,size.z),.72/Math.max(size.x,size.y,size.z),.72/Math.max(size.x,size.y,size.z));g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox();return g;
}
