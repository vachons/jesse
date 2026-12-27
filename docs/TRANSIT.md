# Prototype Transit Loop — 0.2.0

Light the Research Harbor beacon to unlock the new chapter. Reach it from the
east arch on the beacon deck or from the world map. The station is built into a
twilight viaduct, with a yard level, maintenance bridge and spire platforms.
Align three signals in any order, then use the eastern dispatch console. The
released train is scenery, not a rideable vehicle.

- Interact at a landing to call the lift. Step aboard and interact to travel.
  Hold Up or Down with Interact to choose a direction; without a direction, the
  lift continues the last direction or reverses at the ends.
- The lift carries passengers through the shaft without teleportation. You can
  walk or jump off. It resets to the yard when the room reloads; exterior
  call controls and a ladder between Yard and Bridge allow recovery.
- The maintenance trunk is on the west spire landing. A hidden route below the
  bridge holds a memory. Neither discovery is required to finish the chapter.
- Version 1 saves and recovery snapshots still load. A completed harbor beacon
  unlocks Transit automatically. Existing room numbers remain unchanged; the
  Keeper’s Workshop retains ID 4 and Transit uses ID 5. Signal and dispatch
  state are collected IDs. A bridge checkpoint restores to the deck, not to
  the yard beneath it.
- The transit vista, indicator panels and lift are original Canvas artwork; no
  new downloads or asset services are required.

Regression coverage includes old harbor saves, lift calls, boarding, travel
through three stops, reverse and dismount, the elevated checkpoint, and
dispatch prerequisites and persistence. Physical controller and touch-device
playtesting, broader campaign expansion, and original-source reconciliation
are still open.
