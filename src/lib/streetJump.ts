import { townData } from "@/data/town";
import { disposal } from "@/data/disposal";
import { rowFacesNorth, MOTEL_DEPTH } from "@/lib/buildingFacing";

const depth = 1.32;
export const dumpsters = disposal.map((item, index) => {
  const b = townData.buildings.find((b) => b.id === item.id)!;
  const [x, , z] = b.position;
  // Normal to the rear wall, pointing toward the sign.
  const tunes = item.id === "LB-TUNES-001";
  const motel = item.id === "LB-HOME-004";
  const nx = tunes ? 1 : 0;
  const nz = tunes
    ? 0
    : item.id !== "LB-COMMUNITY-001" && rowFacesNorth(z)
      ? 1
      : -1;
  const wall = tunes ? b.size[0] : motel ? MOTEL_DEPTH : b.size[2];
  const offset = wall / 2 + (motel ? 0.68 : 0.3) + depth / 2;
  return {
    ...item,
    index,
    nx,
    nz,
    yaw: Math.atan2(nx, nz),
    x: x + nx * offset,
    z: z + nz * offset,
    width: 2.48,
    depth,
    height: 1.12,
  };
});
export type Platform = (typeof dumpsters)[number];
const platforms = dumpsters;
export function binAt(x: number, z: number) {
  return platforms.find((p) => within(p, x, z));
}
function within(p: Platform, x: number, z: number) {
  return (
    Math.abs(x - p.x) <= (p.nx ? p.depth : p.width) / 2 &&
    Math.abs(z - p.z) <= (p.nx ? p.width : p.depth) / 2
  );
}

// Open half is local +X for all orientations.
function overOpening(p: Platform, x: number, z: number) {
  return (x - p.x) * p.nz - (z - p.z) * p.nx >= 0;
}

const gravity = 28;
export class StreetJump {
  height = 0;
  velocity = 0;
  support: Platform | null = null;
  active: Platform | null = null;
  private phase: "free" | "dropping" | "inside" | "escaping" = "free";
  private elapsed = 0;
  private entryX = 0;
  private entryZ = 0;
  get inside() {
    return this.phase === "inside";
  }
  get locked() {
    return this.phase !== "free";
  }

  // Camera height relative to the normal street eye level while crouched.
  private readonly low = 0.81 - townData.streetSpawn[1];

  moveInBin(pos: { x: number; z: number }, dt: number) {
    const bin = this.active!;
    const openX = bin.x + (bin.nz * bin.width) / 4;
    const openZ = bin.z - (bin.nx * bin.width) / 4;
    const smooth = (v: number) => v * v * (3 - 2 * v);
    this.elapsed += dt;
    if (this.phase === "dropping") {
      const t = Math.min(1, this.elapsed / 0.44);
      const center = smooth(Math.min(1, t * 2));
      pos.x = this.entryX + (openX - this.entryX) * center;
      pos.z = this.entryZ + (openZ - this.entryZ) * center;
      this.height = bin.height + (this.low - bin.height) * t * t;
      if (t === 1) this.phase = "inside";
    } else if (this.phase === "escaping") {
      const t = Math.min(1, this.elapsed / 0.68);
      // Rise through the opening before crossing the rim.
      const across = smooth(Math.max(0, Math.min(1, (t - 0.38) / 0.55)));
      pos.x = openX - bin.nz * (bin.width / 2) * across;
      pos.z = openZ + bin.nx * (bin.width / 2) * across;
      this.height = this.low + (bin.height - this.low) * t + 6 * t * (1 - t);
      if (t === 1) {
        this.height = bin.height;
        this.support = bin;
        this.active = null;
        this.phase = "free";
      }
    }
  }
  get airborne() {
    return this.velocity !== 0 || this.height !== (this.support?.height ?? 0);
  }
  jump() {
    if (this.inside) {
      this.phase = "escaping";
      this.elapsed = 0;
      return;
    }
    if (this.airborne || this.locked) return;
    this.support = null;
    this.velocity = Math.sqrt(2 * gravity * 1.14);
  }
  blocks(x: number, z: number) {
    // Only a player already standing on the lid can walk over the opening.
    return platforms.some(
      (p) =>
        within(p, x, z) &&
        (this.height < p.height ||
          (this.support !== p && overOpening(p, x, z))),
    );
  }
  advance(x: number, z: number, dt: number) {
    if (
      this.support &&
      within(this.support, x, z) &&
      overOpening(this.support, x, z)
    ) {
      this.active = this.support;
      this.entryX = x;
      this.entryZ = z;
      this.elapsed = 0;
      this.phase = "dropping";
      this.support = null;
      return;
    }
    const prev = this.height;
    this.height += this.velocity * dt - (gravity * dt * dt) / 2;
    this.velocity -= gravity * dt;
    this.support = null;
    let floor = 0;
    for (const p of platforms) {
      if (
        prev >= p.height &&
        this.height <= p.height &&
        p.height > floor &&
        within(p, x, z)
      ) {
        floor = p.height;
        this.support = p;
      }
    }
    if (this.height <= floor) {
      this.height = floor;
      this.velocity = 0;
    }
  }
}
