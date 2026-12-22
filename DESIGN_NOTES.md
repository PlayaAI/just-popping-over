# Design notes

## Choices worth knowing

- **One simulation.** Solo and co-op run the same `World`, so a joke can't work in one and break in the other. The server decides; clients predict only their own legs.
- **The haul is not physics-engine physics.** Pull, relative lead and arm pose drive a damped wagon with swept arm checks. That keeps the comedy recoverable.
- **Callbacks come only from logged events.** If nobody caught a chair, no chair appears in the ballet. A flawless haul gets the procession.
- **The chair has no confirmed culprit.** Each rider hears the other one blamed. This is load-bearing.
- **Cricket is always labelled an NPC** and never stands in silently for a missing friend.
- **Gifts have honest origins.** A solo gift comes from your own last ride or a camp. The hosted pool is used only when both riders opted in.

## Expansion deck (not built)

| Encounter | Tension and playable action |
|---|---|
| We Need a Fan | Octavia is overheating. Her fan club arrives. One rider organizes them around the vents while the other opens her louvers. |
| The Wrong Dave | Three Daves answer the radio. None owns the lamp. Between them they know a face, an address and a very distinctive laugh. |
| Accidental Shade | People gather in Octavia's shadow. Steer the shade toward the crew on the next block and keep the crossing clear. |
| The Unlost and Found | One rider sees what's missing beneath the wagon. The other finds a plausible replacement by silhouette. Several work, each with its own side effect. |
| The Playa Provides, Eventually | The missing wheel turns up after you've fixed the cart. Find someone with a one-wheeled tea trolley, or make it a spinning puppet. |
| Everything But the Thing | You need ten feet of rope. Six camps offer absurdly short lengths. Splice them, reroute the lift, or notice six people can just lift the canopy. |
| Somebody Saved You a Seat | A host notices one friend hanging back and brings two chairs to the edge. No puzzle, no prize, no explanation needed. |

**Build first:** We Need a Fan. It reuses the arm levers, volunteers and wagon already in the game.
