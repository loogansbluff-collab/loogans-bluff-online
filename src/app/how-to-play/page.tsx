import Link from "next/link";

const desktop = [
  ["Start playing", "Choose Play as Guest on the home page, or sign in and select Enter the game from your player dashboard."],
  ["Look around", "Move your mouse. If the mouse is not captured, click the game area first."],
  ["W / A / S / D", "Move forward / left / backward / right."],
  ["Space bar", "Jump outdoors. Hold W and tap Space for a forward jump."],
  ["1 / 2 / 3", "Select Larry / Barry / Garry."],
  ["V", "Switch between full-body (third-person) and first-person views outdoors. Your selected character stays the same. Press V again to switch back."],
  ["Q / G", "Use your character's left / right tool. Approach an object, switch to first person if outside, aim with the mouse and use a tool."],
  ["F / R", "Optional shortcuts: press F at an open business entrance or R to leave a business. You can also walk through the open doorway."],
  ["Esc or scroll down", "Return from Walk Around to the aerial town view."],
];

const mobile = [
  ["Start playing", "Tap Play as Guest, or sign in from the player account page."],
  ["Look around", "Swipe one finger across the game scene to turn your view."],
  ["Arrow buttons", "Press and hold the on-screen arrows to move forward, backward, left or right."],
  ["1 / 2 / 3", "Tap the character buttons to select Larry / Barry / Garry."],
  ["LEFT / RIGHT", "Tap the appropriate tool button while facing a nearby searchable object."],
  ["ENTER / LEAVE", "Optional buttons for entering or leaving a building."],
  ["RETURN TO TOWN VIEW", "Tap this button to return to the aerial view on touch-only devices."],
];

const cars = [
  ["W / GO", "Hold to accelerate. Release to slow down. Each car has a different top speed."],
  ["S / REV", "Brake first, then reverse if you keep holding the control."],
  ["Mouse or A / D", "Steer left or right. On mobile, use the left/right steering buttons or swipe across the game scene."],
  ["Space / BRAKE", "Apply the hard brake to stop."],
  ["E / EXIT", "Stop completely in a safe place before exiting. Exit at the rental lot to return the car to its original bay. Elsewhere, it stays where you parked."],
];

const flight = [
  ["W", "Hold to take off and fly forward. Release W to slow down and hover."],
  ["Mouse / A / D", "Use the mouse to steer and aim up or down; A and D turn left and right."],
  ["S", "Hover over an unoccupied marked landing pad and hold S to touch down. At the airport, use the paved airport area to return to your assigned bay. The gyrocopter refuels automatically and you remain in the cockpit."],
  ["W after touchdown", "Take off again with a full tank. Refueling is free in the demo."],
  ["E while parked", "Leave the aircraft at the pad. Approach its door on foot to board again."],
  ["W while landing", "Abort a normal landing and fly again if needed."],
  ["Fuel gauge", "You have 2 minutes and 50 seconds of flight fuel, including time spent hovering. Plan your next refueling stop early. If the fuel runs out, the aircraft automatically lands on an available pad below it or returns to the airport."],
];

const boats = [
  ["W / GO", "Hold to accelerate. Let go to coast and slow down."],
  ["S / REV", "Brake, then hold to reverse."],
  ["Mouse or A / D", "Steer left or right. On mobile, use the steering buttons or swipe across the game scene."],
  ["Space / BRAKE", "Stop the speedboat."],
  ["E / DOCK", "Return within 12 metres of your original berth, stop, then press E or tap DOCK to exit."],
];

const sections = [
  ["getting-started", "Getting started"],
  ["player-account", "Player accounts & profiles"],
  ["walking", "Walking & controls"],
  ["rewards", "Finding & collecting items"],
  ["exploration", "Exploring the world"],
  ["cars", "Car rentals"],
  ["flight", "Gyrocopter flying lessons"],
  ["boats", "Speedboats & marina"],
  ["entertainment", "Entertainment"],
];

function Instructions({ rows }: { rows: string[][] }) {
  return (
    <dl className="mt-4 divide-y divide-slate-800">
      {rows.map(([command, description]) => (
        <div key={command} className="py-3 sm:grid sm:grid-cols-[12rem_1fr] sm:gap-4">
          <dt className="font-semibold text-slate-100">{command}</dt>
          <dd className="mt-1 leading-7 text-slate-300 sm:mt-0">{description}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function HowToPlayPage() {
  return (
    <main className="min-h-screen bg-slate-950 px-5 py-10 text-slate-100 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="text-sm text-slate-400 hover:text-white">← Back to Loogans Online</Link>
        <h1 className="mt-6 text-3xl font-bold">How to Play Loogans Online</h1>
        <p className="mt-3 leading-7 text-slate-300">Explore the public beta for free. Play as a guest or sign in with Google to save your discoveries to your personal inventory. No wallet is needed. Loogans Online is designed primarily for desktop and laptop computers with a keyboard and mouse.</p>
        <nav aria-label="Guide contents" className="mt-6 rounded-lg border border-slate-800 bg-slate-900/60 p-4">
          <h2 className="text-base font-semibold">Jump to a section</h2>
          <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
            {sections.map(([id, label]) => (
              <li key={id}><a href={`#${id}`} className="text-sky-300 underline-offset-4 hover:underline">{label}</a></li>
            ))}
          </ul>
        </nav>

        <section id="getting-started" className="mt-10 space-y-3 scroll-mt-6">
          <h2 className="text-xl font-semibold">Getting started</h2>
          <p className="leading-7 text-slate-300">Use the compass dial on the home screen to rotate the fixed panoramic view through 360 degrees. When you are ready, select Play as Guest, or sign in to your player account to collect and save items.</p>
          <p className="leading-7 text-slate-300">The searchable Town Directory lists buildings alphabetically. Select a building to arrive outside its entrance. The airport, marina and casino are directions-only destinations: select them to see how to get there, then make your own way.</p>
          <p className="leading-7 text-slate-300">Walk up to a business door and press V if you need a closer view of the entrance message. Wait for the door to open and move forward to enter. To leave, walk back through the doorway or press R. You return to full-body view with the same character, on the street side away from the entrance, and the door closes. To re-enter, approach the door again.</p>
        </section>

        <section id="player-account" className="mt-10 space-y-3 scroll-mt-6">
          <h2 className="text-xl font-semibold">Player accounts and profiles</h2>
          <ol className="list-decimal space-y-2 pl-5 leading-7 text-slate-300">
            <li>Open the <Link href="/player-account" className="text-sky-300 underline">player account page</Link>. When registration is open, choose Create account, select a username, read and accept the Terms and Conditions and acknowledge the Privacy Policy, then select Continue with Google. Existing players choose Sign in.</li>
            <li>Personalize your dashboard with an optional profile photo, banner and biography. You can also add optional X, Twitch and YouTube links using your handle or profile/channel URL. Social links can be edited or removed at any time.</li>
            <li>Choose Public or Private under Profile settings and save. Public profiles can be shared with a link or on social media and display lifetime Loogan Bucks earned, total discoveries, challenge completion and achievement badges. Your item-by-item inventory and private account details are not shared. Private profiles are visible only to you.</li>
            <li>Select Enter the game to begin street-level exploration as a signed-in player.</li>
            <li>Return to your dashboard to view Game progress and your saved Inventory. Your discoveries stay with your account when you sign out or return later.</li>
          </ol>
          <p className="leading-7 text-slate-300">Registration is free. Guests can explore but cannot save collectibles to a player inventory. If registration is temporarily closed, existing accounts can still sign in.</p>
        </section>

        <section id="walking" className="mt-10 scroll-mt-6">
          <h2 className="text-xl font-semibold">Walking and controls</h2>
          <h3 className="mt-5 text-lg font-semibold text-slate-200">Laptop / PC: Keyboard and Mouse</h3>
          <Instructions rows={desktop} />
          <h3 className="mt-6 text-lg font-semibold text-slate-200">Mobile: Touch Controls</h3>
          <p className="mt-2 leading-7 text-slate-300">Touch controls are available for basic exploration, but not every feature is supported on mobile. A PC or laptop is recommended for item collection and flight.</p>
          <Instructions rows={mobile} />
        </section>

        <section id="rewards" className="mt-10 space-y-3 scroll-mt-6">
          <h2 className="text-xl font-semibold">Finding and collecting items</h2>
          <p className="leading-7 text-slate-300">There are currently 465 town collectibles to discover and save: 75 dumpster items, 240 business interior items and 150 items around the outside of businesses. Search inside and outside buildings and explore the service alleys. Not every object is a collectible. The Gold Rush Trail also has 96 cave collectibles, one in each guarded cave. Forest and other wilderness collections are not yet connected to saved inventory.</p>
          <h3 className="text-lg font-semibold text-slate-200">Characters and tools</h3>
          <Instructions rows={[
            ["1 — Larry (red)", "Q: Hammer / G: Crowbar"],
            ["2 — Barry (blue)", "Q: Pipe wrench / G: Wire cutters"],
            ["3 — Garry (green)", "Q: Butterfly net / G: Hand shovel"],
          ]} />
          <h3 className="text-lg font-semibold text-slate-200">Search, poke and discover</h3>
          <ol className="list-decimal space-y-2 pl-5 leading-7 text-slate-300">
            <li>Sign in to save discoveries. Walk close to a suspected collectible. Outside, press V to switch to first-person view; inside caves, businesses and dumpsters, the game may already use a close-up view.</li>
            <li>Aim at the object with the mouse, then press Q or G to use your selected character's left or right tool. A collectible shakes for about three seconds when hit by any character's tool. That is your clue to investigate.</li>
            <li>Only one character and one of that character's two tools can collect an undiscovered item. Experiment with the six combinations. The game does not reveal which combination to use.</li>
            <li>When you succeed, a message confirms the discovery and Loogan Bucks earned, and the item is saved automatically. Your inventory shows its name, recognizable image, category and where and when it was found.</li>
            <li>You can collect each individual find only once per account. Another player can discover the same item for their own inventory. Any tool hit on a previously collected item gives the already-collected message.</li>
            <li>Mouse clicks are for menus and interactions such as billboards, not for collecting items. Outdoors, press V again when you want to return to full-body view.</li>
          </ol>
          <p className="leading-7 text-slate-300">Every saved discovery awards Loogan Bucks once per account. All 465 current town items are Common ($10.00 each), for a possible $4,650.00, plus $960.00 for the 96 Common cave discoveries. Previous point balances and discovery rewards retain their full value at one Loogan Buck per point. Future collectibles may have different values. Check your balance on the player dashboard. Guests do not earn saved Loogan Bucks. Loogan Bucks are virtual play money, not tokens, and have no real-world monetary value. Collection challenges award permanent achievement badges.</p>
          <h3 className="text-lg font-semibold text-slate-200">Collection challenges and achievements</h3>
          <p className="leading-7 text-slate-300">Your dashboard tracks all 75 dumpster, 240 business interior and 150 business exterior discoveries as three separate town challenges. Gold Rush Cave Discovery tracks 96 cave finds independently. Explore freely and complete them in any order. Previous discoveries count automatically. Progress moves from muted red to orange to blue, with green reserved for 100% completion. Completing a challenge permanently unlocks its achievement badge; it does not award additional Loogan Bucks. Previously earned mission bonuses stay in your lifetime total. Published challenge targets are locked, so new content will have separate expansion challenges and never reduce your completed progress.</p>
          <p className="leading-7 text-slate-300">More how-to videos will follow on the <a href="https://www.youtube.com/@LoogansTV" target="_blank" rel="noopener noreferrer" className="text-sky-300 underline">Loogans Online YouTube channel</a>.</p>
        </section>

        <section id="exploration" className="mt-10 space-y-3 scroll-mt-6">
          <h2 className="text-xl font-semibold">Exploring the world</h2>
          <p className="leading-7 text-slate-300">You can walk along routes open to vehicles as well as pedestrian-only sidewalks, crosswalks, bridges and designated walking trails. Some areas outside town restrict off-road shortcuts. Choose to walk, drive or fly depending on your starting location and the destination’s permitted access. Inside the town perimeter you can walk freely and cross the streets wherever you choose. Sidewalks, the pedestrian-only cobblestone promenade and marked crossings remain available. On both vehicle bridges, pedestrians must use the separate walkway on the south side. Look for the Scenic River Walk North and South entrances on the west side of town. Walk along the designated paths or explore the golf course and resort.</p>
          <p className="leading-7 text-slate-300">Follow the signs to Mount Everstorm, but respect any pathway closures. Walk or drive across the east bridge toward the casino. Pedestrians can use the walkways or the resort highway; drivers should use the casino parking lot. Gyrocopters may land at the marked public casino pad.</p>
          <p className="leading-7 text-slate-300">When an interactive billboard lights up as you face it, click or tap it to open its external page. Return to the game tab to continue exploring.</p>
        </section>

        <section id="cars" className="mt-10 scroll-mt-6">
          <h2 className="text-xl font-semibold">Bluff Car Rentals</h2>
          <p className="mt-3 leading-7 text-slate-300">Find Bluff Car Rentals in town. Choose a vehicle, approach its door until it opens, then walk forward into the car. Rentals are free in the demo. Use the proper lot entrance, follow roads and signs, and watch the dashboard speed and fuel gauges.</p>
          <Instructions rows={cars} />
          <p className="mt-3 leading-7 text-slate-300">When walking through town, you can cross the streets freely or use the sidewalks, central cobblestone promenade and marked pedestrian crossings. Rental vehicles may use the perimeter roads and east–west cross streets, but cannot drive along the promenade or into Bluff Disposal’s service-only rear alleys. Explore the paved rear alleys on foot to search dumpsters. Building exits and roadside vehicle exits return you to a pedestrian area. Fuel is consumed as you drive. If you run out, stop and exit safely. Park before visiting the airport, casino or marina.</p>
        </section>

        <section id="flight" className="mt-10 scroll-mt-6">
          <h2 className="text-xl font-semibold">Airport and gyrocopter flying lessons</h2>
          <p className="mt-3 leading-7 text-slate-300">Walk across the western bridge using its pedestrian walkway and follow the separate gravel trail alongside the highway all the way to Bluff Airport. Stay on the gravel trail: pedestrians cannot enter the highway except at marked crossings for the hospital and airport. Drivers should use the vehicle deck and highway instead. Rent a car if you want to get there faster. At the T-junction, take the airport access road. If already flying, return to the airport’s designated aircraft landing area. Approach either side of a gyrocopter, wait for the door to open and walk forward to board. Flying is free in the demo.</p>
          <p className="mt-3 rounded-lg border border-amber-400/30 bg-amber-400/5 p-3 text-sm leading-6 text-amber-200">A keyboard is required for takeoff and landing in the current beta. Touch-only gyrocopter flight controls are not yet available.</p>
          <Instructions rows={flight} />
          <p className="mt-3 leading-7 text-slate-300">The cockpit compass shows your heading and the dashboard identifies a landing pad below you. Look for circular H-marked pads at Car Rentals, the Sock Factory, the Aquatics Centre, the Golf Club cart area, Casino and Marina. Land only at marked pads or at the airport; occupied pads are unavailable. The hospital rooftop helipad is reserved for emergency air ambulances and is not available to player gyrocopters. Refueling is free during the demo. From town, cross the west bridge and take the signed hospital turn north soon after the bridge. On foot, use the marked hospital crossing and follow the separate gravel footpath beside the hospital access road to the parking lot. Pedestrians must stay off the roadway. The hospital is in the vacant green area west of the river, well before the airport.</p>
        </section>

        <section id="boats" className="mt-10 scroll-mt-6">
          <h2 className="text-xl font-semibold">Bluff Marina and speedboats</h2>
          <p className="mt-3 leading-7 text-slate-300">Walk across the east bridge using its pedestrian walkway, or drive across on the vehicle deck, and follow the marina highway to the waterfront parking lot. On foot, you can also follow the Bluff Marina trail from the south edge of the golf course. If flying, land at the marked public marina landing pad. Park your vehicle before walking onto the pier, face a red or teal speedboat and move forward to board. Speedboats are free to use in the demo.</p>
          <Instructions rows={boats} />
          <p className="mt-3 leading-7 text-slate-300">Red and orange buoys mark the boating perimeter. Paired buoys guide you back toward the marina. Watch the marine compass and distance-to-berth display. Avoid shallow water, docks and other vessels.</p>
        </section>

        <section id="entertainment" className="mt-10 space-y-3 scroll-mt-6">
          <h2 className="text-xl font-semibold">Entertainment</h2>
          <p className="leading-7 text-slate-300">Choose Movie Theatre (Bluff Theatre) or Music Hall (Bluff Tunes) in the Town Directory. Walk through the doors and up to the screen. Choose Shorts, Full Episodes or an artist, then press Play. Return to game takes you outside.</p>
        </section>

        <Link href="/" className="mt-10 inline-block rounded border border-white/10 px-4 py-2 text-sm hover:bg-white/10">Return to Loogans Online</Link>
      </div>
    </main>
  );
}
