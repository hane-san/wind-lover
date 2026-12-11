# Wind Lover — shared project instructions

Read [the owner's project brief](docs/PROJECT-INSTRUCTIONS.md) and [the current design](docs/DESIGN.md) before gameplay work. This file is the shared entry point for Codex, Claude and other contributors. `CLAUDE.md` points here rather than maintaining another specification.

## The game we are making

**「物悲しくも美しい遺構の世界を、馬で風を切り、弾幕を読み、弓でばしんと打ち抜けていく。」**

Make the act of travelling enjoyable: a comfortable gallop, beautiful regional distance, readable dodges and satisfying mounted archery. Central Asia is the main game; the connected Japan/SE Asia atlas is an optional journey with shared controls. A convincing five-minute ride matters more than adding kilometres or systems.

The current published game is the starting point. Improve it forwards; avoid rebuilding an obsolete motorbike, automatic-turret or extreme-speed prototype from historical notes. Current numbers describe a baseline, not a permanent design freeze. Within the authorised task, tune and experiment when doing so improves a clear player experience.

## How to choose an improvement

- Name the player benefit and the concrete situation that currently falls short. Check the actual game and source before assuming the cause.
- Prefer one coherent improvement that strengthens the travel–read–dodge–draw–hit–recover loop. Judge new scenery, enemies and effects by what the player sees, chooses and feels.
- Let enemy behaviour, sightlines, route choice and timing create variety. A higher projectile count, larger health pool or longer map alone does not establish more fun.
- Keep calm stretches rewarding, with slightly lively encounters. Use before/after observations to tune frequency; keep telegraphs, escape lanes, low-health respite and a satisfying bow answer.
- Treat an attractive change that obscures missiles, shakes the view, interrupts audio or introduces unexplained collisions as unfinished.
- Take routine implementation decisions and complete already authorised work. Do not add approval pauses for ordinary tuning or reversible fixes. Follow the current request/session for publication scope.

## Player-facing contracts

Preserve these benefits while improving their implementation; a deliberate redesign needs evidence that the replacement serves the current request.

- **Reins:** immediate sidesteps, a retained running line, soft accidental-exit support and an intentional held turn into branches/open country. Assistance yields to the rider. Never deform the physical world around a steering preference.
- **Bow:** independent movement/draw fingers; a clear small lock; a fixed supporting hand; a committed, forgiving draw; predictable nock steering; release at the last shown aim. Standard enemies have a strong one-arrow hit. Keep release, trail and impact distinct without interrupting the gallop.
- **Threats:** visible forward attackers, readable preparation, committed attack paths and genuine gaps. Walls, roofs and terrain stop attacks; hidden or destroyed sources cannot prepare phantom fire. Surviving enemies close into a more dangerous range rather than firing unexpectedly from behind.
- **Camera:** a stable, wide rear panorama, saved preferences, bounded anticipation and working roof/obstruction protection. A sightseeing glance yields immediately to input, aim or danger.
- **World:** locally distinctive terrain, architecture, road surfaces, skies and music. Every prop/constraint has a place in the landscape and a readable physical extent. Continuous surfaces, correct bridge levels, clear daylight openings and natural junctions matter.
- **Audio/UI:** music starts from the departure gesture by default and honours saved off/manual choices. Preserve continuous loops/fades, the shared context and cancellation. Keep travel, aiming and scenery readable with a restrained HUD; add a control only for a real player decision.

## Working in this repository

- Check the current branch, status and upstream revision; preserve the owner's and other contributors' work. Do not roll back to an older branch because its documents are easier to follow.
- The established working branch is `claude/hoverboard-prototype`; honour any branch requested for the task. GitHub Pages serves `main` at `/`, opening `prototype/`. Do not force-push or rewrite shared history. Open a PR only when requested.
- When publication is already authorised, complete the implementation, relevant checks, commit, integration and public verification without repeatedly asking. Otherwise report the concrete completed result within the requested scope. Include the session's applicable attribution in commits.
- Reply in clear Japanese unless asked otherwise. Match the current conversation's tone; report findings and limits plainly. English code/comments/docs/commits use British spelling.
- Follow [the development guide](docs/DEVELOPMENT.md) for the source map, running the game and selecting checks. Keep generation deterministic, geometry/collision publication atomic and effect/audio resources bounded.
- For Claude/Codex hand-offs, record the resulting behaviour, why it helps, changed baselines, evidence and remaining questions. Update the current design when its baseline changes; put chronological experiments in dated feature notes.

## Evidence and document precedence

Follow platform instructions and the owner's current request. Within the repository, use this shared brief and current design for intent, then inspect implementation and applicable tests for present behaviour. If behaviour violates the intended experience, fix the discrepancy; do not canonise a bug as design.

`docs/history/` and older dated feature notes explain previous decisions. Their obsolete values and roadmaps do not override the current brief. A historical harness that assumes a superseded specification needs a justified update, while keeping the original regression risk covered.

Run meaningful checks for the affected behaviour, including native input and ordinary-health riding when combat changes. Check rendered surfaces/screenshots when graphics change. Documentation-only changes need consistency, links and scope checks, not a full gameplay/audio run. Scripted survival, invulnerable density runs, recordings and software-WebGL timings each have different limits; never present them as human balance studies or real-phone FPS. See the development guide's validation matrix.
