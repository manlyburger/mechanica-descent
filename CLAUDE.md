# Mechanica Descent

Phone-first roguelike card game. TypeScript, React, Vite. This repository is public.

## Commands
- Setup: `npm ci`
- One suite: `npx vitest run brief1` (any part of a file name in `src/game/tests/`)
- Full set (548 tests, about 2½ minutes): `npm test`
- Type check and build: `npm run build`
- Balance: `npm run sim`
- Pictures, after a build: `python3 tools/look.py index.html title` (tablet, phone and phone-landscape, into `look/`; `--js` runs a step first)

## Rules of this codebase
- Every value a brief marks TUNE LATER is a field in `RULES` in `src/game/data.ts`.
- The rules in `src/game/` know nothing about the screens in `src/ui/`.
- Saves and run codes from earlier versions must keep loading.
- Armor takes 1 per point off every separate hit.
- Report simulation numbers with any balance change.

## Direction to hold
- The heart of a run is "go deeper or get clean": an open-ended descent with Decon checkpoints.
- RA-RE appears only in special places for now: Jubey's Nightmare cards and his machine. Never in ordinary encounters.

## How to run a slice
1. **Say the plan in a sentence or two, then build the whole slice.** Rules, models, interface, sound and tests together, in one pass. Give a short update when a major part starts or the plan changes.
2. **Read narrowly.** Start with the file table at the top of `DESIGN.md`. His briefs are in `docs/briefs/`.
3. **Look at it before calling it done.** Take the pictures below at tablet and phone size, open them, and fix what is wrong. Check for: the player or a target hidden behind the interface, text cut off or overlapping, panels covering controls, large empty areas, models clipping or floating.
4. **Building from Anthony's art:** render the model from the drawing's angle, put the two side by side, list the differences in shape, proportion, joints and colour, fix them, and render again. His written corrections beat the picture. Never swap in a design of your own.
5. **When the slice is mainly visual,** spend the extra effort: make the visuals look better, beyond merely correct.
6. **Keep checks fast.** Run the ones for what you changed while working and the full set once before a merge. Run independent suites side by side. Never drop a check, loosen it or re-record a baseline just to get a pass.
7. **Report plainly:** what works, what was not tested, and what you guessed. Headless runs use a software renderer, so they say nothing about frame rate or feel on a real iPad.

## Notes and permissions
- Keep Anthony's prompts and later amendments word for word in a source appendix, apart from interpretation and implementation decisions.
- Mark invented numbers, names and lines as placeholders. Do not settle open canon; list it as a question.
- Work on a branch. Merge to `main`, publish or replace a hosted page only when he asks.
