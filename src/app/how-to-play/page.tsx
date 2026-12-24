import Link from "next/link";

const desktop = [
  ["Explore town view", "Use the compass dial to rotate the fixed panoramic view through 360°. Enter the demo to explore the world."],
  ["Enter Walk Around", "Click WALK AROUND, click a building, or choose a property in the Town Directory to visit it."],
  ["Look around", "Move your mouse. If the mouse is not captured, click the game area first."],
  ["W / A / S / D", "Move forward / left / backward / right."],
  ["Space bar", "Jump outdoors. Hold W and tap Space for a faster forward jump. Release W over a lid to land, then look down."],
  ["1 / 2 / 3", "Select Larry / Barry / Garry."],
  ["Q / G", "Use your character's left / right tool. Face a searchable object and get close enough to tap it."],
  ["F / R", "Optional shortcuts. Press F to enter a nearby shop or R to leave."],
  ["Esc or scroll down", "Return from Walk Around to the aerial town view."],
];

const mobile = [
  ["Explore town view", "Turn the compass dial with your finger to look around from the fixed viewpoint. Select a property from the Town Directory to visit it."],
  ["WALK AROUND", "Tap the button to enter street-level exploration."],
  ["Look around", "Swipe one finger across the game scene to turn your view."],
  ["Arrow buttons", "Press and hold the on-screen arrows to move forward, backward, left or right."],
  ["1 / 2 / 3", "Tap the character buttons to select Larry / Barry / Garry."],
  ["LEFT / RIGHT", "Tap the appropriate tool button while facing a nearby searchable object."],
  ["ENTER / LEAVE", "Optional buttons. Tap ENTER near a shop or LEAVE when inside."],
  ["RETURN TO TOWN VIEW", "Tap this button to return to the aerial view on touch-only devices."],
];

function Instructions({ rows }: { rows: string[][] }) {
  return <dl className="mt-4 divide-y divide-slate-800">{rows.map(([command, description]) => (
    <div key={command} className="py-3 sm:grid sm:grid-cols-[12rem_1fr] sm:gap-4">
      <dt className="font-semibold text-slate-100">{command}</dt>
      <dd className="mt-1 leading-7 text-slate-300 sm:mt-0">{description}</dd>
    </div>
  ))}</dl>;
}

export default function HowToPlayPage() {
  return (
    <main className="min-h-screen bg-slate-950 px-6 py-12 text-slate-100">
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="text-sm text-slate-400 hover:text-white">← Back to Loogans Bluff</Link>
        <h1 className="mt-6 text-3xl font-bold">How to Play Loogans Bluff</h1>
        <p className="mt-3 leading-7 text-slate-300">Public exploration beta. Walk around for free without a wallet. Rewards are coming later.</p>
        <p className="mt-3 leading-7 text-slate-300">Walk up to a door and keep moving forward to enter. To leave, walk back through the doorway.</p>
        <p className="mt-3 leading-7 text-slate-300">Choose Loogans TV Theatre or Bluff Tunes in the Town Directory. Walk through the doors and up to the screen. Choose Shorts, Full Episodes or an artist, then press Play. Return to game takes you outside.</p>
        <section className="mt-8">
          <h2 className="text-xl font-semibold">Laptop / PC: Keyboard and Mouse</h2>
          <Instructions rows={desktop} />
        </section>
        <section className="mt-8">
          <h2 className="text-xl font-semibold">Mobile: Touch Controls</h2>
          <Instructions rows={mobile} />
        </section>
        <section className="mt-8 space-y-3">
          <h2 className="text-xl font-semibold">Searching for Rewards</h2>
          <p className="leading-7 text-slate-300">Each character has different tools. A searchable object shakes when the correct tool makes contact. Future gameplay will feature five reward tiers, with greater effort required to uncover more valuable rewards. Exact tap counts and reward locations remain secret.</p>
          <p className="leading-7 text-slate-300">When the reward system becomes available, Phantom wallet authentication will be required to collect rewards. Each searchable object may be collected only once per player. The player treasury and assets will track collected rewards and owned items.</p>
        </section>
        <Link href="/" className="mt-10 inline-block rounded border border-white/10 px-4 py-2 text-sm hover:bg-white/10">Return to Loogans Bluff</Link>
      </div>
    </main>
  );
}
