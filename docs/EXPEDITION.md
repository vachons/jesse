# Expedition 0.1.0 — implementation handoff

## Architecture and content

`src/game/world.ts` defines the opening campaign and room registry; IDs, rather
than presentation strings, identify pickups, mission markers and persistent
encounters. `catalog.ts` holds hero tuning, tool and suit behavior descriptors and
input defaults. `sim.ts` advances at 60 fixed steps per second; `device.ts`
normalizes actions and synthesizes event sounds; `render.ts` interpolates actor
positions into a pixel-art Canvas 2D viewport. Scenery strips and prop sprites
are decoded once and culled by camera visibility. Collision uses the current
room’s bounded geometry array; large-world spatial indexing and streaming are
not implemented. React renders the static page shell and accessible DOM HUD
and dialogs, and only receives a sampled game snapshot, not every draw.

| Room | Playable objective | Not parity-verified |
|---|---|---|
| Verdant Pass (new Prologue) | Ravine jumps, workshops, weighted gate or switch, ladder lookout and trail encounter | Original Prologue layout, missions and rewards |
| Keeper’s Workshop | Enter from Verdant Pass, climb to the trunk, return to the corresponding door | Original interior pairing and art |
| Citadel Arrival | Board the moving deck, climb to both bells and open the route to Prism | Original Citadel stage layout and dependencies |
| Prism Workshop District | Ordered relays across terraces; disable the sentries to proceed | Original career and engineering content |
| Research Harbor | Board the ferry, traverse the dock and climb to the signal beacon | Original harbor map and transportation systems |

All other regions named in §16 of the brief are backlog entries, not playable
locations. Their stage/room inventory, original unlock rules, and any additional
source regions cannot be audited until the original project is supplied.
Professional content is deliberately fictional and makes no biographical or
employment claims.

## Art, animation, and audio provenance

| Runtime asset | Reproduction / source |
|---|---|
| `public/game/valley.png`, `meadow.png` | New generated landscape and isolated scenery, source images in `art/masters/{vista,field,oak}.png`, prepared by `art/prepare.py` |
| `public/game/avatar.png`, `icons.png` | New generated portrait and inventory object sheets, source images in `art/masters/{avatar,icons}.png`, cropped and packed by `art/prepare.py` |
| `public/game/crew.png`, `src/game/pins.json` | Newly drawn sprites and attachment pins from `art/actors.py`. Regenerate with Python and Pillow. |
| City, interior, water, creatures, and effects | Original Canvas shapes in `render.ts`, layered with scenery art |
| Jersey 10 | Google Fonts distribution; `public/game/OFL.txt` includes the license |
| Sound | Original Web Audio oscillator/noise event cues; no external samples or commercial music |

Each of the four heroes has 56 non-blank cells in a 56×56 atlas grid. Pins are
ordered head, primary hand, secondary hand, primary foot, secondary foot,
backpack; they are cell-local coordinates. The engine switches state for idle,
run/sprint, crouch, ascent/apex/fall, land, strike/fire/power, hurt, push and
climb. Horizontal travel uses mirrored cells where supported. Climbing is
rear-facing and uses cells 32–39, distance-based frame advance, reverse on
descent, stationary hold, and jump dismount. All 32 climb cells were
checksum-checked for distinct artwork within their respective eight-frame
cycles. Outfit color changes use palette swaps and attached gear, not fully
redrawn costume geometry. Woo’s gear and proportions are authored separately.
No claim is made that the missing supplied Jesse Ideator sheet was integrated.

In development, append `?studio` to `/` and use **Game Studio** in the footer
for frame stepping, a live selected actor preview, pins, and runtime telemetry.
It is not a complete asset, level, building, food or mission editor. No general
rig editor is supplied. Additional animations, direction-specific costumes,
horizontal climbing and complete attachment coverage remain open.

Generated assets should receive a rights and release review before commercial
distribution. These files are newly created; they do not attest to rights in
any prior JESSE.EXE source material.

## Save contract

Version 1 is owned by the game, not a recovered source format. See
`src/game/save.ts` for the allowlist, valid region/checkpoint combinations,
collection IDs, equipment, preferences and validation. The primary browser key
is `jesse.definitive.save`; the previous valid snapshot is kept as a recovery
copy. An unsupported save version is not overwritten during normal autosave.
Export/import uses the same versioned format and import/restore asks before
replacing progress. Movement and transient combat state are not persisted;
respawn resumes on checkpoint geometry. Persistent rewards key off one-time
IDs and survive reset of transient world state.

The `expedition-backups` Payload collection is append-only at runtime. Public
collection CRUD is denied unless a server action provides the capability
context; a recovery-code digest scopes the read to one record. No user accounts,
public leaderboards or online dependencies are required. The raw recovery code
is shown to its creator and not persisted in Payload. The optional backup is not
linked to a local device; recovery requires the code. No editorial starter
documents are needed. Operational retention/rate limiting should be reviewed
before public release.

## QA matrix and continuation point

| Scenario | Environment / evidence | Result |
|---|---|---|
| Run, jump, climb forward/hold/reverse/dismount (four heroes) | Node tests; eight runtime frame indices observed per hero | Passed |
| Twelve suit activations and cooldown | Node tests; energy and effect registration | Passed; full context-specific effects coverage pending |
| Opening ravine, buffer, coyote, variable jump, platform ride | Node tests using movement input and real collision | Passed |
| Weight opens gate; closed gate blocks; alternate switch opens | Node tests; fixed overshoot and unsafe proximity check | Passed |
| Room dependencies through beacon; interior return; no duplicate trunk loot; food consumption | Node simulation tests, interactions invoked directly | Passed; not an end-to-end human or physical-device playthrough |
| Registry spawn floors, ladder endpoints, target indices and unique item IDs | Node invariant test | Passed |
| Corrupt local save recovered; unknown version preserved | Node tests with storage adapter | Passed |
| Initial browser scene, move and collect a coin, saved hero and Field outfit, locked Citadel selection | Make Chromium preview with synthetic input and DOM checks | Passed |
| Create and retrieve recovery snapshot | Make preview Settings with live Payload; no recovery code recorded here | Passed for lookup; replacing live progress was not necessary for this check |
| Worst-case performance, long play sessions, native input, representative hardware | No external benchmark data | Not verified |

Next iteration: import source materials in a separate branch and compare them
to `BASELINE.md`; verify the supplied climbing sheets and attachments in the
actual renderer; run full keyboard, touch, and controller campaigns; broaden
route and enemy behavior tests; then author additional regions through the same
registry. Do not bulk-create empty worlds to inflate coverage.

## Export and release checklist

- **Browser source:** retain this repository, lockfile, `src/game`,
  `public/game`, art sources and test commands. Use `git archive HEAD` for a
  tracked-source snapshot. Keep Payload/Figma credentials out of exports.
- **Desktop plan:** adapt the portable simulation, renderer, input and art to
  a standalone browser shell that replaces the optional server actions with a
  save-provider interface. Evaluate Tauri vs. Electron with real full-scene
  frame timing, gamepad, resizable/fullscreen, startup, installer and crash
  recovery tests before choosing. Implement atomic file saves and migration
  fixtures in the desktop shell.
- **Steam:** use a developer account and external Steamworks SDK tooling only
  after builds, offline behavior, recovery and input testing pass. Achievements,
  Steam Cloud, achievements art, depot builds and publishing are not wired.
- **Commercial release gates still open:** full campaign, original source
  parity/licensing, all animation variants, controller and accessibility
  certification where relevant, performance budgets on target hardware,
  localization, mature audio/music direction, store materials and playtests.
  Capture screenshots and trailer shots from actual running game: waterfall
  vista, rooftop bells, ferry crossing, crew suits, and beacon restoration.
