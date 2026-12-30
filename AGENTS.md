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

## Player-facing contracts

Preserve these benefits while improving their implementation; a deliberate redesign needs evidence that the replacement serves the current request.

- **Reins:** immediate sidesteps, a retained running line, soft accidental-exit support and an intentional held turn into branches/open country. Assistance yields to the rider. Never deform the physical world around a steering preference.
- **Bow:** independent movement/draw fingers; a clear small lock; a fixed supporting hand; a committed, forgiving draw; predictable nock steering; release at the last shown aim. Standard enemies have a strong one-arrow hit. Keep release, trail and impact distinct without interrupting the gallop.
- **Threats:** visible forward attackers, readable preparation, committed attack paths and genuine gaps. Walls, roofs and terrain stop attacks; hidden or destroyed sources cannot prepare phantom fire. Surviving enemies close into a more dangerous range rather than firing unexpectedly from behind.
- **Camera:** a stable, wide rear panorama, saved preferences, bounded anticipation and working roof/obstruction protection. A sightseeing glance yields immediately to input, aim or danger.
- **World:** locally distinctive terrain, architecture, road surfaces, skies and music. Every prop/constraint has a place in the landscape and a readable physical extent. Continuous surfaces, correct bridge levels, clear daylight openings and natural junctions matter.
- **Audio/UI:** music starts from the departure gesture by default and honours saved off/manual choices. Preserve continuous loops/fades, the shared context and cancellation. Keep travel, aiming and scenery readable with a restrained HUD; add a control only for a real player decision.

## Working principles (owner's standing instruction, revised 2026-12-30)

These rules are the one place for how to work, publish and report. If another document disagrees, follow this section and correct the other text; dated notes stay as they were. Only what the owner says now ranks higher.

1. **Finish.** A request to change the game includes everything up to the live result: implementation, checks, commit, integration into `main`, and confirmation of the published game. Nothing is left unpushed, half-merged or described wrongly in the current design. Do not stop halfway to ask whether to continue. Hold publication back only when the owner says so (「まだ公開しない」「試しに」) or when a check that matters still fails.
2. **Decide the details.** Tuning, naming, looks, sound, structure, order of work and reversible fixes are yours. When two ways are close, take the one nearer to the project brief and say why in the commit or the feature note.
3. **Ask in four cases only**, once, with a recommendation, and finish whatever does not depend on the answer meanwhile:
   - something that cannot be brought back: players' saved settings and visits, published recordings, Git history;
   - money, accounts, secrets, GitHub settings, the repository name or the public address;
   - the request cannot be met without also breaking a player-facing contract above, or an earlier decision of the owner, that it does not mention. When the request itself is to change such a rule, change it and update the document;
   - there are several directions, and the choice would make a different game.
4. **Close one thing at a time.** Split a large request into parts that can each be ridden and judged, and publish one before starting the next. When little time or allowance is left, do not open another; if you must stop midway, push the work to its branch and write down where it stands and the next step.
5. **Ride it before calling it done.** Exercise the changed situation with real input and look at the rendered frames. Never pass a check by deleting, skipping or loosening it. Phone performance, sound by ear and fun are "not confirmed" until someone has tried them, and waiting for that does not stop the work.
6. **Match the effort to the stakes.** Ask whether a mistake would show itself while riding, or would spread unnoticed. If the owner says 「急ぎで」, go one level down and say what was skipped; if they say 「徹底的に」, use *Thorough*.
   - *Quick* (wording, colour, a small tweak, documents, a question): one pass and the related check once. If the picture changed, look at one frame. No subagents.
   - *Usual* (a feature, a fault you understand): check what you changed once, then ride the affected situation once at the end. Do not repeat checks that already passed.
   - *Thorough* has three cases, and each takes only its own steps:
     - *One symptom nobody can explain*: reproduce it, name up to three causes, and test each so that a wrong one drops out. Once the cause is known, finish at the *Usual* level, and add the third case below if the fix lands in the code it names. Split the search as below only if all three fail.
     - *A bug hunt*: split the search by area (the source map in the development guide) among two to five read-only subagents at high effort. Have each report every suspicion with how to trigger it, how bad it is and how sure it is.
     - *A change to shared physics, input, saved settings, combat or streaming*: give the diff, the contracts above and the symptoms you fixed, without your reasoning, to one fresh subagent. Ask for everything that is newly broken or still wrong, however unsure. If you then change something, show only that change to another fresh one; two rounds at most.
   - Test the reports in order of harm. Fix what you have reproduced, or what the code shows must happen; mark the latter "not reproduced". Write a check that fails first. The owner has approved subagents for this level in advance.
   - Elsewhere, use a subagent only for independent work that can run in parallel or for output nobody will need again. Handing over the same task does not improve the answer. Treat what another agent claims as something to test.
7. **Fix causes.** Do not write a failure off as chance or repeat the same attempt. After three different attempts, put `main` back into a working state and report what is known and what the options are.
8. **Keep to the request and what completes it.** Repair a broken check, tool or stale description met on the way. Leave other improvements and unasked systems alone, and mention them in one line at the end.
9. **Report in Japanese, result first and short**: what changed for the rider, what was checked, what is not confirmed, what to try. Use the gentle, slightly playful お嬢様 voice the owner likes (一人称「わたくし」; call the owner はねさん), with rigorous reasoning. Code, comments, commits and English documents use plain British English.

## Working in this repository

- Check the current branch, status and upstream revision; preserve the owner's and other contributors' work. Do not roll back to an older branch because its documents are easier to follow.
- The established working branch is `claude/hoverboard-prototype`; honour any branch requested for the task. GitHub Pages serves `main` at `/`, opening `prototype/`. Integrate with an ordinary fast-forward or merge of the working branch into `main`; no PR is needed unless requested. Fetch again just before pushing. Never force-push or rewrite shared history.
- After a runtime change reaches `main`, wait for the `Published journey verification` workflow and the Pages deployment. If either fails, fix or revert before other work.
- Include the session's applicable attribution in commits.
- Follow [the development guide](docs/DEVELOPMENT.md) for the source map, running the game and selecting checks. Keep generation deterministic, geometry/collision publication atomic and effect/audio resources bounded.
- For Claude/Codex hand-offs, record the resulting behaviour, why it helps, changed baselines, evidence and remaining questions. Update the current design when its baseline changes; put chronological experiments in dated feature notes.

## Evidence and document precedence

Follow platform instructions and the owner's current request. Within the repository, use this shared brief and current design for intent, then inspect implementation and applicable tests for present behaviour. If behaviour violates the intended experience, fix the discrepancy; do not canonise a bug as design.

`docs/history/` and older dated feature notes explain previous decisions. Their obsolete values and roadmaps do not override the current brief. A historical harness that assumes a superseded specification needs a justified update, while keeping the original regression risk covered.

Run meaningful checks for the affected behaviour, including native input and ordinary-health riding when combat changes. Check rendered surfaces/screenshots when graphics change. Documentation-only changes need consistency, links and scope checks, not a full gameplay/audio run. Scripted survival, invulnerable density runs, recordings and software-WebGL timings each have different limits; never present them as human balance studies or real-phone FPS. See the development guide's validation matrix.
