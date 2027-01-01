import assert from "node:assert/strict";
import {registerHooks} from "node:module";
registerHooks({resolve(specifier,context,nextResolve){return nextResolve(["../data/disposal","../data/interiorCollectibles","../data/exteriorProps","../data/exteriorItemNames","../data/residentialPreview","../data/fuelShopCollectibles"].includes(specifier)&&context.parentURL?.endsWith("/playerInventory.ts")?specifier+".ts":specifier,context)}});
const {validInventoryClaim,inventoryAttempt,inventoryToolMatches,DUMPSTER_CATALOG,INTERIOR_CATALOG,EXTERIOR_CATALOG,RESIDENTIAL_CATALOG,FUEL_SHOP_CATALOG,INVENTORY_CATALOG,interiorSource,INVENTORY_TEST_ITEM,inventoryDiscovery,inventoryItemBySource,INVENTORY_RATE_LIMIT,INVENTORY_RATE_WINDOW_SECONDS}=await import("../src/lib/playerInventory.ts");
assert.equal(DUMPSTER_CATALOG.length,75);
assert.equal(new Set(DUMPSTER_CATALOG.map(i=>i.key)).size,75);
assert.equal(new Set(DUMPSTER_CATALOG.map(i=>i.source)).size,75);
const characters=["larry","barry","garry"];
let permitted=0,rejected=0;
for(const item of DUMPSTER_CATALOG){
  assert.equal(inventoryItemBySource(item.source),item);
  assert.equal(inventoryDiscovery(item.key,item.source),item);
  assert.ok(item.name&&item.model&&item.enabled);
  let matches=0;
  for(const character of characters)for(const side of [-1,1]){
    const expected=item.character===character&&item.toolSide===side;
    assert.equal(inventoryToolMatches(item,character,side),expected);
    assert.equal(inventoryAttempt({itemKey:item.key,character,side})?.item,item);
    assert.equal(validInventoryClaim({itemKey:item.key,character,side}),expected?item:null);
    if(expected){matches++;permitted++;}else rejected++;
  }
  assert.equal(matches,1);
  assert.equal(validInventoryClaim({itemKey:item.key}),null);
  assert.equal(inventoryAttempt({itemKey:item.key}),null);
}
assert.equal(permitted,75);
assert.equal(rejected,375);
for(const character of characters){
  for(const side of [-1,1])assert.ok(DUMPSTER_CATALOG.some(i=>i.character===character&&i.toolSide===side));
}
const kit=INVENTORY_TEST_ITEM;
assert.equal(kit.character,"larry");
assert.equal(kit.toolSide,-1);
assert.equal(inventoryToolMatches({...kit,enabled:false},"larry",-1),false);
for(const payload of [null,{},[],{itemKey:"invented",character:"larry",side:-1},{itemKey:kit.key,character:"larry",side:"-1"},{itemKey:kit.key,character:"larry",side:-1,quantity:100},{itemKey:kit.key,character:"larry",side:-1,playerId:"someone"},{itemKey:kit.key,character:"larry"},{itemKey:kit.key,side:-1}])assert.equal(validInventoryClaim(payload),null);
assert.equal(INVENTORY_TEST_ITEM.name,"First-aid kit");
assert.equal(inventoryDiscovery("silver-stethoscope",INVENTORY_TEST_ITEM.source),INVENTORY_TEST_ITEM);
assert.equal(inventoryDiscovery("first-aid-kit","other"),undefined);
assert.equal(inventoryDiscovery("unknown",INVENTORY_TEST_ITEM.source),undefined);
assert.equal(INVENTORY_RATE_LIMIT,8);assert.equal(INVENTORY_RATE_WINDOW_SECONDS,60);
console.log("All 450 character/tool combinations checked: 75 permitted, 375 rejected. Legacy discoveries and rate configuration passed.");

assert.equal(INTERIOR_CATALOG.length,240);
assert.equal(INVENTORY_CATALOG.length,588);
assert.equal(new Set(INVENTORY_CATALOG.map(i=>i.source)).size,588);
assert.equal(new Set(INVENTORY_CATALOG.map(i=>i.key)).size,588);
const rooms=new Set(INTERIOR_CATALOG.map(i=>i.roomId));
assert.equal(rooms.size,80);
for(const room of rooms){
 for(let index=0;index<3;index++){
  const item=inventoryItemBySource(interiorSource(room,index));
  assert.equal(item?.character,characters[index]);
  assert.equal(item?.kind,"interior");
  assert.equal(inventoryDiscovery(item.key,item.source),item);
  assert.equal(validInventoryClaim({itemKey:item.key}),null);
  let pass=0;
  for(const character of characters)for(const side of [-1,1]){
   const expected=item.character===character&&item.toolSide===side;
   assert.equal(validInventoryClaim({itemKey:item.key,character,side}),expected?item:null);
   if(expected)pass++;
  }
  assert.equal(pass,1);
 }
}
assert.equal(inventoryItemBySource(interiorSource("LB-HOME-004/1",0))?.roomId,"LB-HOME-004/1");
assert.equal(inventoryItemBySource(interiorSource("LB-HOME-004/6",0))?.roomId,"LB-HOME-004/6");
assert.equal(inventoryItemBySource(interiorSource("invented",0)),undefined);
console.log("All 1,440 interior character/tool combinations checked; 240 permitted, 1,200 rejected. All 80 room IDs are unique.");

assert.equal(EXTERIOR_CATALOG.length,150);
const {PROPS}=await import("../src/data/exteriorProps.ts");
const {buildExterior}=await import("../src/components/scene/exteriorModels.ts");
const handmade=new Set(["pot","feeder","bin","crate","barrel","utility","bench","newspaper","rocks"]);
let exteriorAccepted=0,exteriorRejected=0;
for(const prop of PROPS){
 const item=inventoryItemBySource("exterior:"+prop.id);
 assert.ok(item?.enabled&&item.name&&item.name.trim());
 assert.equal(item.model,prop.kind);assert.equal(item.buildingId,prop.building);
 assert.equal(item.character,prop.character);assert.equal(item.toolSide,prop.side);
 if(!handmade.has(prop.kind)){const {geometry}=buildExterior(prop.kind);assert.ok(geometry.attributes.position.count>0);geometry.dispose();}
 for(const character of characters)for(const side of [-1,1]){
  const expected=character===prop.character&&side===prop.side;
  assert.equal(!!validInventoryClaim({itemKey:item.key,character,side}),expected);
  if(expected)exteriorAccepted++;else exteriorRejected++;
 }
 assert.equal(validInventoryClaim({itemKey:item.key}),null);
}
assert.equal(exteriorAccepted,150);assert.equal(exteriorRejected,750);
console.log("All 900 exterior character/tool combinations checked: 150 permitted, 750 rejected. All 150 names/models verified.");

assert.equal(RESIDENTIAL_CATALOG.length,9);
for(const x of RESIDENTIAL_CATALOG){assert.equal(inventoryDiscovery(x.key,x.source),x);assert.equal(x.kind,"residential");assert.equal(x.category,"Residential");assert.equal(validInventoryClaim({itemKey:x.key,character:x.character,side:x.toolSide}),x);}

assert.equal(FUEL_SHOP_CATALOG.length,18);
for(const item of FUEL_SHOP_CATALOG){
 assert.equal(inventoryDiscovery(item.key,item.source),item);
 assert.equal(item.category,"Service Station");
 assert.equal(item.rarity,"Common");
 for(const character of characters)for(const side of [-1,1])assert.equal(validInventoryClaim({itemKey:item.key,character,side}),item.character===character&&item.toolSide===side?item:null);
}
console.log("All 18 service station collectibles and tool combinations verified.");
