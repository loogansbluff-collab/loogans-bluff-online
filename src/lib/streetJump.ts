import { townData } from "@/data/town";

const barber = townData.buildings.find((b) => b.id === "LB-BARBER-001")!;
const depth = 1.32;
// Allow for the rear wall finish and keep the lid clear of it.
const wallGap = 0.30;
export const dumpster = {
  x: barber.position[0],
  z: barber.position[2] - barber.size[2] / 2 - wallGap - depth / 2,
  width: 2.48,
  depth,
  height: 1.12,
  slogan: ["Yesterday’s haircuts.", "Bring your own glue."],
};
export type Platform = Pick<
  typeof dumpster,
  "x" | "z" | "width" | "depth" | "height"
>;
const platforms: Platform[] = [dumpster];
function within(p: Platform, x: number, z: number) {
  return Math.abs(x - p.x) <= p.width / 2 && Math.abs(z - p.z) <= p.depth / 2;
}

// The bin faces -Z. The raised lid is on the negative world-X side.
function overOpening(p: Platform, x: number) {
  return p === dumpster && x <= p.x;
}

const gravity = 28;
export class StreetJump {
  height = 0;
  velocity = 0;
  support: Platform | null = null;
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
    const bin = dumpster;
    const openX = bin.x - bin.width / 4;
    const smooth = (v: number) => v * v * (3 - 2 * v);
    this.elapsed += dt;
    if (this.phase === "dropping") {
      const t = Math.min(1, this.elapsed / 0.44);
      const center = smooth(Math.min(1, t * 2));
      pos.x = this.entryX + (openX - this.entryX) * center;
      pos.z = this.entryZ + (bin.z - this.entryZ) * center;
      this.height = bin.height + (this.low - bin.height) * t * t;
      if (t === 1) this.phase = "inside";
    } else if (this.phase === "escaping") {
      const t = Math.min(1, this.elapsed / 0.68);
      // Rise through the opening before crossing the rim.
      const across = smooth(Math.max(0, Math.min(1, (t - 0.38) / 0.55)));
      pos.x = openX + (bin.width / 2) * across;
      pos.z = bin.z;
      this.height = this.low + (bin.height - this.low) * t + 6 * t * (1 - t);
      if (t === 1) {
        this.height = bin.height;
        this.support = bin;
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
        (this.height < p.height || (this.support !== p && overOpening(p, x))),
    );
  }
  advance(x: number, z: number, dt: number) {
    if (this.support === dumpster && within(dumpster, x, z) && overOpening(dumpster, x)) {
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
