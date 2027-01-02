"use client";
import {formatLegacyPointsAsLooganBucks} from "@/lib/looganBucks";
import {useState} from "react";
import InventoryItemThumbnail from "@/components/ui/InventoryItemThumbnail";
import {DUMPSTER_CATALOG,INTERIOR_CATALOG,EXTERIOR_CATALOG,CAVE_CATALOG,RESIDENTIAL_CATALOG,FUEL_SHOP_CATALOG,INVENTORY_CATALOG,type InventoryEntry} from "@/lib/playerInventory";
const PAGE_SIZE=6;
export default function PlayerInventoryList({inventory}:{inventory:InventoryEntry[]|null}){
 const [page,setPage]=useState(0);
 const pages=Math.max(1,Math.ceil((inventory?.length??0)/PAGE_SIZE));
 const current=Math.min(page,pages-1);
 const pageItems=(inventory??[]).slice(current*PAGE_SIZE,(current+1)*PAGE_SIZE);
 const discovered=new Set((inventory??[]).map(x=>x.key));
 const available=INVENTORY_CATALOG.filter(x=>x.enabled||discovered.has(x.key)).length;
 const houseCount=(inventory??[]).filter(x=>x.category==="Residential").length;
 const showPilot=RESIDENTIAL_CATALOG.some(x=>x.enabled);
 const date=(value:string)=>new Date(value).toLocaleDateString("en-CA",{dateStyle:"medium",timeZone:"America/Edmonton"});
 return (
        <section className="mb-3 rounded-xl border border-slate-700/80 bg-slate-900 p-5" id="inventory">
          <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="font-bold text-white">Inventory {inventory!==null&&<span className="ml-2 text-sm font-normal text-slate-400">{inventory.length} of {available} discovered</span>}</h3></div>
          {inventory!==null&&<p className="mt-2 text-xs text-slate-400">Dumpsters: {inventory.filter(item=>item.category==="Salvage").length}/{DUMPSTER_CATALOG.length} · Interiors: {inventory.filter(item=>item.category==="Interior").length}/{INTERIOR_CATALOG.length} · Exteriors: {inventory.filter(item=>item.category==="Exterior").length}/{EXTERIOR_CATALOG.length} · Caves: {inventory.filter(item=>item.category==="Cave").length}/{CAVE_CATALOG.length}{(showPilot||houseCount>0)&&<> · Residential pilot: {houseCount}{showPilot?"/"+RESIDENTIAL_CATALOG.length:""}</>} · Service stations: {inventory.filter(item=>item.category==="Service Station").length}/{FUEL_SHOP_CATALOG.length}</p>}
          {inventory===null?<p role="alert" className="mt-3 text-sm text-amber-200">Inventory temporarily unavailable. Refresh to retry.</p>:inventory.length===0?<p className="mt-3 text-sm text-slate-400">Your inventory is empty.</p>:<div className="mt-4 grid gap-3 sm:grid-cols-2">
            {pageItems.map(item=><article key={item.key} className="flex items-center gap-4 rounded-lg border border-slate-700 bg-slate-950 p-4"><InventoryItemThumbnail itemKey={item.key} name={item.name}/><div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-2"><h4 className="font-semibold text-white">{item.name}</h4><span className="rounded bg-slate-800 px-2 py-1 text-xs">×{item.quantity}</span></div><p className="mt-2 text-xs text-slate-300">{item.category} · {item.rarity} <span className="text-emerald-300">· +{formatLegacyPointsAsLooganBucks(item.pointsAwarded)}</span></p><p className="mt-2 text-xs font-medium text-slate-200">{item.location}</p><p className="mt-1 text-xs text-slate-400">Discovered {date(item.collectedAt)}</p></div></article>)}
          </div>}
          {inventory!==null&&inventory.length>PAGE_SIZE&&<nav aria-label="Inventory pages" className="mt-4 flex items-center justify-between gap-3 text-sm"><button type="button" disabled={current===0} onClick={()=>setPage(current-1)} className="rounded border border-slate-600 px-3 py-2 disabled:opacity-40">Previous</button><span className="text-slate-400">Page {current+1} of {pages}</span><button type="button" disabled={current+1>=pages} onClick={()=>setPage(current+1)} className="rounded border border-slate-600 px-3 py-2 disabled:opacity-40">Next</button></nav>}
          <p className="mt-3 text-xs text-slate-400">Collectibles award Loogan Bucks once per discovery. Virtual play money with no real-world value.</p>
        </section>
 );
}
