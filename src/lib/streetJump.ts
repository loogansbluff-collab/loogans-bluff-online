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
  private onOpening = false;
  get airborne() {
    return this.velocity !== 0 || this.height !== (this.support?.height ?? 0);
  }
  jump() {
    if (this.airborne || this.onOpening) return;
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
    const prev = this.height;
    this.height += this.velocity * dt - (gravity * dt * dt) / 2;
    this.velocity -= gravity * dt;
    this.support = null;
    this.onOpening = false;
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
        this.onOpening = overOpening(p, x);
      }
    }
    if (this.height <= floor) {
      this.height = floor;
      this.velocity = 0;
    }
  }
}
