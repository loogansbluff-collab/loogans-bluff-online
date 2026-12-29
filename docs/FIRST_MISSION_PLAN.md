# Introductory job: Cold Fish, Hot Deadline (design only)

This is a parallel design checkpoint for the third-person test branch, not a
public gameplay feature. Keep Explore Freely available with no account.

- On entering the town, offer an optional starter job at Fish & Chips. Give a
  nearby objective marker and context-specific controls.
- Walk to the shop and interact with a marked order. Use the existing interior
  and avoid adding a new building or changing automatic door logic.
- Carry one fictional order and follow a short, marked town route using an
  available rental car. Teach boarding and stopping only when needed.
- Deliver to a nearby business, then show the customer's humorous response.
- Target completion within five minutes after tuning with new testers.
- Results: completion time, collision count where reliably observable, optional
  medal, replay, and free exploration. No token rewards or wallet requirement.

Implementation checkpoint: first make the camera prototype playable. Then build
a small data-driven mission state machine, with objectives based on the existing
logical player position and mode; never use the offset viewing camera for
triggers. Preserve the existing movement, vehicles and free exploration.
Use browser-local saves for fictional progression only; no real-value rewards
can be claimed from browser state. Add privacy-conscious event tracking in a
separate reviewed change. Keep this branch off production until playtested.
