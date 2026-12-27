# JESSE.EXE — Definitive Edition

**Browser development build · Expedition 0.2.0**

The game opens directly in Verdant Pass. Cross the ravine, visit the keeper’s
workshop, open the trail gate, ring the Citadel’s sky bells, tune the Prism
relays and light the signal in Research Harbor. Then ride the three-stop lift in
Prototype Transit Loop and realign the signals to reopen the line. Switch between Jesse, Selam,
Elias and Woo at any point from the Crew menu. The world and its story are
new work based on the brief, not a migration of the unavailable original.

## Run and test

- **Make:** Open the preview at `/`. The game requires no account.
- **Development:** With the repository’s Node and pnpm versions, run
  `pnpm install --frozen-lockfile`, then `pnpm dev` outside the managed preview.
  The Next/Payload shell requires the managed runtime configuration; the
  standalone simulation and its tests do not.
- **Tests:** `node --test tests/expedition.test.ts`, then `pnpm exec tsc --noEmit`.
- **Production verification in Make:** `figma make verify-deploy`. `/` is a
  static page; its browser game fetches no campaign records. Only optional
  backup actions use Payload.

## Play

| Action | Keyboard |
|---|---|
| Move and climb | WASD or arrows |
| Jump / dismount | Space, hold for more height |
| Sprint / crouch | Shift / Down |
| Ground strike | Down while descending with Jump held |
| Interact / use tools | E / X |
| Fire / suit power | P / Q |
| Map / pause | M / Esc |

In Settings, see bindings, remap keys, enable an assist that extends jump
forgiveness and reduces damage, adjust sound and visual effects, or enable touch
controls. Standard-mapped controllers can move, jump, aim attacks by facing,
interact, use abilities and navigate dialogs. Physical controller and mobile
device testing remain open.

Progress is stored in this browser, with a previous local snapshot available
for recovery. Export a save file before clearing browser data. Optional online
backup creates a private recovery code; keep it somewhere safe. It is not
automatic sync or a Steam save.

## Development handoff

- [Source audit and parity](docs/BASELINE.md)
- [Architecture, registries, save contract, QA, and release gates](docs/EXPEDITION.md)
- [Transit Loop: traversal, compatibility, and checks](docs/TRANSIT.md)

**0.2.0** adds Prototype Transit Loop, a call-and-ride lift, and compatibility
with completed harbor saves.

**0.1.0** establishes the opening expedition, original
artwork, fixed-step simulation, crew and gear systems, and recoverable saves.
No original project versioning convention was available to carry forward.
