# JESSE.EXE — source audit, milestone 0

The workspace delivered to this run was a React 19/Vite 8/Tailwind 4 starter. The
only application code was `src/main.tsx` mounting `src/App.tsx` (an empty flex
container), a base stylesheet and the Vite type declaration. `public` held only
attributes and the starter favicon. No attachments were in the session inputs.
The supervised preview returned an empty `#root > div`. `pnpm build` passed
(16 modules). This was a functioning **web shell**, not a functioning game.

The saved parent of the managed Next/Payload transition is
`773c5d6e14addae12611403ac60e2b79ad520eb7`. It differs from the initial bootstrap
only in site metadata. A clean recovery without touching the worktree is
`git archive 773c5d6e14addae12611403ac60e2b79ad520eb7 -o ../starter.tar`.
There is no prior game revision here to recover. The new template's dot-grid
demo is not game content. Keep CMS and platform files intact.

## Parity matrix before development

| Domain | Recovered implementation | Reconciliation needed |
|---|---|---|
| Heroes / outfits / suits | No assets or definitions | Match IDs `jesse`, `nova`, `pixel`, `shiba` to supplied sheets and manifests when available |
| Frame registry / rig / props | No sprites, including Ideator | Check anchors, frame events, orientation, timing and directional coverage against originals |
| Levels / rooms / interactions / map | None | Names in the brief are an inventory, not known geography or routing |
| Missions / encounters / collectibles | None | Reconcile IDs, prerequisites, rewards and persistent flags before a source import |
| Input / physics / HUD / menus / audio | None | Defaults from the brief are not evidence of the original tuning or bindings |
| Persistence / settings / achievements | Zero known keys, versions or samples | Isolate the new namespace. No inferred migrations, no clearing storage |
| Career exhibits | No verified professional records | No invented employment, metrics or client claims |

## Priority order

1. **P0, blocked by missing input:** obtain the last playable archive, atlases,
   license notes, stage tables and scrubbed save fixtures; validate independently.
   Compare through adapters, not by replacing the new build or overwriting saves.
2. **P0, unblocked:** build a playable opening using new assets and the given
   identities; test the core loop, collisions, mission progression and recovery.
3. **P1:** inspect actual climbing, costume and equipment coverage; extend tests
   to hardware and representative browsers, then expand the world registry.
4. **P2:** prepare distribution only after content, IP, performance and QA gates.

Defects described in the brief are regression targets, not observed bugs in a
recovered build. All newly implemented geography, balancing, artwork and fiction
are new work pending reconciliation.
