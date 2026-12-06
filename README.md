# Mechanica Descent

Mobile-first roguelike card game. Ivory rig, abandoned halls, Decon Bay.

Play: https://manlyburger.github.io/mechanica-descent/

```bash
npm install
npm run dev        # play locally
npm test           # engine tests
npm run sim        # balance sim (default 2,000 bot runs per row)
npm run build      # typecheck + production build
```

Design and build notes: [DESIGN.md](DESIGN.md).

## Tentative in v1.4 (service record and run codes)

First picks, all easy to change. Numbers are in `RULES` (`src/game/data.ts`), lines in `src/game/record-text.ts`.

- **Packages:** Salvor's Satchel (reach Level 2: Scrap Shepherd + 2 Scrap), Warden's Kit (take anything into custody: Clampjaw + Lockbands + 2 Scrap), Veteran's Rig (walk out clean once: +1 max HP). Each replaces the Lootbox, Mine or Robobuddy; none adds to them.
- **Guardian memory lines:** eight lines, one per guardian for "you beat it" and "it beat you". Text only.
- **A run loaded from a code** counts on your record when it ends, even if someone else started it.
- **The record stays in this browser;** a record code carries it to another device.
- **One aside slot:** loading a code mid-run keeps your run aside; Back to my run restores it and drops the code's run.
