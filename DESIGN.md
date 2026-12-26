# Mechanica Descent — build notes (v1.9)

Rules, numbers and card text live in `src/game/data.ts`. Every value the briefs mark TUNE LATER is a field in `RULES`.

| File | What it holds |
| --- | --- |
| `src/game/data.ts` | Rules, unit stats and tags, all card definitions, variants |
| `src/game/text.ts` | Original story and choice text, verbatim |
| `src/game/state.ts` | State shape and actions |
| `src/game/core.ts` | Damage, destruction, wreckage, Leech, reactions, ally and enemy behavior |
| `src/game/cards.ts` | Playing cards, unit commands |
| `src/game/events.ts` | Wrong Hallway and its rooms, Patient Machine, Assembly Yard, Drone Remembers |
| `src/game/engine.ts` | Room flow, Decon, turns, reducer, legal actions, QA hooks |
| `src/game/bot.ts` | Heuristic bot (sim) and random bot (fuzz) |
| `src/game/capture.ts` | Restraint integrity, Clampjaw, Lockbands, Containment Pod, custody, Memory Tap |
| `src/game/pursuit.ts` | Melee closing, ejection and capsules, the five R-8 chassis, Kilnheart's reactor, Bishop's orders |
| `src/game/team.ts` | Relay Section R-8's persistent state: pilots, coordination, replacements, pursuit endings |
| `src/game/story.ts` | Custody, the R-8 episodes and negotiation, The Prisoner That Repairs Itself |
| `src/game/team-text.ts` | R-8 radio dialogue (verbatim from the brief) and the Prisoner's screen tells |
| `src/game/pilots-data.ts` | Pilot items, specializations, personalities, frame faults, every pilot tuning value (`PR`) |
| `src/game/pilots.ts` | Pilot records, stats, levels, equipment, loyalty, custody strain, assignments, pilots in fights |
| `src/game/pilot-events.ts` | Empty-Cockpit Mech, Suspicious Cargo Above, Fleeing Pilot |
| `src/game/gear.ts` | Enemy equipment cards, enemy magazines, Observation checks, equipment salvage |
| `src/game/recovery.ts` | The post-combat recovery screen: escape pods and their occupants, Robobuddy reconstruction, abandoned frames |
| `src/game/nightmare.ts` | Nightmare Rooms: Threat bands, severity, the six rooms, outcome odds, persistent consequences, the Dead Frame, CASKET-13, ASHMOUTH, transmissions |
| `src/game/parts.ts` | Part damage on enemy machines, cover, range across the lane, shifting along your own line |
| `src/game/restraint.ts` | Restraint items as capture tools: odds, binding, bound captives |
| `src/App.tsx` | App shell: save/load, the HUD, which screen is showing |
| `src/ui/` | One file per screen: `Battle`, `Token` (unit tiles and status), `Route`, `EventPanel`, `Between` (salvage, reward, Decon, Tech Stop, end), `Start`, `Help`, `Crew`, and `shared` (cards, chips, the log) |
| `src/game/stalkers.ts` | Threat stalkers: creation, level, movement, interception, elimination, orange route snippets |
| `src/game/levels.ts` | v1.0 dungeon levels: the four levels, their hazards, guardians and the route strip |
| `src/game/movement.ts` | v1.0 enemies that walk: Scout flanks, Shield Mech cover, melee chases |
| `src/ui/art.tsx`, `src/art/` | v1.0 card art: placeholders, and drop-in pictures from `src/art/cards` and `src/art/units` |
| `src/ui/shiftPreview.ts` | v1.1 what a shift of Jubey would change, read from the plans already announced |
| `src/game/workshop.ts` | v1.3 capture and workshop refit loop: scram fuses, towing and precision strips, hardpoints, the Tech Stop workshop, capture-rig upgrades |
| `src/game/record.ts`, `src/game/record-text.ts` | v1.4 service record: what carries between runs, the starting packages it opens, and the guardians' memory lines |
| `src/game/savecode.ts` | v1.4 run codes: a run, a seed or the record packed into text and back |
| `src/ui/Record.tsx`, `src/ui/Codes.tsx` | v1.4 the record on the title, loadout and end screens; the codes panel |
| `src/game/mt.ts` | v1.5 the Mechanica Tactical card set: its targeting, its hooks into damage, aim, armor, cover and the enemy turn, and how each card plays |
| `src/ui/theme.css` | v1.5 design tokens (colours, fonts, sizes, skew) and the two themes, Descent and Seabase |
| `src/ui/prefs.ts` | v1.5 screen settings (theme, text size, attack lines, motion) and the build number shown in Settings |
| `src/ui/Hud.tsx` | v1.5 the top bar (brand, room and level, gauges, panel buttons) and the Settings panel |
| `src/ui/Icons.tsx` | v1.5 the line icon set |
| `src/ui/legacy.css` | v1.5 styles for the screens the overhaul did not redraw (crew, codes, workshop, record, help), pointed at the new tokens |
| `src/game/giants.ts` | v1.6 the three wreck giants: their layouts, plans and marks, how damage reaches them, their acts, falling and leaving |
| `src/game/dragon.ts` | v1.6 dragon tokens and RA-RE's machine: the drop odds, the side dice, spins and what each pays |
| `src/ui/Giants.tsx` | v1.6 the giants drawn across the enemy lane, and their arrival scenes |
| `src/ui/Machine.tsx` | v1.6 RA-RE's machine, its reels, and the two jackpot scenes |
| `src/ui/v16.css` | v1.6 styles for giant lanes, marks on your line, arrivals, the machine and the jackpots |
| `src/game/map.ts` | v1.7 the dungeon map's record: each room's two halls, the one taken, what happened in it, what followed, and the halls passed by for a later ability |
| `src/ui/DungeonMap.tsx` | v1.7 the isometric map: floor plates, cutaway rooms, stairs; the route screen's level map and the full map |
| `src/ui/v17.css` | v1.7 styles for the map |
| `src/game/content18.ts` | v1.8 elite pack mechs, hall hazards, and going back to a missed hall (Returns from cards and items) |
| `src/ui/sound.ts`, `src/ui/soundCues.ts` | v1.8 sound synthesized in the browser, and which change in the game plays which sound |
| `src/ui/v18.css` | v1.8 styles: elite flags, hazard lines, the Go back list, the Wrong Hallway on the map |
| `src/game/content19.ts` | v1.9 card upgrades at the Tech Stop's bench, and relics that last the run |
| `src/ui/v19.css` | v1.9 styles: upgraded cards, the bench, relics |
| `src/game/tests/` | 591 tests: the briefs' scenarios, invariants under random play, save/reload |

## What v1.9 adds

Prompt 25 updated the playable page to v1.8, then picked options 11 (card upgrades) and 12 (relics) from the content list. Names, lines and numbers are placeholders; the numbers are TENTATIVE fields in `RULES`.

### Card upgrades

- **The bench:** each Tech Stop has a bench. Upgrade one card a stop, for Scrap: 4 for the first of the run, 1 more for each after (`upScrap`, `upScrapStep`). Each card can be upgraded once. Temporary and unplayable cards cannot.
- **What an upgrade does depends on the card:**
  - **Attacks:** +1 damage on each hit on an enemy (`upDmg`).
  - **Defenses:** +2 Block (`upBlock`).
  - **Everything else:** costs 1 less Energy, or, if it already costs nothing, draws 1 when played.
- **On the card:** a "+" after its name and a gold line saying what the upgrade does. A cheaper cost shows in green.
- This is separate from the older rebuild into a variant (Salvage Leech and others), which stays as it was.
- **The bot** upgrades once its next Energy step is bought, attacks first.

### Relics

- **Where they come from:** beating a level's guardian, or bringing down a wreck giant, gives a relic you do not have yet. It is picked on side dice, so the rest of the run rolls as before.
- **Where they show:** a "Relic found" panel at that room's reward, and a gold chip for each relic under the top bar for the rest of the run.
- **The nine:**
  - **Reinforced Hull Plate:** Jubey's max HP +2.
  - **Spare Capacitor:** +1 Energy on the first turn of every fight.
  - **Salvager's Hook:** +1 Scrap after every fight won.
  - **Threat Damper:** Threat drops 1 at the start of every room.
  - **Lucky Reactor Chip:** Reactor Salvage drops 10 points more often.
  - **Field Kit:** repairs Jubey 1 at the start of every fight.
  - **Lead Lining:** every Contamination gain is 1 smaller.
  - **Old Map Fragment:** a Return at once.
  - **Hunter's Mark:** elites pay +2 Scrap more.

### Sound

A shimmer and a bell when a relic is found; an anvil ring at the bench.

### A test that changed

v1.7's test "the map never changes play" stopped holding when the bot found the Old Map Fragment. Going back to a missed hall (v1.8) reads the map, so with the map wiped there was nothing to go back to. The test now checks what is still true by design: with no Return to spend, writing the map changes nothing. It no longer covers runs with Returns.

### Open questions

- Should relics also come from the machine's hoard, Nightmare Rooms, or the Tech Stop for a price?
- Should upgrades be one per Tech Stop, or as many as you can pay for?
- Should some cards get their own upgrade instead of the general one?
- Relic names and effects are placeholders.

### Balance

`npm run sim` (2,000 runs a line), share of runs that reach the first Decon:

| Bot | v1.8 | v1.9 |
| --- | --- | --- |
| Passive | 51.0% | 51.0% |
| Careful + Lootbox | 65.2% | 65.2% |
| Careful + Mine | 68.8% | 68.9% |
| Careful + Robobuddy | 71.0% | 71.0% |
| Careful + Satchel | 72.0% | 72.0% |
| Careful + Warden | 59.4% | 59.4% |
| Careful + Veteran | 69.5% | 69.5% |
| Careful, no machine cards | 67.9% | 67.9% |
| Greedy | 68.5% | 68.3% |

- **The first leg is unchanged:** relics come from guardians and giants, and the bot buys Energy before using the bench.
- **Deep runs are easier.** Clean after two legs is 34.0% (30.9% in v1.8), and after three legs 21.9% (19.6%). That is relics and upgrades doing what they are for.
- **The first try** let the bot use the bench before buying Energy. Greedy then fell to 62.4% at the first Decon. The bot's order was changed, not the rules.
- **Per run** (40 runs a line):

  | Bot | Upgrades | Relics |
  | --- | --- | --- |
  | Careful, two legs | 0.07 | 0.90 |
  | Greedy, three legs | 1.40 | 1.80 |

### Checked

- **Tests:** 591 pass. The 11 new ones in `v19.test.ts` cover:
  - **Upgrades:** what each kind does; one a stop at a rising price; never twice, never outside a Tech Stop; the attack bonus on a real play; the defense bonus only while played; saves; the bot at the bench.
  - **Relics:** sources and no duplicates in real runs; each one-time relic; Lead Lining; the Capacitor and the Damper; saves and old saves.
- **`npm run build`** passes.
- **Looked at in headless Chrome** at phone size: the bench, a hand of upgraded cards with the Capacitor's Energy, and a reward with a relic found.
- **Not tested:** a real iPad; how the new sounds sound.

## What v1.8 adds

Prompt 24 picked five things from the content list: return cards and items (1), the Wrong Hallway's branch on the map (2), elite packs (6), hazard rooms shown on the map (7), and sound (17). Every name, line, number and sound here is a placeholder; every number is a TENTATIVE field in `RULES`.

### Going back to a missed hall

- **Returns** let you go back through a hall you passed by. Anthony's answer: advanced cards and items give them, one, two or more at a time.
  - **Retrace** (rare card, 1 Energy, exhausts): draw 1 and gain a Return.
  - **Survey of the Old Route** (rare card, 2 Energy, exhausts): gain 2 Returns.
  - **Backtrace Spool** (Tech Stop item, 3 Scrap): 1 Return.
  - **Pathfinder Core** (Tech Stop item, 6 Scrap): 3 Returns.
  Cards' Returns are spent first, then items' charges. An item is gone once its charges are.
- **Between rooms,** with a Return, the route screen lists each hall you passed by: the pack that waited there and its hazard. A gold chip in the top bar counts your Returns.
- **Going back:** you fight what waited behind both halls then. A red hall adds one Light and its chance of a crazy mech. The hall's hazard comes with it. There is no Nightmare card, giant or guardian.
- **Then** the reward, and you are back at the same room's two halls. It does not count as a room deeper (a guess: see the open questions). Each missed hall can be gone back to once.
- **On the map,** a hall gone back to is lit with a gold dashed edge, and its card tells what happened there.

### The Wrong Hallway on the map

Its rooms branch off the hall it opened from, as small violet rooms. A normal hall's branch runs off the back of the floor. A red hall's drops below the floor's front edge, clear of the level's name. Their cards name them.

### Elite pack mechs

- **When:** from room 5, a basic pack mech (Light, Scout, Gunner, Shield, Mortar, Level 2) may come in elite. The chance is 6%, plus 2 points a room deeper, up to 30%. At most one per pack, or two from room 13.
- **The twists:**
  - **Plated:** +1 armor.
  - **Ace:** hits 1 harder, and has +2 HP.
  - **Volatile:** when it goes, it deals 2 to whatever of yours stands in its column.
  - **Patched:** mends 1 after each of its turns.
- **Reward:** each pays +2 Scrap when it goes.
- **On the board:** its tile has a gold edge and a flag with its twist. The log names it when the pack comes in.
- **The dice:** elites are rolled on side dice, so the rest of the run rolls as it did.

### Hazards in the halls

- **When:** from room 2, each hall may carry a hazard: 20% for the normal hall, 32% for the red hall. Never the level's own hazard.
- **The hazards:**
  - **Live press:** the Fabrication Floor's press.
  - **Coolant fog:** the Coolant Galleries' aim rule.
  - **Seepage:** +2 Contamination.
  - **Blackout:** you cannot see what the enemy plans.
  - **Parts cache:** +3 Scrap when the room is clear.
- **Where they show before you choose:** on the hall's button, and as a sign in the hall on the map.
- **In the fight:** a chip in the lane heading. The map keeps both halls' hazards.
- **The dice:** hazards are rolled on side dice too.
- **Blackout** only hides plans on screen. The bot still reads them, so the sim says nothing about it.

### Sound

- **Synthesized in the browser** (Web Audio). There are no sound files.
- **What plays:**
  - a quiet tap on every button;
  - a door as a fight starts;
  - card plays, hits, kills, and a heavier hit when Jubey is hurt;
  - a chime at your turn, a rising run at a reward, a pad at the Decon Bay, and a long fall at death;
  - a rumble and slam when a giant arrives, and a call when an elite is in the pack;
  - the map's door when you choose a hall, and a rewind when you go back;
  - the machine's reels, a coin shower for the hoard, and a roar for RA-RE WAKES.
- **The hum:** a low hum runs under the whole descent.
- **Settings:** a Sound section with Sound on/off, Hum on/off, and a volume slider. Sound is on by default; browsers wait for the first tap before any plays.

### Also fixed

The dragon chip and the new Returns chip sat at the end of the top bar's row of gauges. On a phone that row scrolls sideways, so both could be out of sight. They now come right after the hull.

### Open questions

- Does going back count as a room deeper? It does not, for now.
- Should Returns be offered as rewards more often than other rare cards, or only from the Tech Stop?
- Should going back cost something more: Threat, Madness, or a turn of the giant's clock?
- Elites' and hazards' names and numbers, and every sound, are placeholders.

### Balance

`npm run sim` (2,000 runs a line), share of runs that reach the first Decon:

| Bot | v1.6 | v1.8 |
| --- | --- | --- |
| Passive | 49.6% | 51.0% |
| Careful + Lootbox | 64.6% | 65.2% |
| Careful + Mine | 69.3% | 68.8% |
| Careful + Robobuddy | 71.2% | 71.0% |
| Careful + Satchel | 71.4% | 72.0% |
| Careful + Warden | 58.8% | 59.4% |
| Careful + Veteran | 69.8% | 69.5% |
| Careful, no machine cards | 67.5% | 67.9% |
| Greedy | 68.2% | 68.5% |

Clean after two legs is 30.9% (29.7% in v1.6), and after three legs 19.6% (20.3%). Every line moves by under 1.5 points: inside the noise. In the first leg, hazards are mostly mild and the cache pays. Elites start at room 5. The bot only gets Returns from rare cards and items.

In 60 deep bot runs given 2 Returns at room 3 (a smoke test), there were:
- 39 elites (Volatile 11, Patched 12, Plated 9, Ace 7);
- 98 hall hazards in fights;
- 94 halls gone back to;
- Wrong Hallway branches in 24 runs.

### Checked

- **Tests:** 580 pass. The 18 new ones in `v18.test.ts` cover:
  - **Elites:** their odds; each twist; basic mechs only, never over the cap, on side dice; the pay and the Volatile blast; the Patched mend; elites in real runs.
  - **Hazards:** none before room 2; never the level's own, on side dice; the hall taken bringing its hazard; the map keeping both; the cache paying; the fog.
  - **Going back:**
    - both cards, and items' charges;
    - offered only between rooms, with a Return, for missed halls;
    - the whole visit and the return to the same room's choice, with the map written;
    - never twice, never without a Return;
    - the bot using Returns, and a mid-visit save.
  - **Wrong Hallway:** branches in real runs.
  - **Saves:** an old save playing on.
- **`npm run build`** passes.
- **Looked at in headless Chrome** at phone and tablet size:
  - the route with both hazards and the Go back list;
  - a Blackout fight with two elites;
  - the full map with a hall gone back to and two Wrong Hallway branches.

  Fixed on the way:
  - elite names cut off (the twist moved into the flag);
  - a flag running into the next tile;
  - a red hall's branch over the level's name;
  - the hidden chips.
- **Not tested:**
  - sound on a real device. Headless runs are silent, so nothing here proves how it sounds or how loud it is. iPads may follow the mute switch.
  - a real iPad at all.

## What v1.7 adds

The map from Prompt 22: a stacked, dungeon-style isometric map that fills out as rooms are decided. The hall you took is lit; the hall you passed by stays, darkened and faded. A later ability may take you back to them.

### How it looks

- **One floor per level.** Each level is a stone floor plate seen at an isometric angle. Its four rooms run along it. Each room is two halls side by side: the normal hall and the red hall.
- **Floors stack downward.** After the guardian's room comes the Decon Bay, in gold. A stair runs from it down to the next level's floor. Each floor turns the other way, so the stack zigzags.
- **Each hall is a cutaway room:** a floor, two back walls, a door toward the way you came, and the edge of its slab.
- **A sign stands in each hall you took,** saying what happened there:
  - a fight;
  - an event;
  - a Nightmare Room;
  - the Riflemen or a giant;
  - a guardian;
  - a skull where Jubey fell.
  The room's number is on its floor.
- **Tech Stops** are small teal landings between rooms.
- **The hall you passed by** stays where it was, dark and faded, with a dashed outline.
- **Rooms not reached yet** are dashed outlines in the dark, with the guardian's name and the Decon Bay marked.
- **Jubey** is a gold pin. Each level's name is engraved along the front edge of its floor.
- All of it is placeholder art in the house palette.

### Where it shows

- **On the route screen:** the level you are on, with the two halls you are choosing between edged and pulsing.
  - Tap a hall on the map, or use the usual buttons.
  - The choice shows for half a second before the hall opens: the hall taken lights up and the other fades. With motion turned off, it opens at once.
- **The room chip in the top bar** ("R3 L1") is now a button with a map icon. It opens the whole map over everything, scrolled to where you are.
  - Tap any room to see what happened there: the hall taken, the pack fought, events by name, how a giant or a guardian fight ended, and what came after.
  - A hall you passed by says what waited behind it.

### What it records

`src/game/map.ts` keeps `state.map`, one entry for each room reached. Each entry holds:
- the room's number and level, and whether it is a guardian's room;
- the hall taken;
- the pack that waited behind both halls;
- notes on what happened:
  - events, by title, and Nightmare Rooms;
  - the fight: its pack, the Riflemen, a giant and whether it fell or left, or a guardian and whether it was beaten;
- what came after: a Tech Stop, or the Decon Bay's choice (deeper or clean);
- whether Jubey fell there.

How it is kept:
- **It only writes down what happened.** The reducer calls it after each action. It never touches the run's dice or changes play. A test plays the same runs with the map wiped after every step, and they come out the same.
- **For the later ability:** `unchosenHalls(state)` lists each hall passed by, with its room, its level and the pack that waited there. Nothing uses it yet.
- **Saves:** the key appears the first time a room opens, so older saves load. A run saved before v1.7 starts its map at its next room, and the map says the earlier rooms were not recorded.

### Readings I had to choose

- **"Rooms chosen and unchosen":** each room in Descent is a choice between two halls, so each room is a pair of halls on the map. Events and fights happen inside the hall taken. They are signs, not rooms of their own.
- **"Stacked":** one floor per level, stacked downward, with a stair from each Decon Bay.
- **"A later special ability can allow you to go back to them":** the ability is not built. The map keeps what it would need.
- **The Tech Stop** after each room is a small landing, not a choice.

### Answered (Prompt 23)

- **The ability to go back** comes from advanced cards and items, each giving 1, 2 or more visits to a missed room. Not built yet.
- **A passed-by hall's card** may keep saying what waited behind it, for now.
- **A Wrong Hallway's rooms** get their own branch on the map. Not built yet.

### Open questions

- Does a visit to a missed room count as a room deeper, or happen outside the count?

### Checked

- **Tests:** 562 pass. The 14 new ones in `v17.test.ts` cover:
  - a room's halls going on the map undecided, with their pack;
  - the hall taken, and a refused pick changing nothing;
  - pack names;
  - a giant written down as fallen or gone;
  - the hall passed by kept for the ability.
  - **Across whole bot runs:**
    - every room once, in order;
    - a Tech Stop or the Decon Bay's choice after each room;
    - a fall where Jubey died;
    - every fight named, and every giant's and guardian's end recorded;
    - no recovery screen written down as an event.
  - **Play and saves:**
    - runs playing out the same with the map wiped after every step;
    - the map never reading the dice;
    - a save round trip;
    - a save from before the map playing on.
- **`npm run build`** passes.
- **Looked at in headless Chrome** at phone, tablet and phone-on-its-side size:
  - the route map at rooms 3 and 5;
  - a choice landing, stepped frame by frame;
  - the full map three levels deep;
  - a room's card;
  - a death;
  - a Decon Bay;
  - a save from before the map.

  Fixed on the way:
  - room numbers hidden under the next room (now on their own floor);
  - level names colliding with the floor above (now engraved on the slab's edge);
  - Decon Bay labels under the stairs;
  - Tech Stop signs cluttering the floor;
  - the top bar showing through the full map;
  - the gold pin covering the skull where Jubey fell;
  - passed-by halls vanishing on the dark floor;
  - the route map too tall on a phone on its side.
- **Balance:** nothing changed. The map only writes down what happens, so the sim was not rerun, and v1.6's numbers stand.
- **Not tested:**
  - a real iPad: the frame rate of a deep map, and how the half-second choice feels;
  - screen readers beyond the labels on the map's tappable halls.

## What v1.6 adds

Prompt 21, in three parts. The "Yes" updated the playable page to v1.5; that page has not been touched for v1.6. The other two parts are RA-RE's slot machine with its dragon tokens, and three of Mechanica Tactical's wreck giants as Nightmare cards.

### The giants: how they come

- **Only as a Nightmare card.** When a red hall draws the Nightmare card, it is now one of the Riflemen or a giant, picked at random. A giant can come only:
  - from room 4 (`giantFromRoom`);
  - into an empty lane, with nothing queued;
  - once per run for each giant.
  No normal room ever holds one.
- **It fills the enemy lane.** Each of its six columns is one of its parts, with its own HP and armor. Its body carries the move. The other parts decide where the move lands and how hard. Most parts can be shot off.
- **Its marks are on your line.** Each column it will hit carries a red tag with the damage, such as "CLUB 3" or "LANDS 3". The marks are worked out from the parts still standing, so shooting off a gun takes its mark away at once. Each part's tile says what it is doing ("FOOD", "OPEN", "TURNED", "×2" uses of the heap), and its sheet says its state.
- **When it arrives** you gain 1 Madness (`giantMadness`), and a full-screen scene plays for each giant. A tap skips it; with reduced motion it is shorter.
- **Kill its body and the whole giant comes down.** You get +6 Scrap (`giantScrap`), the next reward shows a rare, and that room's dragon token chance goes up by 25 points (`giantTokenBonus`).
- **If it still stands after turn 10** (`giantLeave`), it leaves and the room counts as cleared. You can outlast it instead of killing it.
- **Its parts are not machines to take home.** They leave no wrecks and give no RS. Restraints don't hold them, and the Wall Magnet doesn't pull them.

### The Batterer: it digs out the core under you

From MT 1.26 to 1.28. MT's worst case is this. It beats the ground open for a power core, and the core is under you. Its one eye fixes on whoever hurt it. It builds back what you shoot off from the scrap heaps. When you finally drop it, it falls across your line and keeps crawling.

- **Layout (columns 1 to 6):** left gun, eye, jaw, the Batterer (its hull, the body), right gun, scrap heap.
- **Dig.** It digs at the column Jubey stood in when it came. Both guns hit that column (2 each, `btDigBlow`) and rubble hits the columns beside it (1). After 3 digs (`btDig`) a power core lies open there.
- **The core.** Its column on your line glows and says CORE. On its next turn it draws the core in. It mends 8 (`btCoreMend`), and every blow hits 1 harder for the rest of the fight (`btFlare`). Before that, Jubey, within 2 columns of the core, can **Burst core** (1 Energy, a button in the dock). That does 4 to the hull through any armor, and 2 to every unit of yours within a column of the core, Jubey too. After that it starves and swings one gun only.
- **Club.** If something hurts it for 5 or more in a turn (`btDistract`), it stops digging and clubs instead. Each working gun comes down on a column for 3 (`btBlow`): where its eye looks, and beside it toward the middle. The eye looks at whoever hurt it most that turn, or at Jubey. With the eye shot off it swings at a random column of yours.
- **Rebuild.** With a part gone and the heap standing, it builds the part back out of junk, twice at most (`btHeapUses`). A junk gun hits 1 harder. While it builds, its hull has no armor. Shoot the heap and it can't rebuild.
- **Armor.** The hull's 1 armor goes:
  - when it starts shedding (74% of its HP, `btShed`);
  - when its jaw is gone;
  - while it rebuilds;
  - while it is down.
- **Fall.** At 20% HP (`btFallAt`) it falls across columns 2 to 5 for 3 (`btFall`). It then crawls, swinging one gun, with its hull open.

### The Barger: first the chain, then the teeth

From MT 1.39 and 1.41. MT's worst case is this. Its chain drags you out of the place you chose to stand and into its mouth, and it holds you there. Whatever it kills it eats, and the wrecks at its feet grow it back.

- **Layout:** a wrecked frame, its forelegs, its head, the Barger (body), its hind legs, a wrecked frame.
- **Chain.** If nothing stands in front of its teeth (column 3), it throws its chain at whatever of yours stands farthest from them, Jubey on a tie. That unit is hauled into column 3 for 1 (`bgHaul`), swapping places with whatever was there, and held. A held unit can't shift.
- **Bite.** It bites what it holds, or whatever stands in column 3, for 4 (`bgBite`). If the bite kills anything but Jubey, it eats it and grows: the head first, then the forelegs, then the hind legs. With nothing missing, it mends its body instead. Hit its head for 4 or more in one turn (`bgLetGo`) and it lets go.
- **Its mouth is open** in any turn it throws the chain, bites or feeds. Its head and body then have no armor, and the head takes 1 more from every hit (`bgThroat`).
- **Stomp.** After a bite or a meal, or with its head out of action, it stamps on Jubey's column and the one beside it for 2 (`bgStomp`).
- **Feed.** With a part missing, it eats one of the wrecked frames to grow it back. Foam or a seal on a frame makes it inedible. Shooting the frames first starves it of regrowth.
- **Drop.** With both pairs of legs gone it drops on columns 2 to 5 for 3 (`bgDrop`), then drags itself.

### Deadstick, the plane creature: it lands on you

From MT 1.40, where it is the lesser plane creature, not the Hauler. MT's worst case is this. It lifts off and comes down on top of you. When it is on the ground its engines and wings sweep the line. The holes in its broken chassis are the only way into its body, and only from the side they face.

- **Layout:** left wing, burst chassis (left), Deadstick (the fuselage, its body), flight deck (its eye), burst chassis (right), right wing.
- **A rhythm of three turns:** it lands, then a wing or its engines, then it climbs.
  - **Land** (3, `dsStoop`) on Jubey's column and the one beside it toward the nearer wall. Units there are thrown clear, outward. If something blocks the throw, it takes 1 more (`dsWall`). A step toward the middle clears it. It only lands when both wings and the deck work, and never two turns running.
  - **Sweep** (1, `dsSweep`) with a wing, or **blast** (1, `dsBlast`) with its engines. Either hits the half of your line with more units on it. The blast pushes units along the line. With the deck shot off it can't see, and picks a side at random.
  - **Climb:** nothing lands.
- **The burst chassis are holes into its body.** A hit on either chassis goes to the fuselage instead. The chassis facing you (the left one on odd turns, the right one on even turns) lets the hit in with no armor; the other meets the fuselage's armor. The chassis can't be destroyed. A single card play reaches the fuselage once, not once through each hole.
- **Belly.** With both wings gone it comes down on its belly across columns 2 to 5 for 3 (`dsBelly`). Then it drags at Jubey's column for 2 (`dsDrag`). Like MT's, it never regrows a part.

### RA-RE's machine and the dragon tokens

- **Nothing shows until you have a token.** No button, gauge or rules line mentions them before then. The first token's log line names it. A small red dragon chip then shows in the top bar for as long as you hold any.
- **Where tokens come from.** After a won fight, there is a chance of a token:
  - 1.5% a room until room 8 (`dragonBase`);
  - from room 9 (`dragonRampFrom`), 3 points more each room (`dragonRamp`), up to 40% (`dragonMax`);
  - 25 points more in a room where a giant fell.
  The token and spin rolls use their own dice, made from a hash of the run's RNG. A token or a spin never changes anything else the run rolls.
- **Where you can spin:** between rooms (the route, the Tech Stop and Decon), never in a fight or an event. Tap the chip, then "Feed it a token".
- **Every spin pays.** The odds per spin:
  - **RA-RE WAKES (5%, `spinWake`):** Jubey's max HP +1, a full repair, Threat −5, Madness to 0, +2 RS.
  - **DRAGON'S HOARD (9%, `spinHoard`):** +15 Scrap and a random rare card into your deck.
  - **A pair (31%, `spinPair`):** one of +7 Scrap, +1 RS, or the token back for another spin. If Jubey is badly hurt, a full repair can also come up. If you have Threat or Madness, Threat −3 and Madness −2 can also come up.
  - **A glint (55%):** one of +3 Scrap or +3 Cash. If Jubey is hurt, a 2-point repair can also come up; with Threat, Threat −1; with Madness, Madness −1. A glint never lands on something that would do nothing.
- **The two jackpots each have their own full-screen scene,** both red and dragon-themed. The dragons stand for RA-RE's dragon mode:
  - **RA-RE WAKES:** two red eyes in the dark, then RA-RE's mask lunges out and splits. Red dragon wings open behind it and the screen goes up in fire.
  - **DRAGON'S HOARD:** a red dragon sweeps across trailing fire. It comes back to hang over the hoard, breathing fire, while coins and red scales pour down.
  A tap skips either one; with reduced motion they are shorter.
- **Tokens carry between runs** (`dragonCarry`, on for now; Anthony wants this in at least one mode). Tokens left when a run ends wait in the service record, and the next run starts with them. An unfinished run thrown away by restoring a set-aside run gives its tokens back.
- **The bot** feeds the machine whenever it holds a token.

### Readings I had to choose

- **Rare** is RA-RE: black with red chevrons, with the masked head that splits. He is on the machine as a placeholder mask. The red dragons are the jackpots' theme, not a claim that RA-RE is a dragon.
- **Barger** is the giant MT built as the Gorger and renamed in 1.41.
- **The plane creature** is the lesser one, Deadstick (MT 1.40), not the 1.41 plane giant (the Hauler).
- **"No normal room option":** giants never appear as an ordinary room or pack. They come only through the Nightmare card.
- **"Worst case":** each giant is built around the one thing that goes worst against it in MT: the core under you, being hauled into the mouth, being landed on. MT's own numbers were not used.
- **"Every spin at least slightly valuable":** the smallest pay is 3 Scrap or Cash, and the small pays only offer what helps you at that moment.
- **The six-column lane** fits the giants into Descent's board. Deadstick has two burst chassis here, not MT's three, so that each can face one side.

### Answered (Prompt 22)

- **RA-RE has a dragon mode.** The jackpot dragons stand for it. Their look is a placeholder until there is art for that mode.
- **The machine is another special place,** in line with the rule that RA-RE never appears in ordinary encounters. CLAUDE.md's direction line now says so.
- **The giants' models are still being worked on,** so their names and art stay placeholders.
- **Tokens carry between runs** in at least one mode, so carrying is on by default for now (`dragonCarry`).

### Open questions

- Should giants open only after the service record shows a first clean run, or a first Decon?
- What does RA-RE's dragon mode look like? The scenes use red placeholder dragons.
- All the giants' lines (arrivals, log, part notes) and the paytable's lines are placeholders.

### Balance

`npm run sim` (2,000 runs a line), share of runs that reach the first Decon:

| Bot | v1.5 | v1.6 |
| --- | --- | --- |
| Passive (Lootbox, no machines, no salvage) | 49.1% | 49.6% |
| Careful + Shabby Lootbox | 64.0% | 64.6% |
| Careful + AM Mine | 68.7% | 69.3% |
| Careful + Lil Robobuddy | 70.9% | 71.2% |
| Careful + Salvor's Satchel | 71.2% | 71.4% |
| Careful + Warden's Kit | 58.1% | 58.8% |
| Careful + Veteran's Rig | 69.3% | 69.8% |
| Careful, no machine cards | 67.0% | 67.5% |
| Greedy (red halls, strips everything) | 68.2% | 68.2% |

Clean after two legs is 29.7% (29.9% in v1.5), and after three legs 20.3% (18.3%). The first-Decon lines all move by under a point. That comes from tokens: giants cannot come before room 4. Tokens turn up in 4.2% of one-leg runs, 6.7% of two-leg runs and 16.0% of greedy three-leg runs.

**Each room, greedy three-leg runs (1,000 runs):**

| Room | Rooms | Jubey died | HP lost | Turns |
| --- | --- | --- | --- | --- |
| The Batterer | 101 | 18.8% | 2.97 | 6.2 |
| The Barger | 106 | 13.2% | 2.23 | 6.1 |
| Deadstick | 98 | 8.2% | 2.08 | 5.6 |
| Red hall pack, room 4 on | 2,743 | 18.2% | 2.08 | 4.1 |
| The Riflemen | 191 | 8.9% | 1.12 | 5.5 |

The Batterer is as deadly as a deep red-hall pack, the Barger a little less, and Deadstick as safe as the Riflemen. All three cost more HP than any of those. With giants turned off (`giantFromRoom` 999), the same seeds come out 18.0% clean against 19.8%. The gap is inside the noise for 1,000 runs. The giants' rewards (Scrap, a rare, the token chance) roughly pay for their risk.

**The bot alone against each giant** (40 seeds, starter deck, room 6), shown as died / killed it / it left:

| Jubey | Batterer | Barger | Deadstick |
| --- | --- | --- | --- |
| 1 Energy, 5 HP (a fresh Jubey) | 0 / 0 / 40 | 15 / 0 / 25 | 16 / 2 / 22 |
| 2 Energy, 6 HP | 0 / 36 / 4 | 0 / 37 / 3 | 0 / 40 / 0 |
| 3 Energy, 7 HP | 0 / 40 / 0 | 0 / 40 / 0 | 0 / 40 / 0 |

At one Energy Jubey can only dodge, so the Batterer outlasts him and the other two kill him often. A Jubey with one Tech upgrade beats all three. All the giants' numbers are TENTATIVE fields in `RULES`.

### Checked

- **Tests:** 548 pass. The 38 new ones in `v16.test.ts` cover:
  - **Giants in general:**
    - the layouts;
    - when giants may come, checked in real bot runs too: red halls only, room 4 on, never twice;
    - no wrecks, restraint or magnet;
    - leaving after `giantLeave`;
    - the fall's payout;
    - a save mid-fight;
    - an old save with no giant or token in it.
  - **The Batterer:** dig and rubble, the core opening, the burst and its splash, the core drawn in, rebuilding with the hull open, the heap shot off, the fall.
  - **The Barger:** the chain's haul and hold, its open mouth, letting go, the bite, feeding (and not on a sealed wreck), the drop.
  - **Deadstick:** the landing and the throw, the rhythm, the two holes, the once-per-card rule, the belly.
  - **The bot** against all three at two Energy.
  - **The machine:**
    - hidden with no tokens;
    - spins only between rooms;
    - the odds curve;
    - the side dice leaving the run's RNG alone;
    - every spin paying across 300 spins;
    - both jackpots;
    - the bot spinning;
    - tokens carried to the next run through the record, and not when carrying is off.
- **`npm run build`** passes.
- **Looked at in headless Chrome** at phone 390×844, tablet 1180×820 and phone on its side 844×390:
  - each arrival scene, at all three sizes;
  - each giant's board on turn 1 and turn 4;
  - the Batterer with its core open and the Burst core button;
  - the machine closed and open;
  - a pair, and both jackpots, stepped through frame by frame.
  Fixed on the way:
  - the Barger's teeth hiding its arrival text;
  - the Batterer's eye beam drawn under its body;
  - an empty Deadstick arrival;
  - mark tags and "gone" tags cut off;
  - jackpot text hard to read;
  - tile tags covering part names on a phone on its side;
  - HP numbers hard to read over the giants' art;
  - nothing on your line showing where the open core was;
  - the hoard's dragon gone before the scene settled, and no dragon in RA-RE WAKES;
  - arrivals and jackpots too big for a phone on its side.
- **Not tested:**
  - a real iPad or phone, so nothing is known about the frame rate of the arrival and jackpot scenes, or how they feel;
  - sound, since the game has none yet;
  - screen readers beyond the labels on tiles and empty columns.

## What v1.5 adds

Prompt 20, in two parts: an overhaul of the interface, and a card set drawn from Mechanica Tactical's mechs and their weapons.

### The interface

What came from where:

- **Slay the Spire:** a badge over each enemy with what it will do and how much, an energy orb beside the hand, and a lifted card shown large before you commit.
- **Into the Breach:** a line from each enemy to what it will hit, and a red number on each of your tiles for the damage aimed at it (it pulses when that would kill).
- **Hearthstone and Marvel Snap:** tap a card to lift it, tap again or press Play. A big hand overlaps like a held fan instead of running off the screen.
- **Inscryption and Cobalt Core:** the two lines face each other as columns.
- **Mechanica Tactical's HUD:** ink plates with thin line borders, skewed buttons, bars and pips, Michroma for labels, Chakra Petch for text, Kanit italic for headings, hazard yellow for the one big action (End Turn). The Seabase theme is MT's palette.

By screen size:

- **Phone:** the board fills the height between the top bar and the dock. A three-line log ticker sits under it; tap it for the whole log. The dock holds the orb, the draw and used piles, Scan, End Turn and the hand. A lifted card opens a strip over the hand with its full rules and Play or Cancel; the ticker steps aside while you aim.
- **Tablet:** three columns, with the log on the left, the board in the middle, and on the right what each enemy intends (or the sheet of the unit you tapped). The hand runs along the bottom with each card's text showing. A lifted card opens over the log column, so the board keeps its size.
- **Phone on its side:** the board on the left and the dock on the right, with the hand as a three-column grid.
- End Turn pulses when nothing left in the hand can be played. On a tablet with a mouse, cards rise on hover.
- **Every card** has the same layout: cost, name, Scrap cost, art, a type line (category, an MT badge, rarity pips), rules, and for MT cards the mech it comes from.
- **The other screens** (route, rewards, Tech Stop, events, salvage, recovery, Decon, the end, the title) share the same panels and buttons. On a tablet the route's halls are side by side, as doors.
- **Placeholder art:** MT cards get blueprint art (a grid, a glyph for the card and the source mech's name). Your own units get line silhouettes, and the title gets a drawing of the shaft closing on the gold light. Anthony's art still drops in through `src/art/cards` and `src/art/units`.
- **Fonts** are now bundled with the build (about 90 KB), so the page no longer calls Google Fonts.

### Customizing it

- **Settings** (the gear, top right) holds four choices:
  - the theme: Descent (soot, ivory and Decon gold) or Seabase (MT's ink and cyan);
  - text size;
  - attack lines on or off;
  - motion on or off.

  They are kept in this browser (`mechanica-descent-ui`) and change nothing in a run, a save or a run code.
- **Every colour, font and size** is a token in `src/ui/theme.css`:
  - card colours by category, `--c-attack` to `--c-mt`;
  - `--tile-h` for unit tiles;
  - `--skew` for the slant on buttons;
  - fonts `--f-display`, `--f-label` and `--f-body`.
- **A new theme** is one more `[data-theme="…"]` block in that file and one line in `THEMES` in `prefs.ts`.

### The MT card set

There are 21 cards: 18 can be offered as rewards and 3 are made during play by other cards. Each one takes a mech's weapon or trick and builds the card around the moment it makes on the table, not around its numbers in MT. The mechs and weapons are MT's. **The card names, their text and every number are placeholders.**

| Card | Cost | Rarity | From | What it does |
| --- | --- | --- | --- | --- |
| Heavy Calibre Cannon | 2 | common | MF-01 | 5, ignores 1 armor. A hit of 4 or more blows its weapon off: no shot this turn |
| Single-Shot Rocket | 1 | uncommon | MF-01 | 7, and 3 to each neighbour; 2 to Jubey if within a column. Then the tube is empty |
| *Empty Rocket Tube* | 1 | made | MF-01 | Reload: the rocket goes on top of the draw pile. Reloaded free between rooms |
| Electro Grip | 1 | common | MF-01 | Reach 1 column. 2 damage, and the machine can neither walk nor shoot anything but Jubey. Adds Full Discharge |
| *Full Discharge* | 0 | made | MF-01 | 4 and stun to the gripped machine; 1 less Energy next turn |
| Barrel Fill | 1 | common | MF-01 foam pod | Its next shot bursts inside it: twice the shot to itself, and the weapon is wrecked |
| Disabler Grenades | 1 | common | MF-01 side launchers | 3 at random enemies: 1 damage and a part each; a legs hit pins it |
| Three-Round Burst | 1 | common | MF-20 Heavy | 3, 2, 1, each less sure to land; when it drops, the rest go to the next enemy |
| Foam Plume | 2 | uncommon | MF-20 Heavy | Foam it and, 60% each, its neighbours; 25% of the time one is stunned too |
| Full Rack | 3 | rare | Blue Army launcher | 2 HE missiles (armor per missile), then 3 sub-missiles that burn, stun, blind or foam |
| Nail Feet | 1 | uncommon | Blue Army launcher | Jubey embeds: +2 armor and attacks +1 until your next turn; no shifting |
| Disarm | 1 | uncommon | D-05 Dextrus | Reach 1 column. No shot this turn, weapon damaged, and you hold its gun |
| *Borrowed Gun* | 0 | made | D-05 Dextrus | One shot at its owner's damage +1, then you drop it |
| Chainsaw Pod | 1 | common | A-01 Ares | Reach 1 column. 2, +2 for each Chainsaw already run this fight; the third tears a part off |
| Cover Step | 1 | common | Banneret | Block 3, and shots at an ally beside Jubey hit the plate instead |
| Double Commit | 0 | uncommon | Redline Banneret | Your next Attack hits twice as hard; Jubey takes +1 from every hit until your next turn |
| Speed Blitz | 1 | common | LF-02 Jackrabbit | 2 free shifts, and shots at Jubey land a third less often; draw 1 |
| Triangulate | 1 | uncommon | LF-07 Parallax | Through your next turn, your cards deal +1 to it and its cover stops nothing; draw 1 |
| High Watch | 1 | uncommon | Stayfast | Watch a column: the first enemy to act there or walk into it takes 5 first |
| Wall Magnet | 1 | uncommon | MT mech item | The nearest enemy machine is dragged into the column and pinned 2 turns: under a press, into a watch |
| MF-01 on Contract | 1 + 3 Scrap | rare | MF-01 | A machine ally, 6 HP and 1 armor, with a contract pilot. It fires its rocket (5, 2 splash) first, then the cannon (3) each turn |

Every number is a TENTATIVE field in `RULES` whose name starts with `mt`. **`RULES.mtWeight`** sets how often the set turns up: at 1 an MT card is as likely as any other card of its rarity; at 0 the set is never offered and rewards, lockers and events use the old pool. The log lines these cards write (in `mt.ts`) are placeholders too.

What the rules needed. Every new field is optional, so the save key stays `mechanica-descent-v11` and v1.4 saves and run codes load unchanged:

- **New optional fields:**
  - on units: `grip`, `plugged`, `noShot`, `pinned`, `marked` and `rocketFired`;
  - on a copy of a card: `dmg` (the Borrowed Gun's damage);
  - on the run: `mt` (this fight's MT effects) and `cardInPlay`.
- **Hooks in `mt.ts`,** where existing rules call them:
  - damage passes through `mtAmount`;
  - armor takes a `pierce`, plus `mtArmor`;
  - a triangulated target gets no cover;
  - enemy aim passes through `mtEvade`, and redirection through `mtCover`;
  - in the enemy turn: `mtWatch` before and after a walk, `mtBeforeShot` for a missing weapon or a plugged barrel, then the grip's target and pins.
- **Cards made in play** are temporary. Full Discharge and Borrowed Gun are gone at the end of the turn, and the rocket and its empty tube swap as copies, so the deck itself never changes.

### Readings I had to choose

- **"Not straight conversions":** MT's damage and range numbers were not used. Each card is built from what the weapon does in an MT fight worth replaying: the rocket's one big shot, the grip pinning a mech in place, the foam that stops a barrel, the saw that gets worse each pass.
- **Reach 1 column** (Grip, Disarm, Chainsaw): the enemy must be in Jubey's column or one beside it.
- **The rocket** is one shot per fight unless you spend a play reloading. Between rooms it reloads for free.
- **Wall Magnet** pulls machines only, not pilots, bodies or capsules.
- **MF-01 on Contract** has a pilot, not an onboard AI. This keeps to MT's rule that an onboard AI cannot normally wake a wreck.
- **No separate MT reward:** the set comes into the normal reward pool at the normal rarity rates.

### Open questions

- Is an MF-01 for hire part of Descent's world, or is the set a crossover from outside it? The canon is not settled, so the contract MF-01 is a placeholder.
- Should the set be something you unlock, such as a starting package or a reward source, instead of being mixed into every reward?
- Does Nail Feet's "no shifting" match what the Blue Army launcher's nail feet do in MT?
- Should Seabase be the default theme, or stay an option?
- The MT cards need art: the blueprint pictures stand in until Anthony draws them.

### Balance

`npm run sim` (2,000 runs a line), share of runs that reach the first Decon:

| Bot | v1.4 (main) | v1.5 |
| --- | --- | --- |
| Passive (Lootbox, no machines, no salvage) | 44.3% | 49.1% |
| Careful + Shabby Lootbox | 62.0% | 64.0% |
| Careful + AM Mine | 65.7% | 68.7% |
| Careful + Lil Robobuddy | 68.5% | 70.9% |
| Careful + Salvor's Satchel | 70.8% | 71.2% |
| Careful + Warden's Kit | 56.6% | 58.1% |
| Careful + Veteran's Rig | 66.9% | 69.3% |
| Careful, no machine cards | 63.5% | 67.0% |
| Greedy (red halls, strips everything) | 64.5% | 68.2% |

Clean after two legs rose from 29.2% to 29.9%, and after three legs from 15.6% to 18.3%. So the set makes runs about 3 points easier. I did not measure which cards do it. If that is too generous, lower `mtWeight` or raise the cards' costs. With `mtWeight` at 0, the same 2,000 seeds give main's numbers exactly, line for line. So the rules hooks change nothing until an MT card is in the deck.

### Checked

- **Tests:** 510 pass (25 new in `v15mt.test.ts`). They cover:
  - each card's effect;
  - the rocket and tube round trip, with the deck left intact;
  - grip and discharge;
  - a plugged barrel bursting;
  - disarm stopping melee units as well;
  - watch and magnet;
  - the contract MF-01 acting;
  - the whole set played by the bot against a live lane;
  - old saves loading;
  - `mtWeight` 0 offering no MT card anywhere (rewards, the guardian's locker, events).
- **`npm run build`** passes.
- **Looked at in headless Chrome** at phone 390×844, tablet 1180×820 and phone on its side 844×390, in both themes. Screens: the battle (idle, card lifted, MT effects on enemies), rewards, route, Tech Stop, title, loadout, events, salvage, recovery, Decon, the end and Settings. Fixed on the way:
  - a wrapped room chip and gauges running off the phone;
  - truncated intent text;
  - empty space inside tiles and above the dock;
  - the lifted card squeezing the board on a tablet;
  - see-through dimmed cards in an overlapping hand;
  - chassis names cut off in the MT art;
  - a CLOSING tag covering the HP line;
  - the Tech Stop's gear crate stretching a button.
- **Not tested:**
  - a real iPad or phone, so nothing is known about frame rate, touch feel, or Safari's handling of the overlapping hand;
  - screen readers;
  - older browsers, where colours use `color-mix()` (Safari 16.2+ and Chrome 111+) and heights use `dvh`. On browsers without them some tints will be missing.

## What v1.4 adds

Prompt 19. Two systems carried over from Deep Blue Sea, picked from the Dec 5 cross-game appraisal: its service record (Record96, update 96) and its save codes (SaveCode, update 107). Both were written in Deep Blue Sea as plain functions over plain data, so the logic came across nearly as is. What they record, unlock and show was reshaped to Descent: levels, guardians, custody and the loadout.

### Service record

- **What it keeps,** in this browser only (`mechanica-descent-record`): runs, clean exits, losses, deepest room, deepest clean exit, deepest level, Decon Bays used, machines and pilots taken into custody, and for each guardian how often you met it, beat it and lost to it, and how the last meeting went.
- **When it counts:** when a run ends (walk out clean, or the rig goes down). Each run has an id and counts once, so reloading the end screen or loading the same run twice adds nothing. A run you start over without finishing is not recorded.
- **Shown** on the title screen, under the loadout picks, and on the end screen (with the guardians beaten that run, or the one that held the corridor).
- **An older save's "deepest clean exit"** seeds a blank record once, so a v1.3 player keeps what they earned (it counts as one clean run).

### Starting packages

The loadout screen keeps its three picks and adds three more from the record. As in Deep Blue Sea, a package trades and never adds: it takes the place of the Lootbox, the Mine or the Robobuddy. It is still one thing to carry in.

| Package | Opens when | You carry in |
| --- | --- | --- |
| Salvor's Satchel | You reach Level 2 | A Scrap Shepherd card and 2 Scrap to wake it |
| Warden's Kit | You take anything into custody | A Clampjaw Drone, Industrial Lockbands and 2 Scrap |
| Veteran's Rig | You walk out clean once | Jubey starts with 1 more max HP |

Locked ones show greyed, with what opens them. The numbers are `satchelScrap`, `wardenScrap` and `veteranHp` in `RULES`.

### Guardians remember

The first time a run reaches a guardian you have met before, the log shows one line about your last meeting: one for a guardian you beat, one for a guardian that ended your run. Eight lines in all, in `record-text.ts`. The lines describe the machine (a fresh weld, a counter that reads one higher), not a voice, so they claim nothing about who is inside. The guardian's stats and behavior do not change.

### Run codes

The **codes** button in the header opens the panel (the title screen also has "Have a run code?"):

- **Copy this run's code:** the whole run, packed into text (`MDX1.g.<length>.<gzip, base64>`, or `MDX1.j.` where the browser can't compress). Paste it on the iPad or the desktop to carry on, or send it to someone to play from the same spot. A run is a few thousand characters (about 3,000 at the start, 6,000 by room 4); a seed code is about 60.
- **Copy seed:** a short code that starts the same seed fresh, from the loadout. For "try this one".
- **Copy your service record:** to carry the record to another device.
- **Paste a code:** found anywhere in a pasted message, even wrapped across lines. It says what it is before it loads ("A run in room 6, Level 2, Jubey 4/5 HP"). A cut-short code says how much is missing; a damaged, foreign or newer-version code says so in words.

### Checked against Deep Blue Sea's known problems

Deep Blue Sea 107 could overwrite your own run when you loaded someone else's code. Here, loading a run or a seed while you are in a run keeps yours aside (`mechanica-descent-v11-aside`), says so before you load, and **Back to my run** puts it back. Loading a record keeps your old record aside the same way. Deep Blue Sea's decoder also threw raw browser errors on a bad code; this one names the problem.

### Readings I had to choose

- **Where the record lives:** outside the run's save, per browser, as in Deep Blue Sea. The record code is how it moves to another device.
- **A run loaded from a code counts on your record when it ends.** This is the iPad-to-desktop case. It also means a friend's run you finish counts for you. Say if a shared run should not count.
- **Back to my run discards the run from the code.** There is one aside slot, not a list.
- **A guardian met on a deeper repeat of its level** (Lower Fabrication Floor and so on) is the same guardian for the record.
- **Dying to a guardian** means the run ended in its room with it still standing. Dying to its escort counts the same.
- **No version bump:** every new save field is optional, so the save key stays `mechanica-descent-v11` and v1.3 saves load unchanged.

### Balance

`npm run sim 1000`, careful bot, first Decon reached:

| Pick | v1.4 |
| --- | --- |
| Shabby Lootbox / AM Mine / Lil Robobuddy | 62% / 66% / 70% (unchanged) |
| Salvor's Satchel | 71% |
| Warden's Kit | 58% (the bot rarely captures, so the Clampjaw mostly sits) |
| Veteran's Rig | 67% |

All three sit inside the old picks' range, which is what "trade, never add" was for.

### Checked

- 485 tests pass (21 new in `v14.test.ts`): each package's unlock and contents, locked packages refused, the old picks unchanged by a record, a run applied once, dying in a guardian's room, a damaged record cleaned, the old best seeding the record, the guardian line shown once with the guardian unchanged, a run surviving the trip through a code exactly and playing on the same way, a code found in a wrapped message, cut-short, damaged, foreign and newer-version codes, browsers without compression, seed and record codes.
- `npm run build` passes. The title, loadout, end and codes screens were rendered to text in a test; **not looked at in a browser.**

## What v1.3 adds

Prompt 18: brief 08, "Capture & Workshop Refit Loop", written by Gemini (`docs/briefs/08-capture-and-workshop-refit-loop.txt`, with its drop-in code in `08b-capture-and-workshop-drop-in-modules.txt`). The brief named the minified helpers of the built bundle (`GS`, `If`, `la`, `KS` …). This build uses the source names below. The drop-in code was used as a spec, not pasted in.

| Brief | This build |
| --- | --- |
| `g`, `B` | `RULES` (data.ts), `PR` (pilots-data.ts) |
| `la` (gear dictionary) | `GEAR` (gear.ts) |
| `If` (spawn a friendly frame) | `spawnFrame` / `spawn(…, "frame", …)` |
| `GS`, `YS` (restraint lock) | `applyBand`, `clampjawAct` (capture.ts) |
| `IS` (enemy phase end) | after the enemy turns in `endTurn` (engine.ts) |
| `KS`, `b0`, `yT`, `vT` (post-fight recovery) | `gatherCustody` and the custody screen (story.ts) |
| `a0` (Memory Tap), FOAM | the `MEMTAP` and `FOAM` cards (cards.ts) |
| `mS`, `QS`, `Ft` (custody strain, pod upkeep, release) | `pilotsRoomStart`, `podUpkeep`, `loseCaptive` / `dropCaptiveRecord` |
| `UT` (enemy death salvage) | `salvageGear` (gear.ts) |
| `Wv`, `US` (can be clamped) | `restrainable`, `canApprehend`, `whyNotRestrainable` |
| `Kt` (faults) | `FRAME_FAULTS` |
| `xS` (end of combat) | `endFight` |

### In a fight

- **Scram fuse:** when a heavy mech, a stalker, a guardian or the Kilnheart is SECURED, it arms a 2-turn fuse. At the end of each enemy phase the fuse burns down; at 0 the frame blows its core for 3 to every unit within one column, in both lanes, then dies. Memory Tap on it (which also marks it scrubbed), Maintenance Foam on it, an active Builder Drone within one column at the start of your turn, or the new **Defuse Scram** command (1 Energy; needs a Technician in the crew or tech Skill 6+) each pull the fuse, and once pulled it never re-arms. The tile shows a red **SCRAM n** tag.
- **Heavy Tow Clamps** (rig upgrade): heavy mechs can be grappled or banded at 3 HP or less, or while disabled. Without the clamps the tile still says "too heavy for field restraints".
- **Hardpoints on your frames** (frames and CASKET-13, up to 2):

| Module | From | Bolt | On your frame |
| --- | --- | --- | --- |
| Add-On Missile Pod | any mech that rolls equipment, stalkers | 2 Scrap | 2 damage to a random enemy at the start of your turn, then 2 turns' wait. A frame needs a pilot aboard. |
| Extended Magazine | gun-carrying mechs | 1 | +1 on the frame's first attack each fight |
| Laser Sight | gun-carrying mechs | 1 | +10% frame accuracy |
| Reactive Weld Plate | Shield Mech, Recovery Predator (new) | 2 | +1 armor. On an enemy it is +1 armor too. |
| Thermal Baffle | Kilnheart (new; always fitted) | 2 | Immune to Burn. On CASKET-13: no heat from deploying. |

- A hit of 3+ on a frame with hardpoints has a 20% chance to knock one loose: it goes to the stash marked loose and re-welds for 1 Scrap.
- **Salvage:** a module that survives its wreck's salvage roll now goes to the workshop stash instead of melting into 2 Scrap. Laser Sights still become the pilots' Stabilized Targeting item, as before.

### After a fight: custody

A restrained mech that was built to be flown (anything with a cockpit chassis: Light, Level 2, Powered Armor, Scout, Gunner, Shield, Mortar, the R-8 frames, and the Hunter, Recon and Predator stalkers) now has three choices on the custody screen:

- **Tow it intact:** it joins your line as a frame of its chassis class, with the enemy's own max HP and damage, its current HP, its part damage as faults (sensors → faulty sensors, weapon → damaged weapon, actuator → unstable movement), and its surviving modules already bolted on. Costs 1 Energy, free with a Recovery or Technician in the crew. Needs an open column. An unscrubbed R-8 chassis pings its section on the way out (+1 Threat, +1 pressure, they know where you are) unless you carry a Local Signal Isolator. A guardian or stalker frame keeps a live transponder core: a Recovery Predator starts hunting 2 rooms out, homing on it.
- **Precision Strip:** chassis Scrap (3/4/5 by class), every intact module to the stash, and twice the usual chance of a Cockpit Part. A Laser Sight on damaged sensors, a magazine on a damaged weapon and a missile pod on a damaged actuator are ruined.
- **Field Dismantle:** the old Dismantle, unchanged.

Drones, Zombie Mechs, Dead Frames, the Nightmare Stalker, the Relay and the Prisoner keep the old choices.

### Tech Stop: Workshop & Refit Bay

One button opens it (it folds away so the Tech Stop stays short on a phone). Inside:

- **Stash:** every loose module and its bolt cost.
- **For each of your frames:** bolt on or re-weld a module; unbolt one (free); **Overhaul** a fault for good (3 Scrap and 1 Cockpit Part, 2 Scrap if the frame's pilot is a Technician or carries a Repair Toolkit); **Jury-rig** a fault off for the next fight (free, once per Tech Stop, needs a Technician or tech Skill 6+; without a Technician and below Skill 8 it has a 25% chance to add a reactor fault); **Cannibalize** another frame (1 Scrap: the donor is taken apart, its pilot unassigned first and its modules stashed; this frame loses every fault and gains 3 HP); **Scrap the transponder core** of a towed guardian or stalker (2 Scrap; its Predator loses the signal).
- **One capture-rig upgrade on offer** per Tech Stop, from the ones you do not own: Heavy Tow Clamps (3), Faraday Pod Liner (2: pod captives cannot ping their section, +15% clean Memory Tap reads on pod captives), Cryo-Sedation Manifold (3: pod captives build escape strain at half the rate, the Pod draws no Energy, and anyone let out of the Pod needs a room of rest).

Saves move to version 11 (key `mechanica-descent-v11`); a v1.2 save loads with an empty stash and no upgrades. The header shows v1.3.

### Readings I had to choose

- **No separate captured-frames list.** The brief collects restrained mechs into `state.capturedFrames` and puts the choices on the recovery screen, with leftovers auto-dismantled on leaving. Here, restrained mechs already go to the custody screen, one at a time, and every item there needs a choice. So Tow, Strip and Dismantle are custody choices, and there are never leftovers.
- **Tow Energy is taken from the next fight's first turn.** Energy refills when a fight ends, so 1 Energy spent on the custody screen would cost nothing. The log says when it is paid.
- **Which mechs can be towed:** only those with a cockpit chassis in the game's own table (the same table that decides what an escape pod's pilot flew).
- **A towed frame's armor** is the enemy's base armor. A Reactive Weld Plate it carried is mounted as a hardpoint, not counted twice.
- **The missile pod always hits** (the brief gives no roll), never targets restrained enemies or capsules, and fires first on turn 1. **The Extended Magazine** resets per fight: the brief's hook list said "reset each turn", which contradicts "first attack each fight".
- **Laser Sight and Coolant Fog:** the brief says the sight ignores the fog's range penalty, but in this build the fog only affects enemy fire, so there is nothing for it to ignore.
- **The scram blast** hits everything within one column in both lanes, your units included. A fuse only burns while another hostile is still fighting: if the restrained machine is the last enemy, the fight ends and it goes straight to custody.
- **The Kilnheart always carries a Thermal Baffle,** because it is an R-8 frame with no random equipment roll. Without that, nothing could ever drop the baffle.
- **Overhaul can remove a reactor fault.** Ordinary repairs need Skill 8 for that; here the Cockpit Part is the price.
- **TENTATIVE, not in the brief:** scrapping a live core costs 2 Scrap (`coreScrapCost`). The brief has the button but no price, and a free one would cancel every retrieval Predator, since a Tech Stop always comes before it arrives. A Predator that loses the signal is simply gone: no Threat reduction, unlike a defeated stalker.

### Open question

- As written, **Precision Strip always beats Field Dismantle**: both are free and immediate, and Strip pays 1 more Scrap plus modules and a better Cockpit Part chance. Dismantle needs a reason to exist (Strip could cost a turn of Energy, or Dismantle could pay out on the spot while Strip pays at the Tech Stop), or it can go.

### Balance

`npm run sim`, same bot. The bot now strips instead of dismantling. The bold bot tows, bolts stash modules and scraps live cores.

| Bot | v1.3 | v1.2 |
| --- | --- | --- |
| Careful, Lootbox / Mine / Robobuddy: first Decon | 62% / 66% / 69% | 62% / 67% / 68% |
| Passive | 44% | 44% |
| Greedy | 65% | 65% |
| Careful, clean after 2 legs | 29% | 31% |
| Greedy, clean after 3 legs | 16% | 17% |

All within the sim's noise. Capture is rare in the bot's play, so the loop barely moves these numbers. 300 bold-bot runs with every rig upgrade fitted and extra Clampjaws and Lockbands in the deck towed 6 mechs, bolted 4 modules, and saw 2 scram blasts and 1 transponder ping, with no errors or broken invariants.

### Checked

- 464 tests pass (34 new in `v13.test.ts`, one or more for every item on the brief's verification checklist). A fight with an armed fuse and a towed frame with hardpoints, the custody screen, and the Tech Stop workshop were screenshotted at 390 × 844 from the built game.

## What v1.2 adds

Prompts 16 and 17: five quick fixes picked from a list made after checking v1.1 on a 390 × 844 phone screen.

- **Route screen:** the blank box under the level strip is gone. It was the Nightmare actions row (Vent, Abandon, Reorient, Purge) drawn with no buttons in it; it now appears only when one of those actions is available.
- **Press on the board:** every tile in the press column, in both lanes and including empty ones, now carries a tag counting down to the slam ("▼ PRESS IN 1", then a pulsing red "▼ SLAM NOW") over a stronger stripe. The lane label still names the column and turn.
- **Spawn log:** a pack now logs as one line in lane order ("The pack: Light, Scout, Light, Zombie, Infested.") instead of one line per mech. The board already shows the columns. Guardian, story and Nightmare arrivals keep their own lines.
- **Enemy tiles:** until a drawing is in `src/art/units`, every enemy tile shows a thin band coloured by family (basic, heavy, infested, drone, hunter, nightmare, other) with a small silhouette. Light, Scout, Gunner, Shield, Mortar, Rifleman, Level 2/Powered, Drone, Infested and Zombie each have their own; the rest use their family's. Friendly tiles stay plain. A drawing in `src/art/units/<kind>.png` replaces the band as before.
- **Deeper legs are hard again:** from level 2 on (`guardianPackFrom`), the first 2 basic mechs of the room's pack (`guardianPackJoin`) hold the guardian's room alongside the guardian and its escort; overflow waits in the queue. Level 1 is unchanged, so first-Decon numbers are too. TENTATIVE: 2 was picked from the sim below. `guardianPackJoin: 0` restores v1.0.

### Balance

`npm run sim`, same bot:

| Bot | v1.2 | v1.0 | v0.9 |
| --- | --- | --- | --- |
| Careful, goes deeper once: clean after 2 legs | 31% | 39% | 33% |
| Greedy, goes deeper twice: clean after 3 legs | 17% | 22% | 16% |

With 1 joining mech it was 35% / 20%. First Decon is unchanged (careful 62/67/68%, passive 44%, greedy 65%).

### Checked

- 430 tests pass (five new in `v12.test.ts`). Route, press-coming and press-due fights were screenshotted at 390 × 844 from the built game.

## What v1.1 adds

Prompt 15: Anthony's patch "Preview Jubey shifts and illustrate starter cards", applied as he sent it on top of v1.0. It applied cleanly; nothing had to be adjusted.

- **Card pictures:** Machine Gun, Crane Smash and Brace now show drawn art (`src/art/cards/GUN.webp`, `CRANE.webp`, `BRACE.webp`, 600 × 360). Every other card keeps its placeholder.
- **Shift preview:** tapping Shift left or Shift right on Jubey no longer moves at once. It marks the destination column and lists what the move changes, using only plans the enemies have already announced: a melee mech that will chase instead of striking, shots and strikes still aimed at Jubey, cover gained or lost, the press, and a Mortar's shell column and splash. Confirm shift spends the Energy (or a cell charge); Cancel backs out. Nothing is rolled or predicted, so the preview never changes the game.
- **Loadout screen:** the Room, HP and other run chips stay hidden until the loadout is picked.
- Two new tests check the preview's wording and that it leaves the game state untouched.

## What v1.0 adds

Prompts 13 and 14: three of the "bigger update" options. Dungeon levels, placeholder card art, and enemies that move. Every pick marked TENTATIVE below was made without a brief and is meant to be changed.

### Dungeon levels

Each leg of four rooms (the stretch between Decon Bays) is now one named level. Room 4, 8, 12 and so on, the last room before each Decon Bay, is that level's guardian room: a titled elite and its escort take the place of the usual pack. (v1.2: from level 2 on, part of the pack stays; see above.) After the fourth level the list repeats as "Lower …", and each guardian gains 3 HP per repeat (`guardianHpPerCycle`).

| Level | Rooms | What changes | Guardian (room 4 of the leg) |
| --- | --- | --- | --- |
| 1. Upper Service Decks | 1–4 | Nothing. The first leg plays as v0.9 did. | FOREMAN: Level 2 Mech, 9 HP, 2 damage, with a Drone |
| 2. Fabrication Floor | 5–8 | Gunners and Shield Mechs twice as likely. Live press. | LINE BOSS: Gunner Mech, 10 HP, armor 1, with a Shield Mech |
| 3. Coolant Galleries | 9–12 | Scouts and Mortars twice as likely. Coolant fog. | SURVEYOR: Mortar Mech, 9 HP, 2 damage, with two Scouts |
| 4. Deep Containment | 13–16 | Infested +15%, Zombie Mechs twice as likely. Seepage. | WARDEN: Zombie Mech, 14 HP, armor 1, 2 damage, with an Infested |

- **Live press:** an assembly press hangs over one column. Every 3rd turn it slams for 2 on everything in that column, both sides, ignoring cover (elevated units are spared), then moves to another column. The enemy lane label and the tiles under it warn first; enemies that walk avoid the press column on the turn it is due.
- **Coolant fog:** enemy direct fire loses its step of aim from 3 columns across instead of 4 (`fogRange`).
- **Seepage:** each fight on the level adds 1 Contamination (`seepContam`).
- **Beating a guardian** (destroyed, captured or ejected, so long as no titled enemy is left) pays 2 Scrap (`guardianScrap`) and puts one rare card in the next reward.
- **Route screen:** a level strip shows the level's name, its hazard, a pip for each room with the guardian's room marked ◆, and how far it is to the guardian. The Decon Bay's "Go deeper" button names the level below and its guardian.
- `guardians: false` in `RULES` turns guardian rooms back into ordinary rooms. Saves move to version 10; a v0.9 save loads with fresh level state.

TENTATIVE: the level names, their order, the themes and hazards, the guardians and their numbers, and that a guardian replaces the room's pack rather than joining it.

### Placeholder card art

- Every card now has an art band above its cost and name. Until a picture exists, it shows a generated placeholder: the colour of the card's first category, a category glyph, the card's initials, and a hatch pattern seeded from the card's id so no two look alike. Nightmare cards get a red edge.
- **To use a drawing:** save it as `src/art/cards/<CARD ID>.png` (for example `GUN.png` for Machine Gun) and rebuild. jpg, webp and svg work too. The band is 5:3; other shapes are cropped to fill it. No code change is needed. `src/art/cards/README.md` says the same.
- Unit tiles can take a picture the same way, from `src/art/units/<unit kind>.png`, shown as a thin portrait strip. Tiles with no picture stay as they are.
- Cards are taller to fit the band: 128 px in the hand, larger in the reward row.

TENTATIVE: the art sits as a band at the top of the card rather than filling it; units get no placeholder, only a picture if one is dropped in; the colours and glyphs per category.

### Enemies that move

Until now an enemy kept the column it arrived in. Now some walk along their own line, and every walk is telegraphed in the plan before you act ("→ col 4, then shot 1 → Jubey").

- **Scout Mech:** if its target is 2 or more columns away, it walks up to 2 columns toward it before it shoots ("flanking to column N").
- **Shield Mech:** walks up to 2 columns to stand beside the most hurt packmate that has no cover, then fires as usual ("moving to cover the Light Mech").
- **Melee mechs** (Infested, Zombie Mech, Hunter, Nightmare, Dead Frame): an engaged melee mech now reaches only 1 column either side (`meleeReach`). If its target is out of reach it switches to someone in reach; if nobody is in reach it spends the turn chasing ("CHASING Jubey → col 3"), up to 2 columns, and does not strike. If you shift out of reach after it has planned a strike, it lurches after you instead of hitting. Friendly tiles say "melee incoming: shift 2+ columns away and it chases instead". While still closing in, melee mechs drift a column toward their target.
- R-8's Brawler and Breaker keep their scripted orders and do not chase.
- `enemyMoves: false` turns all of it off.

TENTATIVE: which enemies move, how far (`scoutSteps`, `shieldSteps`, `chaseSteps`), and the 1-column melee reach. Five older tests placed a melee foe several columns from its target and expected a hit; they now place it in the target's column.

### Balance

`npm run sim` (the default run count), same bot as v0.9:

| Bot | First Decon, v1.0 | v0.9 |
| --- | --- | --- |
| Careful, Lootbox / Mine / Robobuddy | 62% / 67% / 68% | 67% / 71% / 71% |
| Passive | 44% | 51% |
| Greedy | 65% | 68% |
| Careful, goes deeper once: clean after 2 legs | 39% | 33% |
| Greedy, goes deeper twice: clean after 3 legs | 22% | 16% |

- The guardian room makes reaching the first Decon about 4 points harder. With FOREMAN at 11 HP it was about 7 points, so it was cut to 9.
- Deeper runs got a little easier: a guardian and escort is a smaller fight than a room-8 or room-12 pack with its extras, and the rare card helps. If deeper legs should stay as hard as v0.9, raise the later guardians' HP or let the guardian join the pack instead of replacing it.

### Not checked

- Not played in a browser. The build and all tests pass, and the screens type-check, but nobody has looked at the art band, the level strip or the press warnings on a phone.

## What v0.9 adds

Prompt 12: the Hangar and the Last Safe Room earlier, and more basic enemies so fights scale with depth.

### Nightmare Rooms earlier

- The Hangar That Breathes and the Last Safe Room now open from tier II (room 5, or earlier with high Threat), not III. Their tier-IV extras are unchanged: the Hangar's second chassis, and a hidden mech in a surveillance Safe Room.

### Four new basic enemies: the Light Mech's cousins

All four are piloted, anonymous, and fit the existing systems: escape pods, Cockpit Parts, random enemy equipment, magazines, part damage and cover.

| Enemy | HP | Damage | From room | What it does |
| --- | --- | --- | --- | --- |
| Scout Mech | 3 | 1 | 2 | Acts before the rest of the pack. Whatever it hits is SPOTTED: every other enemy aims a step better at it this turn. |
| Gunner Mech | 5 | 1 | 3 | Two bursts a turn, each with its own aim roll and round, so it reloads every other turn. |
| Shield Mech | 6, armor 1 | 1 | 5 | Covers the enemies beside it: your direct-fire hits on them lose a point, as the Command Relay does. |
| Mortar Mech | 4 | 2 | 5 | Marks a column, not a unit: "SHELLING column N". Whatever stands there takes 2, ignoring cover, and the columns beside it take 1. Then a turn loading the next shell. Shift out of the column to dodge. |

- Their pods produce suitable pilots: Scout → Scout; Gunner → Assault; Shield → Heavy or Assault; Mortar → Technician or Heavy.
- Friendly tiles warn "SHELL INCOMING … Shift out!" and "SPOTTED". The enemy tile shows "SHELLING column N" or "LOADING A SHELL".

### Packs scale with depth

The old pack roll is untouched. A layer on top adds:
- **Cousins:** each Light in the pack may become one of its cousins: 10% at room 2, +10% a room, capped at 50%. Which cousins are possible depends on the room.
- **Extra basic mechs:** +1 at room 7, +2 at room 10, +3 from room 13 (`basicExtraFrom`, `basicExtraEvery`, `basicExtraMax`). Weights: Light 4, Scout 3, Gunner 3, Shield 2, Mortar 2 (`basicPool`).
- **Pack size:** room 1 averages under 2 enemies, unchanged. Room 10 averages more than 0.7 enemies more than room 6, and room 13 more again. Overflow arrives through the existing queue, two a turn.
- **Route preview** names the cousins that can appear and how many extras to expect.

### Fixed along the way

- Things scheduled by Nightmare Rooms now take their places before the pack, so a full lane can no longer crowd out a Dead Frame.
- An R-8 captive who bolted on foot was still marked "captured" while running across the field. It now counts as loose until caught or gone.

### Balance

| Bot | First Decon | Clean after 2 legs | Clean after 3 legs |
| --- | --- | --- | --- |
| Careful, Lootbox / Mine / Robobuddy | 66% / 71% / 72% (v0.8: 65 / 71 / 74) | — | — |
| Careful, goes deeper once | 72% | 34% (v0.8: 46%) | — |
| Greedy, three legs | 67% | — | 16% (v0.8: 26%) |

- The first leg is unchanged. Deeper legs are clearly harder, as asked. The knobs are the extras schedule, the cousin cap (`variantMax`) and the weights.

## What v0.8 adds

Brief 7: Nightmare Rooms, to make the Red Hall a real risk. This section is the completion report the brief asks for, in its order.

### Threat depletion observed, and the bands chosen

- **Depletion in the source:** −1 Threat on entering a room after a room where nothing was stripped (since v0.7). Stripping a wreck adds +1. Nothing else drains it.
- **Measured** over 600 runs each, at every room start:
  - Careful bot: median 1, never above 3.
  - Greedy bot (red halls, strips everything): median 5, 75th percentile 8, 90th 13, 99th 20, highest seen 29.
- So the brief's 10/20/35/50 bands would be "never" or "almost never". Per its TUNE LATER note, I recalibrated rather than adopting that scale:

| Threat | Band | Severity | Danger term |
| --- | --- | --- | --- |
| 0–3 | Low | — | 0 |
| 4–7 | Elevated | — | 1 |
| 8–12 | High | +1 tier | 2 |
| 13–19 | Severe | +2 tiers | 3 |
| 20+ | Extreme | +2 tiers, and every Crisis costs +1 Madness more | 3 |

- **Severity:** the room sets the base (I from room 1, II from 5, III from 10, IV from 15). Modifiers: the Threat band above; +1 at Madness 6+ (Madness here rarely passes 6, so 60% of the briefs' 0–10 scale); +1 for a second Red Hall in a row. Capped at IV.
- It uses Threat after that room's entry decay. Nothing decays again for entering or looking at a Nightmare Room.
- **Danger and odds** follow the brief: Danger = clamp(Severity − 1 + band + risk − preparation, 0, 7). Clean is 75% − 8% × Danger, Complication 20% + 3% × Danger, Crisis 5% + 5% × Danger.
  - Risk: Cautious 0, Standard 1, Reckless 2.
  - Preparation comes from stats, items and earlier choices, as each option says.
  - The outcome is rolled once on choosing and stored. Reopening the screen never rerolls.
- **How often:** a Red Hall holds a Nightmare Room 60% of the time (`nmChance`), while any eligible room is unseen. Each room appears once a run. Entering costs Madness equal to the tier, once. A crew pilot with Mental 7+ takes 1 off it, never below 1. Each room allows 3 actions, then only Leave.

### Which rooms work

All six are functional and reachable in play; the random-play test reaches the Choir, the Staircase, the Reliquary and the Wrong Robobuddy. Every choice shows its cost, reward, all three odds, what its Crisis does, what can follow you, what helps, and whether a stalker may be involved.

- **The Captive Choir (I–IV), with THE CONDUCTOR.** It has its own screen of out-of-sync eyes and waveforms.
  - Three captives with three distinct states. A compromised captive looks frightened until checked.
  - A free pilot you let go, or who escaped, can be one of them: the same record.
  - **All six branches work.** Negotiate (1 Energy; releases one); Interrupt (1 Energy; Skill 6+ and a Toolkit or Acoustic Dampener help); Isolate (needs a real Signal Isolator or Communication Monitor; afterwards the Conductor can never reach your radio this run); Question (Observation and Mental help; a Crisis plants a lie that a second question exposes); Open the Compartments (reckless while synchronized); Accept the Offer.
  - Accepting creates a real agreement. Breaking it later makes Interrupt, Isolate or Open one step more dangerous, and the Conductor says so.
- **The Hangar That Breathes (III–IV): CASKET-13.**
  - Choices: Inspect the reactor (Observation or Skill 5+), Power it up (2 Scrap, 1 Energy, +1 Scrap if the reactor needs repair), Assign a pilot, Strip it, Abandon.
  - **As yours:** 14 HP, 4 melee damage, every third blow splashes 2 into the columns beside its target. +2 Madness each fight, 1 less with a pilot aboard.
  - **Reactor:** it heats a point each fight unless a pilot supervises it, warns at 3, and surges at 4 (2 to itself and its neighbours, then back to 1). "Vent the reactor" in a fight costs 1 Energy.
  - **Assigning** uses the ordinary assignment rules, so a captive must be Cooperative and the usual loyalty and bolt rules apply.
  - **Hostile CASKET-13** happens only on a Crisis. At tier IV, the Power-up Crisis also wakes a second, separate chassis that follows you as a Dead Frame.
- **The Cinder Reliquary (II–IV): ASHMOUTH CHARGE.**
  - Choices: Take it, Stabilize first (1 Energy, or Skill 6+), Strip it, or Detonate in place (every enemy in this room's fight starts 2 HP down; Threat +1, or +2 and your stalker learns where you are on a Crisis).
  - **The weapon** is a one-shot card: 9 damage, 3 splash to the enemies beside the target and to your unit straight across, +2 Threat.
  - **Heat** climbs a point every room transition. A notice comes at 3, and another at 4 saying it fails at the next transition. Then it fails: 4 to Jubey, +2 Threat, the card gone.
  - **Answers on the route screen:** Vent (1 Scrap, −2 heat), Abandon, or fire it.
  - At Severe Threat or higher, firing pulls a real active stalker a room closer. It never invents one.
- **The Wrong Robobuddy (II–IV).**
  - The room reads Robobuddy's real state: active, wrecked, reassembling, or never had one. Its text changes to match.
  - Choices: Inspect with Observation, Approach, Send the real Robobuddy (only if it is active), Attempt Reconstruction (only if it is a wreck and a real wreck holds the Scrap; it calls the normal rebuild), Destroy it in this room's fight, Leave.
  - The real Robobuddy's unit, record and counters never change. The imitation is an enemy with 4 HP and 1 damage that copies Robobuddy's wreck collecting.
  - On an Approach Crisis it follows you into a later fight. At tier IV, the Dead Frame comes instead.
- **The Staircase with Too Many Landings (I–IV).**
  - Choices: Follow the Emergency Lights, Map the Staircase (Skill or Observation; reveals the next room and makes the next Nightmare Room one step safer), Follow the Voices (reckless; a lost pilot can join you), Use a Pilot Scout (can tell you which door your stalker waits behind), Turn Back.
  - **At tier III+**, 60% of the time the thing climbing is a real Dead Frame. You get Prepare an Ambush (it arrives 3 HP down) or Obstruct Its Route (2 Scrap).
  - **Turning back** with one climbing schedules it for a later fight. The preview says so.
  - Room count, branches and save continuity are untouched.
- **The Last Safe Room (III–IV).**
  - Its condition is decided when the room is made: genuine (about 40%), malfunction, surveillance or trap. Higher Threat tilts it toward trap. A real cue line matches each state, such as the terminal showing your pilot's name.
  - Choices: Rest, Repair the Army (2 Scrap), Inspect Security, Gather Supplies, Seal the Room (1 Scrap), Neutralize the hidden mech (only once Inspect has found it), Leave.
  - A trap (or surveillance at tier IV) hides a damaged mech with a chassis ID. A Crisis on Rest or Supplies schedules that exact chassis as a Dead Frame. Neutralizing or sealing it cancels that.

### Delayed consequences that can occur

- **Dead Frame** (pending Zombie) can come from: the Hangar Power-up Crisis at tier IV; the Wrong Robobuddy Approach Crisis at tier IV; the Staircase when you turn back with it climbing, or an Obstruct Crisis; the Safe Room Rest or Supplies Crisis with a hidden mech.
- **Imitation** (pending Zombie-type) can come from the Wrong Robobuddy Approach Crisis below tier IV.
- **Transmission disturbance** can come from: the Choir (Negotiate Crisis, Interrupt Crisis, Isolate Crisis, Accept Crisis at tier III+); the Wrong Robobuddy Inspect Crisis; the Safe Room Inspect Crisis in a surveillance room; the Staircase Voices Complication at tier IV.
- **Navigation disturbance** can come from the Staircase Lights or Map Crisis.
- **Caps:** one Zombie-type, one transmission and one navigation at a time. A second one is refused with a log line, and previews say "already one following you".
- **Recorded on each:** origin room, event, choice, entity (chassis ID), severity, Threat at the time, window, foreshadowing and status (pending, active, resolved, canceled, expired).
- **Windows:**
  - Zombie-types: the next fight, from the next room. If no fight comes in 2 room transitions, they expire with a log line.
  - Transmissions: 2 transitions.
  - Navigation: the next room.
- **Immediate encounters** go into this room's fight, and the preview says so: hostile CASKET-13, the imitation via Send or Destroy, the Staircase's Ambush or Voices, an extra Light Mech or Level 2.

### Do Zombie mechs enter later fights?

- **Yes.** Verified by tests 30, 35 and 40, which play the run on to the next room's fight, and by the random-play test, which reaches the Dead Frame.
- **On arrival** the log reads "NO PILOT DETECTED" with its chassis ID, and the route screen warns "Something heavy, chassis …, has been following you since room N" until then.
- **The Dead Frame:** 8 HP, 2 melee damage. It closes only every other turn through the normal melee closing. One Reassemble (+2 HP), telegraphed a turn ahead. At tier IV, one Sudden Motion lurch, also telegraphed. No pilot, no capsule, no recruit, no stalker bounty. Its wreck is ordinary salvage.

### Transmission glitches

- **Mechanical:**
  - While a disturbance is active, room intel is marked UNVERIFIED and can be wrong (the existing questionable-intel path).
  - A crew pilot with Observation 6+ identifies the corrupted line: "repeated voice pattern, duplicate timestamps, Conductor origin".
  - Ending it: "Purge the comms" (2 Scrap, or free with a Technician's Toolkit), isolating the Conductor in the Choir, or waiting 2 room transitions.
- **Presentation-only:**
  - The SIGNAL ANOMALY lines: the stuttering relay, "All clear. All clear. All clear.", and "Then why is something moving behind you?".
  - The orange jitter style (off under reduced motion) and the Conductor's screen.
  - Buttons, costs and odds are never altered. A test checks that the legal actions are identical with and without a disturbance.

### Not done, and unsupported dependencies

- **PRATTLE-9 and the Silent Access Coupler do not exist in this build.** The Conductor is its own system, nothing grants anything digital powers, and test 49 just confirms there is no PRATTLE-9 to affect.
- **The Dead Frame is a new unit (`deadframe`).** The game already had a "Zombie Mech" enemy (`zombie`). I left it alone and did not rename either.
- **No PRATTLE-9 commentary on disturbances.** R-8's radio lines are not themselves corrupted. The disturbance shows on the route screen, in the log and in Nightmare Rooms.
- **CASKET-13** has no separate "valid control mode": powered up unpiloted, it acts as an autonomous ally. Its pilot is supervision. "Emergency extraction" is the ordinary frame-loss ejection when it is destroyed with a pilot inside.
- **The Choir's "subsystem damage" Complication is presentation only** (the ward's lights fail behind you), so a nonviolent fix carries no hidden cost.
- **The sim bot takes one cautious or standard action per Nightmare Room and leaves.** It never fires ASHMOUTH on purpose, never claims CASKET-13 deliberately, and rarely triggers delayed consequences (0.07 a run on three-leg greedy runs). Those paths are covered by the 56 brief tests and the random-play test, not the sim.

### Tests and results

- **391 tests pass:** 56 new in `brief7.test.ts`, one or more per required test, numbered 1–50.
- **The random-play test** also checks:
  - Consequence caps and windows, unique effect ids, rooms seen once, ASHMOUTH heat ≤ 4, at most one CASKET-13 and one Robobuddy.
  - That play reaches the four lower-tier rooms, an active transmission and a Dead Frame on the field.
- **Bugs found and fixed:**
  - A planted lie showed the captive's true state.
  - A Tracking Relay runner could spawn while that pilot was already back in an R-8 frame.
  - QA fights skipped scheduled Dead Frames.
  - The save key had not moved to v9.
- **Manual check:** screenshots at 390 px of the Choir with the Conductor's screen, the Hangar's previews, the route screen with a SIGNAL ANOMALY line, ASHMOUTH at critical heat and a follower warning, and a Dead Frame telegraphing REASSEMBLING.

### Balance

| Bot | Reached first Decon | v0.7 |
| --- | --- | --- |
| Greedy (always the red hall) | 66% | 75% |
| Greedy, three legs, walked out clean | 26% | 41% |
| Careful starts | unchanged (64–74%) | — |

- The Red Hall now costs something: greedy runs lose about 9 points before the first Decon and 15 over three legs. That is with a bot that takes only cautious or standard options and then leaves. They meet 2.2 Nightmare Rooms per run, 3.5 over three legs.

### Remaining TUNE LATER

All of the brief's §17, plus:
- the recalibrated bands;
- `nmChance` (60%);
- the three-action limit;
- the Mental ward threshold (7);
- Dead Frame and CASKET-13 numbers;
- ASHMOUTH heat per transition;
- how long transmissions last;
- the Safe Room state odds;
- whether the Staircase may repeat in a run.

## What v0.7 adds

Prompt 10: fewer shots at non-combat bots; items 2, 3, 7, 9, 10 and 15 from the improvement list; and restraint items as capture tools.

### Enemies look past non-combat bots

- Random picks are weighted. Lil Robobuddy, Machine Possum, Clampjaw, Containment Pod and Bulkhead count 0.1 against 1 for anything that fights (`noncombatWeight`). Next to Jubey alone, each takes about 5% of random picks, down from about 19%.
- The tactical quarter of picks never chooses one of them while anything else is in reach.
- **Bots that build toward a threat over turns** are excluded or reduced less. The Builder Drone (timed builds) and the Unfinished Warframe (startup) keep full weight. The Scrap Shepherd, which piles Scrap to feed the Warframe, counts 0.6 (`buildingWeight`).
- **Unchanged:** ally mechs, frames, walkers, pilots on foot and every fighting bot are still picked uniformly. The Threat Beacon is still an absolute decoy.

### 2. Threat drains per room, not per turn

- The point-per-turn drain inside fights is gone. Entering a room after one where you stripped nothing takes Threat down by 1 (`threatDrainPerRoom`), with a log line.
- The drain happens before a new stalker is checked for, so a stalker needs Threat 5 after the drain.

### 3. Enemy equipment from room 3

- Rooms 3–4: 10% for one item (`gearDepth`). Rooms 1–2 stay clean. Room 5 on is unchanged.

### 7. The log, grouped by turn

- A "— Turn N —" marker starts each turn. The log shows the current turn open and folds earlier turns and room paths, each with its line count.
- **Chatter** (radio dialogue in curly quotes, bracketed sound captions, QA lines) is hidden behind a "Show chatter (N)" toggle.

### 9. Part damage

- A hit of 2 or more after armor on an enemy machine that survives has a 20% chance to knock out one intact part, 40% from 4 damage (`partHitChance`, `partHitMin`, `partHitBig`). Each part goes once.
- **Sensors:** one step worse aim, and a Laser Sight stops working.
- **Weapon:** −1 damage (never below 1), and an Extended Magazine no longer feeds.
- **Actuator:** the shoulder Missile Pod is dead, and a melee unit closes only every other turn and cannot charge.
- Shown on the unit sheet: SENSORS DOWN, WEAPON DAMAGED, ACTUATOR DAMAGED.
- Applies to enemy machines that attack. Not to capsules, relays, drones, riflemen or the Prisoner.

### 10. Positioning and cover

- **Cover.** A Bulkhead or Containment Pod covers the friendly units in the columns beside it. A Command Relay does the same for enemies. Cover takes 1 off each direct-fire hit: machine guns, slugs, bursts, rockets, enemy and ally gunfire, pilot sidearms. Melee, lock-on missiles, the Missile Pod, thrown items and splash ignore it. The tile shows "in cover (Bulkhead): −1 per shot".
- **Range.** Enemy direct fire at a target four or more columns across loses a step of aim.
- **Shifting.** Any ally that can move gets Shift left / Shift right, free, once a turn. Jubey pays 1 Energy (`jubeyMoveEnergy`). Bulkheads, Pods, Beacons, Gun Nests and a booting Warframe stay put.
- Enemies do not reposition. That is the next step if positioning should matter more.

### 15. App.tsx split

- `App.tsx` is down to the shell: save/load, header and screen choice. Each screen is its own file in `src/ui/`.
- The split was mechanical: no behavior change, and the screenshots match.

### Restraint items as capture tools

- **Ranks:** Industrial Lockbands and Magnetic Ankle Locks are rank 1, Reinforced Cuffs and Remote Release Shackles rank 2, the Armored Restraint Harness rank 3. Gags and relays cannot capture.
- **In a fight:** tap a grounded escape capsule or a pilot running on foot. A "Restrain: (item)" command appears for each restraint you carry, with its odds. It costs 1 Energy, one try per target per turn. Flying pods cannot be reached.
  - On a success the pilot is bound.
  - On a miss you keep the item, and they bolt next turn.
  - An anonymous capsule settles its occupant on the first try. An empty one says so.
- **On the recovery screen:** "Restrain with (item)" sits beside Secure for an opened pod.
  - A miss on a hostile or frightened pilot lets them run.
  - A miss on anyone else just rules that item out for them.
- **Odds** (clamped 5–95%): 25% + 15% × rank − 3% × Endurance − 3% × (level − 1) + 5% × (loyalty band − 1).
  - Cooperative +20%, frightened +5%, hostile −15%, incapacitated +35%, subdued +30%.
  - Still sealed in a capsule −10%; a damaged capsule or a pilot at 1 HP +10%.
  - Example: a level 2 cooperative pilot with Endurance 4, in Cuffs, is about 65%.
- **Bound captives** need no Clampjaw or Pod. The crew walks them, at most 2 (`boundMax`), wearing the item that bound them. That item works as normal captive equipment from then on: strain, harshness, loyalty. Capture confiscates their own kit first, as before.

### Fixed along the way

- A pilot handed back in Bishop's exchange no longer becomes a tracked runner because of a Tracking Relay. The fuzz test found it once bound captives made the exchange easier to reach.

### Balance, as measured

| Bot | Reached first Decon | v0.6.1 | v0.5 |
| --- | --- | --- | --- |
| Careful, Shabby Lootbox | 65% | 68% | 61% |
| Careful, AM Mine | 71% | 73% | 68% |
| Careful, Lil Robobuddy | 74% | 81% | 66% |
| Careful, old cards only | 68% | 78% | 64% |
| Greedy | 75% | 79% | 71% |

- The three starts are close again: Robobuddy is 9 points above Lootbox, not 13. It is downed about 0.1 times a run instead of 0.8, so it collects its free wreck most fights rather than soaking shots.
- Greedy runs are now stalked 71% of the time (21% in v0.6), and three-leg greedy runs eliminate 0.33 stalkers a run. Careful runs still almost never reach Threat 5, because they strip little.
- The sim bot does not shift, take cover or use restraints. Those systems are covered by tests and the fuzz run, not the sim numbers.

## What v0.6.1 changes

- **Robobuddy reassembly takes two rooms** (Prompt 9). Rebuilding it on the recovery screen still takes the wreck's Scrap and cancels the pending Threat at once. It then sits out the next two rooms and rejoins at the start of the third, at half HP: rebuilt after room 5's fight, it is back for room 8. If the line is full when its room comes, it waits in the rig until a slot opens. The route and recovery screens say which room it returns in. Tunable as `RULES.buddyReassemblyRooms`.
- Effect, measured: careful Robobuddy runs reaching the first Decon went from 84% to 81%. It is still the strongest start, mostly because random targeting makes it a decoy during fights. Also raising the rebuild cost to 2 Scrap only took it to 78%.

## What v0.6 adds

Brief 6: escape pod recovery, enemy equipment, Observation, Robobuddy reconstruction and Threat stalkers. This section is the completion report the brief asks for, in its order.

### 1. Implemented

- **Post-combat recovery.** A pod still on the floor when the last fighter drops no longer keeps the fight going. It waits on a new screen, COMBAT COMPLETE — RECOVERY AVAILABLE, which lists pods, wrecks (with their Scrap), damaged chassis and Robobuddy. Flying pods and running pilots still keep a fight going: they are getting away. Nothing has to be opened before you leave.
- **Escape pods.** Light Mechs (30%) and Level 2 Mechs (40%) may fire their cockpit as they die. An R-8 ejection or a stalker's cockpit gives a named pod. Opening a pod has four outcomes (cooperative, frightened, hostile, incapacitated), or an empty pod when the pod's own record says so. Choices: recruit, secure, medical, question, release, or leave it sealed.
- **Enemy equipment.** Add-On Missile Pod, Extended Magazine and Laser Sight, rolled once per enemy from the brief's depth table. Ranged enemies now have a 4-round magazine and a telegraphed reload turn, because Extended Magazine needs one to extend.
- **Observation (Obv).** A fourth pilot stat, rolled and raised like the others. Discovery chance is 10% + 6% × the party's best effective Obv − concealment, clamped to 5–90%. Equipment is checked once when an enemy enters, and once more with the new **Scan for mods** action (1 Energy, once a fight).
- **Random targeting.** 75% uniform among legal targets, 25% tactical.
- **Robobuddy reconstruction** from one wreck's Scrap, with a loss penalty only if you leave it a shell.
- **Threat stalkers.** Heavy Hunter, Recon Stalker, Recovery Predator and Nightmare Stalker, one at a time from Threat 5. Each has a level, a route state and a door it waits behind. Eliminating one shows STALKING THREAT ELIMINATED and takes Threat down by its level plus the difficulty bonus.
- **Orange route snippets** above the path choices, drawn from the stalker's real state.

### 2. Existing systems reused

- Capsules and `launch()` from v0.4 carry named pods. Pods become the recovery screen's records when the fight ends.
- `makePilot`, the level tables, specializations, traits, loyalty bands and items from v0.5 make pod pilots and stalker pilots. These are ordinary roster records, so custody, strain, talking, recruiting and equipment all apply.
- Securing a pod uses `takeCaptive`, so the one-captive-per-holder rule and the Cockpit Parts key are the existing ones.
- Claiming an abandoned chassis uses `spawnFrame`. A random fault and half HP make it a damaged frame.
- `setPilot` decides what an escape means. A released or abandoned R-8 pilot gets R-8's replacement-frame rules; a pilot wearing a Tracking Relay becomes a runner.
- Stalker units are ordinary enemy units with tags, melee closing, armor and the new equipment.

### 3. Proposed or incomplete

- **Subsystem damage disabling equipment** (sensor damage switching off a sight, weapon damage switching off a magazine): there is no subsystem damage to hang it on. Smoke and ECM still work through the accuracy steps, and the sight adds on top of them.
- **Intact capture improving equipment salvage**: not built. Each installed item gets one salvage roll when its enemy is destroyed: a Laser Sight becomes a Stabilized Targeting module, anything else 2 Scrap.
- **Cover, elevation and line of fire for missiles**: the lane has none. The missile pod reaches anything a ranged weapon can, including overhead targets.
- **More than one stalker at extreme Threat**: `stalkerMax` is 1. At Threat 9+ the active stalker closes two rooms per transition instead.
- **"Search nearby rooms" and "react to combat noise"**: movement is distance-based. A missed interception makes it pick a door again; the Recon Stalker reads your last path 75% of the time.
- **Stalker art and per-archetype models**: they reuse the heavy-frame token. A ◆ marks them.

### 4. Targeting changes

- Every ordinary attack: 75% a uniformly random legal target, 25% tactical. Tactical means the most wounded target it can reach, with exceptions: Level 2s, Zombies and the Patient still go for an awake Warframe; the Infested still hunt Jubey at high Threat or Contamination; the Predator prefers machines; the Nightmare Stalker prefers people.
- Kept as explicit exceptions, applied on top: the Threat Beacon decoy, the saboteur run at the Warframe, the Latchback covering Bishop, the Widow's capsule recovery, the Needleback's mark, Bishop's orders.
- Melee range is checked first, so a random pick never lets a melee unit skip closing. The Missile Pod picks its own target and can hit overhead units.
- Survivability: no ally HP was raised. Robobuddy gets reconstruction. Everything else takes its share of fire as the brief intends.

### 5. Robobuddy recovery

- At 0 HP it becomes a shell: off the line, no strippable wreck, record kept (`state.buddy`).
- On the recovery screen: RECONSTRUCT ROBOBUDDY from any wreck holding at least `buddyRebuildCost` Scrap. That Scrap leaves the wreck, so it cannot also be stripped. It comes back at 50% HP, rounded up. Since v0.6.1 it sits out two rooms first.
- If you leave it a shell, Threat +1, once per destruction. It stays rebuildable from a later wreck, with no refund.
- **Changed from the brief**: the cost is 1 Scrap, not 2. Ordinary wrecks here hold 1 Scrap, so a cost of 2 meant almost no rebuilds before room 5. Raising every wreck to 2 Scrap made the whole game about 15 points easier (see Balance).

### 6. Pod occupants

- **Named**: an R-8 pilot or a stalker's pilot. Opening it shows that exact record, with its stats, gear and story state. Its outcome follows its loyalty band, or incapacitated at 1 HP.
- **Anonymous**: the pilot id is reserved when the pod fires. That id is the Cockpit Parts key shared by the wreck and the pod. Opening generates exactly one pilot: specialization from the origin mech (Light: Scout or Assault; Level 2: Assault or Heavy; Widow: Recovery or Technician, and so on), level from depth, all four stats, a gear profile, and condition and loyalty from the outcome. They are marked as qualified for their origin mech. Incapacitated pilots rest a room before taking a frame.
- A pod clamped during the fight settles its occupant when custody opens, so custody always sees a person.
- Left sealed: a named pilot escapes. An anonymous occupant is never generated.

### 7. Stalker difficulty and Threat reduction

- Expected enemy level for a room: 1 + ⌊(room − 1) / 3⌋. The game had no enemy level curve, so this is new.
- Stalker level, fixed at creation: expected level + 1 at Threat 5–6, + 2 at 7–8, + 3 at 9+. HP is the base plus 2 per level above 1. Damage is the base plus 1 per two levels above 1.
- Difficulty rating: level + 1 per equipment card.
- Reduction: level + max(0, rating − expected level for the room it dies in). Threat never drops below 0. The reduction applies once per stalker.
- Counts as eliminated: frame destroyed with an unpiloted stalker, or the pilot dead, captured or recruited. A pilot who gets away leaves it unresolved: it returns 3 rooms out in a refit, same level.

### 8. UI changes

- **Route**: orange snippets, and Robobuddy's shell status.
- **Battle**: equipment icons on identified enemies (◎ sight, ▮▮ magazine, ⇈ missile pod, solid when ready), a red dot on any enemy whose Laser Sight is aiming (shown before it is identified), RELOADING and last-round status, ◆ on stalkers, and the Scan for mods button.
- **Events**: the recovery screen.
- **Anywhere**: a notice card for STALKING THREAT ELIMINATED.
- **Crew panel**: the Observation row with its discovery chance, plus a qualified-for and resting note.
- **Saves**: a version 6 save loads, migrated.

### 9. Tests

312 pass: 52 new in `brief6.test.ts`, one or more per validation scenario, numbered to match. The fuzz invariants also cover pods, Observation, Robobuddy, stalkers, wreck Scrap and ammo, and the random-play coverage check now requires the recovery screen, every stalker state, an opened pod, a revealed item and a reload. Four existing tests changed: three because a pod on the floor now ends a fight, or because Observation shifts seeded rolls; one because Madness could make its Slug misfire under the new seed.

### 10. Known issues and unsupported dependencies

- **Robobuddy is now the strongest start** (see Balance). Random targeting means it absorbs a real share of fire, and it is rebuilt after most fights.
- **A captive stalker pilot who later escapes** does not restart the stalker: the elimination stands, as the brief asks for "securely removed".
- **Stalkers and R-8 never share a room.** If both would arrive, the stalker waits behind its door for another room.
- Subsystem damage, cover, and multiple simultaneous stalkers do not exist yet (see 3).

## What v0.5 adds

Brief 5: pilot equipment, progression, loyalty and three choice encounters.

- **Pilots are people.** Each has one record with a stable id: the same Needleback is the enemy pilot, the captive, the runner, and the crew member. The five R-8 pilots exist from the start with their own levels, specialties and gear.
- **Equipment.** Three slots, plus a fourth unlocked per pilot with 3 Cockpit Parts. Captives take gags, restraints and relays; crew take weapons, modules and support items. Capture confiscates crew gear; joining the crew hands captive gear back. Items move, never duplicate.
- **Cockpit Parts.** A 20% roll once per cockpit source: each anonymous piloted wreck, and each R-8 pilot once, however often they are recaptured.
- **Stats and levels.** Mental, Skill and Endurance rolled from the level table. XP from sorties, kills and safe inspections; each level adds a point and raises the stat cap. Nothing is ever rerolled or lowered.
- **Stat effects** use the brief's formulas and caps. Combined Mental and Endurance prevention stops at one point per hit.
- **Loyalty.** Five bands. Hostile and Unwilling pilots sit behind the orange-red barrier for assignments, but custody and equipment stay manageable. Partially Willing pilots show generalized expectations. Every restricted pilot gets an estimate or a named blocker. The betrayal roll stays hidden.
- **Assignments.** On foot (personal weapon) or in a salvaged frame (the frame's weapon). Captives in the field may bolt: telegraphed the turn before, and stoppable with Remote Release Shackles.
- **Custody over time.** Captives build escape strain each room; restraints slow it and relays show it. R-8 captives may ping their section through a suit transmitter, which gags do not stop, and shout to it when it is in the room, which gags do.
- **Encounters.** Empty-Cockpit Mech (25% damaged), Suspicious Cargo Above (15% toxic gas), Fleeing Pilot (Level 1 recruit; 80% start with 10–20% fading Madness).
- **Quartermaster crate.** Each Tech Stop offers three pilot items for Scrap.
- **Crew panel.** Opened from the "crew" button in the header.

## What v0.4 adds

### Kept from Prompt 6

The Salvage Leech's second pull strips 1 Armor; on a host with no Armor it falls back to making the host take +1 from every hit.

### Brief 3: capture, containment and the Prisoner

- **Clampjaw Drone, Industrial Lockbands, Cockpit Wedge, Mobile Containment Pod, Memory Tap**: all five cards.
- **Restraint Integrity** 0–100, shown as stable / strained / CRITICAL. Restrained machines stop fighting and strain every turn. Nothing escapes from a stable restraint without warning.
- **One captive each**: a Clampjaw and a Pod hold a single captive id. Transfers are atomic.
- **Custody**: when a fight ends with machines still restrained, each one is resolved in turn: keep it (needs a free holder), tap it, dismantle it, or let it go.
- **The Prisoner That Repairs Itself**: a multi-beat encounter. Its screen shows only ellipses and punctuation, with a bracketed sound caption. Each beat shows what it is about to do before you choose.

### Brief 4: melee closing, ejectable mechs, Relay Section R-8

- **Melee closing**: melee enemies are Distant, Closing or Engaged. Their card slides down the lane and they cannot hit until Engaged. Stun, foam and sealant stop the advance. Crane Hook knocks them back a step.
- **Five mechs**: Needleback Courier, Latchback Brawler, Gantry Widow, Kilnheart Breaker, Relay Bishop, at the brief's stats.
- **Ejection**: each prepares for a turn (telegraphed), then the cockpit leaves as a capsule unit carrying the pilot. The capsule stays on the field for 1 or 2 turns and can be shot down, stopped, grabbed, or towed out by the Widow.
- **Persistent team**: five pilots with stable ids and one status each. Coordination (0–3), recovery, pursuit state and every spawn are derived from those statuses.
- **Replacements**: an escaped pilot returns once, within 1–3 rooms, in a replacement frame, at most two per room. Captured, dead and withdrawn pilots never spawn or speak.
- **Story**: five episodes in order from room 2, then Cut the Relay with five approaches (assault, network, flying pod, interception, negotiation).
- **Endings**: withdrawal negotiated, team broken, or commander captured. Each one cancels all further team spawns.

## What v0.3 adds

### Go deeper or get clean (overhaul idea 2)

- The descent is open-ended. A Decon Bay follows every 4th room.
- At Decon you either walk out (the run ends as a win and the room number is recorded as your best) or go deeper.
- Going deeper clears Contamination, heals 2, and starts a harder leg: +1 guaranteed Light per leg, the existing room 5+ tables, Zombie Mechs from room 6.
- Contamination: +1 per Infested hit on Jubey, +1 per room entered past the first Decon. Every 3 points adds one unplayable Contaminated Seal to each fight (max 3). At 9+ the Infested always hunt Jubey. Only Decon clears it. Jubey's token stains as it rises.
- Dying past a Decon records nothing.

### Starting loadout

One of three, chosen before room 1:

- **Shabby Lootbox**: one random basic item card (Fuel Canister, Flare, Maintenance Foam, Go Quiet, Crane Hook) and 1 Scrap.
- **AM Mine**: an auto-deploy card. Deploys itself every fight; after turn 1 the first enemy machine to enter or advance takes 2. Consumed when it fires. The rack holds 2 auto-deploy cards; spare mines can turn up as rewards.
- **Lil Robobuddy**: 2 HP ally. At the end of each fight it collects one wreck for 1 Scrap with no Threat and no Teeth.

### Armor and Powered Armor (Prompt 5)

- **Armor** deducts 1 per point from every instance of damage: card hits, ally shots, burn ticks, the mine, splash. A 1-damage hit on 1 Armor does nothing.
- **Powered Armor**: enemy, 3 HP, 1 Armor, 1 damage. Decisions made here, not in the prompt: it is an enemy, it hits for 1, it can join any pack from room 2 at 20%, it leaves a wreck and can host a Leech.
- Sim cost of adding it: 3 to 9 points off the first-Decon rate, depending on loadout.

### Brief 1: card expansion and encounters

All 12 base cards, all 7 variants, Wrong Hallway with its 5 navigation choices and 4 events, The Hallway That Eats Machines, The Drone Remembers, enemy Leech counterplay, and the behavior tags.

### Brief 2: improvised army and machine encounters

All 9 cards, The Patient Machine, The Assembly Yard, Assembly Line, coordinated commands, and the enemy responses to machine-heavy play.

## How the briefs were fitted to this game

The briefs say to implement the smallest compatible equivalent where a concept is not supported. These are those equivalents.

| Brief concept | In this build |
| --- | --- |
| Scrap costs | Machine and equipment cards cost Scrap to play, not Energy. A misfire refunds the Scrap. |
| Ally persistence | Machine allies stay between rooms while alive; their card stays bound to them and returns when they are destroyed. Structures (Bulkhead, Beacon, Gun Nest) last one fight. |
| Positions and movement | One lane of 6 columns per side. Gun Nest crawls one column a turn and clamps when it lines up. Builder's Instinct is "next job goes to the wreck". |
| Cover and line of sight | A Bulkhead covers one chosen ally. No enemy has cover yet, so the Ceiling Walker's "ignores ground cover" has nothing to ignore; its overhead rule is that melee enemies (Infested, Zombie) cannot target it. |
| Armor | A real stat (Prompt 5): each point deducts 1 from every instance of damage, to a minimum of 0. The Leech's second pull removes 1 Armor; on a host with none it does nothing. |
| Reactions | Dead Pilot's Reflex and Black-Box Recorder are armed by playing them, then fire automatically (Reflex first, then Recorder). Most machines die on the enemy's turn, when the hand is empty, so a prompt would rarely be usable. |
| Telegraphing | Each enemy's action for the turn is rolled at the start of your turn and shown on its token, including purges, Leech removal, jamming, scavenging and sabotage. |
| Possessed Builder malfunction | Rolled at the start of your turn so it is visible and the Manual Override Hand can cancel it. |
| Hostile Warframe startup | One action against its own side, then it stabilizes. Reset with 1 Energy, a Builder job, or the Hand. |
| Energy outside fights | Events use a full Energy bar (your cap). A Cold Reactor Cell charge can cover 1 of it. |
| Event fights | A pre-fight event that wakes something (Patient Machine, Assembly Yard) adds it to that room's fight. Wrong Hallway events start their own extension fight. |
| Hostile Patient after a repair | Stun, foam or seal it and it stabilizes into the promised ally instead of dying. |
| Variants | Tech Stop rebuilds, 2 Scrap, permanent, one per card instance. |
| Wrong Hallway trigger | The card arms it for the current room. Rooms also go wrong on their own 8% of the time. |
| Neutral maintenance machines | They exist in events. In fights the Faulty Access Badge applies to Drones only: they hold fire for 2 turns, then one check. |
| Enemy complications (brief 2 §12.5) | Mapped onto existing enemies: Drones scavenge wrecks, jam Builders and cut Leeches off; Lights go for an inert Warframe; Level 2s and Zombies prioritize an active Warframe and shake off Gun Nests. No new enemy units. |
| Commandeered Cockpit (brief 5 dependency) | Not in the game before this. The equivalent: salvaged frames (from the Empty-Cockpit Mech) that any eligible pilot can be assigned to, plus a hidden per-sortie betrayal roll for captives. |
| Dismounted pilots | "On foot" is an assignment: the pilot appears on your lane for each fight as a small unit with their own HP and personal weapon. Guns do nothing inside a frame. |
| Pilot Madness | Its own 0–100 scale per pilot, separate from your Madness meter. Effect: the chance a pilot freezes for a turn, reduced by Mental. +5% per Nightmare fight; Decon takes off 10. |
| Nightmare encounters | Fights with the Riflemen card, Wrong Hallway extension fights, and fights with the Prisoner. |
| Where stats apply | Endurance and Mental protect the pilot's own body: on foot, in toxic gas, and when their frame is destroyed. A frame takes its own damage. Skill and Madness apply both ways. |
| Specializations | Scout and Technician add Skill to inspection and technical checks. Assault adds damage. Recovery repairs its frame and is always found after ejecting. Heavy flies heavy frames. Command sharpens your machines. Untrained frame class: −2 Skill. Each improves at level 5. |
| Captive assignments | Partially Willing captives: on foot and ladders only. Cooperative captives: frames too. Assigned captives still count against their holder's one-captive limit. |
| Betrayal | Hidden chance per sortie by band and personality. More likely in a light frame or with their old section present; less with Remote Release Shackles, a Tracking Relay, or Panic Jack guarding them. A bolting pilot in a light frame takes the frame; otherwise they become a runner you can still catch. |
| Loyalty gains | Talking (once a room, gag off), treating injuries, an agreement not to field them against their section (broken if you do), and sorties. Time alone raises nothing. Harsh gear costs loyalty each room. |
| Blockers | Bishop: while any other R-8 pilot is still out there. Kilnheart (defiant): until treated. All R-8 captives warm up at 75% speed while the hunt is on. |
| Captive escape | Escape strain per room by band, less restraints and a Pod. At 100 they slip custody; with a Tracking Relay they turn up running in your next fight. No relay: "RESTLESS" from 70 is the only warning. |
| Gags and radios | Gags block speech: shouting to a section in the room. They never block the suit transmitter, which only a Local Signal Isolator stops and a Communication Monitor reports. |
| Pilot gear sources | R-8 pilots' confiscated kit, the Quartermaster crate at Tech Stops, Suspicious Cargo, and some fleeing pilots. |
| Capture eligibility (brief 3) | Small and medium machines at 3 HP or less, or disabled (stunned, foamed, sealed). Heavy frames (Level 2, Zombie, Kilnheart, Patient, Relay) are refused, and the unit sheet says so. |
| "Consumes a player action" | Playing the card is the action. Lockbands and Wedge cost Scrap, not Energy. |
| Fight end with captives | A fight ends when every enemy left is secured. Capsules on the field keep it going until they leave or are dealt with. |
| Pilot custody vs chassis custody | A restrained R-8 frame without a Wedge still ejects its pilot, during the fight or as you reach for the hatch. With a Wedge, the pilot can be pulled out at custody, if a holder is free. |
| Pod contents | A pilot, a capsule, a Drone, Powered Armor, or the Prisoner. It travels between rooms, unlike other structures. |
| Pod upkeep | Charged automatically at the start of every third occupied turn. You can cut power. Each missed cycle costs 20 seal; at 0 the captive is out. |
| Held captives between fights | Stable unless the holder is destroyed or the Pod loses power. Only the Prisoner keeps working on the Pod from inside. |
| Memory Tap choices | Hazard Scan reveals the next room; Weakness Analysis makes one machine in the next fight take +1; Cache Trace pays at the next Tech Stop (so a cache always has a real place). Corrupted reads are labeled UNVERIFIED. |
| Tapping pilots | Cockpits and capsules can be read. A pilot pulled out of a cockpit is a person and cannot. |
| Supervised Conversion | Exists for the Prisoner only (Recruit Under Supervision). |
| Melee range (brief 4) | One number per melee unit, used for both the rule and the slide. Infested start Closing; Zombie, Latchback and Kilnheart start Distant. |
| Ejection response window | The preparing turn, plus the 1–2 turns the capsule is on the field. |
| Destroyed before ejecting | 50% the cockpit blows clear as a damaged capsule; otherwise the pilot is lost. Wedged: 50% survives pinned in the wreck. Inside a reactor blast: 10%. All three are `RULES` values. |
| Kilnheart reactor | Heated at 7 HP, Critical at 4. Critical counts down 2 turns to detonation, shown on the token. Foam or sealant cools it one stage. |
| Bishop's orders | One per round, only with coordination 2+, and it costs Bishop its own action: Cover the Commander, Recover the Pilot, Organized Withdrawal, Press the Attack. |
| Flying command pod | Crane Smash and Crane Hook cannot reach it; everything else can. If it leaves, the next room opens Hunt the Flying Cockpit. |
| Network branch | A Command Relay unit (6 HP, 1 Armor) with two Drones replaces that room's pack. Destroying it drops coordination by 2. |
| Negotiation | Opens at leverage 2; "call them off" works at 3. Leverage: +1 per captured pilot, +2 for Bishop, +1 for the Widow lost, +1 for the relay cut. |
| First contact | The Needleback takes a Light's place in room 2's pack, so it looks like an ordinary patrol. |
| Animations | The melee slide and the Prisoner's screen are real CSS animation with reduced-motion fallbacks. Everything else is a status word and a log line. No art exists yet. |
| Madness thresholds | The briefs assume 5 on a 0–10 scale. Madness here rarely passes 6, so "high" is 3. |

## Readings I had to choose

- **"AM mine … hits first Mech that enters fight after first turn"**: a reinforcement arriving after turn 1 trips it; if nothing is inbound, the first enemy machine to act from turn 2 trips it. Under a strict "reinforcements only" reading it would almost never fire in rooms 1 and 2.
- **"max of 2 AD cards in loadout"**: a 2-slot auto-deploy rack. Only the AM Mine uses it so far.
- **Lil Robobuddy "collects 1 wreck at end"**: at the end of every fight, 1 Scrap, no Threat, no Teeth.
- **Builder Drone repairs Jubey**: the rig counts as allied Tech.
- **Builder Scrap Sorting**: capped at 3 per drone per fight so a stalled fight cannot farm it.
- **Threat Beacon**: the card is used up when played, so the 4 Scrap is paid once.
- **Red-Mouth Ammunition**: 3 rounds; playing it loads your next firearm card that turn.

## Not done, or thinner than the brief

- **Pilot portraits**: initials in a box. No art.
- **Commandeered Cockpit as its own system**: built only as far as frames and betrayal; there is no taking over an enemy mech mid-fight.
- **Personal combat beyond one attack**: on-foot pilots shoot; they do not dodge, take cover or carry items in the field.
- **Relays as separate damageable equipment**: relays only report; they cannot be damaged.
- **Loyalty from "fulfilled agreements" beyond the one agreement**: no other agreement types.
- **Scrap Shepherd recovering frames, Panic Jack guarding a pilot on foot, Unfinished Warframe piloting**: Jack can guard a frame or pilot unit (it deters bolting); the other two are not wired to pilots.
- **Sound**: none. Every audio cue in the briefs is a bracketed caption instead.
- **Distinct ejection animations**: each chassis has its own ejection text and capsule behavior. There is no per-chassis animation.
- **Clampjaw commands**: Apprehend, Transfer and Release exist. Reinforce is automatic while it holds. Hold and Retreat have no positions to mean anything.
- **Lockbands on pilots, band damage as a separate track**: bands are a count on the restraint, not damageable equipment.
- **Enemy rescue of captives**: the Latchback targets a Clampjaw or Pod that is holding someone. No other rescue behavior.
- **Subsystem damage (actuators, hatch, sensors)**: only the Wedge and the reactor are modeled. A "destroyed shoulder actuator" cannot happen.
- **Clampjaw closing in visibly**: its sheet says "moving in"; it has no slide of its own. Panic Jack does not shift either.
- **Needleback retreating behind teammates, intel accuracy limits**: it marks, shoots and ejects. Its report gives R-8 sharper aim at the start of their next fight.
- **Prisoner variants and piloted variant**: one behavior profile.
- **Captives identifying you to their faction, exchanges beyond the one negotiation option**: not built.

- **Per-unit art and animation**: none. All feedback is text.
- **Shepherd commands**: Hold and Feed the Warframe exist. Collect Selected, Retreat and Unload do not; there are no positions for them to mean anything.
- **Ceiling Walker**: Hunt, Drop, Climb and Scout exist. Perch and Scuttle do not.
- **Enemy cover, bosses, immune targets**: none exist yet, so those clauses have nothing to act on.
- **Neutral drones in Maintenance Shift**: described and reactive in text; they are not units on the lane until they turn hostile.
- **Manual Override long-term reactions**: flavor lines from the third use in a run. No mechanical effect.
- **Circular Route enemy**: a shell with no loot. What it actually is stays open.

## Balance, as measured

`npm run sim 1000` plays 1,000 runs per row with a heuristic bot. It rebuilds Robobuddy, opens pods, secures or recruits what it can and claims frames. It never equips or talks. "Careful" starts with Lil Robobuddy unless the row says otherwise.

| Bot | Past room 2 | Reached first Decon | v0.5 | Walked out clean |
| --- | --- | --- | --- | --- |
| Passive (no machines, no salvage) | 72% | 51% | — | 51% |
| Careful, Shabby Lootbox | 77% | 68% | 61% | 68% |
| Careful, AM Mine | 83% | 73% | 68% | 73% |
| Careful, Lil Robobuddy | 89% | 84% | 66% | 84% |
| Careful, old cards only | 87% | 80% | 64% | 80% |
| Greedy (red hall, strips everything) | 92% | 82% | 71% | 82% |
| Careful, goes deeper once | 89% | 84% | 66% | 58% |
| Greedy, goes deeper twice | 92% | 82% | 71% | 59% |

What that says:

- **Robobuddy runs are about 18 points easier.** Under random targeting the buddy absorbs a real share of the shots that used to go to Jubey, and it is rebuilt about 1.1 times a run for 1 Scrap. The knobs are `buddyRebuildCost` (2 would allow rebuilds only from heavy wrecks), `randomTarget`, and `buddyLossThreat`.
- **Lootbox and Mine runs are 5–7 points easier.** Pod pilots join the crew (about 0.7 a run), and the Jubey-focused fire is gone.
- **Measured and rejected:** wrecks worth 2 Scrap each, which added about 15 more points across the board. Ordinary wrecks are back to 1.
- **Stalkers mostly hunt greedy runs.** 21% of greedy runs and 41% of three-leg greedy runs are stalked. Careful bots rarely hold Threat at 5, because it drains a point every fight turn without salvage. The three-leg greedy bot eliminates 0.16 a run.
- **Enemy equipment starts at room 5**, after the first Decon, so it does not show in that column. Magazine reloads cost ranged enemies about one turn in five; on their own they changed survival by under a point.

## Open questions carried over

- Room 1 Infested is 75% and room 2 is 8% (`DEPTH`). Left as found.
- Everything under OPEN / TUNE LATER in both briefs is still open; the defaults are the briefs' proposed values.

## Source appendix

Original prompts and amendments, verbatim. Interpretation lives above, not here.

**Prompt 1 (2026-11-17)**

> Evaluate the Descent card game on my
> GitHub for starting a new build for it, as well as the first enhancements and additions to make

**Prompt 2 (2026-11-17), in reply to "Want me to start the new build on that foundation?"**

> Yes

**Prompt 3 (2026-11-18)**

> Overhaul ideas

**Prompt 4 (2026-11-18)**, with two attached briefs

> @"/mnt/user-data/uploads/21929cca-attachment.txt" @"/mnt/user-data/uploads/29fd95ce-attachment.txt" I’ll leave big overhauling for later. Do 2 and add a choice at start to make the first 2 rooms easier: shabby lootbox (random basic item card like a tossable fuel canister, plus 1 scrap) AM mine (auto deploy card, hits first Mech that enters fight after first turn for 2, you start game with a max of 2 AD cards in loadout and this one is consumable) or Lil Robobuddy (2 HP, collects 1 wreck at end without raising threat)
> Also add these new cards and their other content

"2" refers to item 2 of the overhaul list given in reply to Prompt 3: "Go deeper or get clean".

The two briefs are stored verbatim:

- `docs/briefs/01-card-expansion-and-encounters.txt`
- `docs/briefs/02-improvised-army-and-machine-encounters.txt`

**Prompt 5 (2026-11-18)**

> Push. Armor will deduct one point of damage from every damage instance. Add Powered Armor unit with only 3 health and 1 armor.

**Prompt 6 (2026-11-19)**, with two attached briefs

> @"/mnt/user-data/uploads/311fb14f-attachment.txt" @"/mnt/user-data/uploads/436e95f9-attachment.txt" Keep the fallback
> 2 briefs for next update

"Keep the fallback" answers the question asked after Prompt 5: whether the Leech's second pull should keep making an unarmored host take +1. "2 briefs for next update" was read as an instruction to build both now as v0.4.

- `docs/briefs/03-capture-containment-and-the-self-repairing-prisoner.txt`
- `docs/briefs/04-ejectable-mechs-melee-closing-and-the-pursuit-team.txt`

**Prompt 7 (2026-11-20)**, with one attached brief

> @"/mnt/user-data/uploads/1e8b0417-attachment.txt" Push later when there’s more updates.
> Pilot units and mechanics update

"Push later when there's more updates" answers the question asked after Prompt 6: v0.4 and v0.5 stay local until a later update.

- `docs/briefs/05-pilot-equipment-progression-loyalty-and-choice-encounters.txt`

**Prompt 8 (2026-11-20)**, with one attached brief (uploaded as `454339d0-attachment.txt`)

> Next update

Read as: build the attached brief as v0.6. With v0.4, v0.5 and v0.6 all done, there are now "more updates" for Prompt 7's "push later", so the branch is pushed.

- `docs/briefs/06-escape-pods-enemy-equipment-observation-robobuddy-stalkers.txt`

**Prompt 9 (2026-11-21)**

> Add a 2 room delay for the buddy to reassemble.
> Before doing so make a list of improvement options to the game

Read as: it sits out two full rooms after a rebuild. The improvement list was given in the conversation, not stored here.

**Prompt 10 (2026-11-21)**

> Reduce enemies targeting noncombat bots significantly. Don’t change them randomly targeting ally mechs, etc, and exclude or reduce the effect for any bots that build up a threat over turns.
> Do 2,3,7,9,10,15
> Make restraint items usable to capture, with chance of success based on target pilot and rank of item.

The numbers refer to the improvement list given in reply to Prompt 9:
- 2: Threat drain per room
- 3: early enemy equipment
- 7: grouped battle log
- 9: part damage
- 10: positioning and cover
- 15: split App.tsx

Read as: "noncombat bots" are the friendly machines and structures with no attack. "Build up a threat over turns" covers the Builder Drone, the Unfinished Warframe and the Scrap Shepherd. "Rank of item" did not exist, so restraints were given ranks 1–3.

**Prompt 11 (2026-11-21)**, with one attached brief (uploaded as `a93a3fc7-attachment.txt`)

> Next brief for fixing the lack of red hall risk

Read as: build the attached brief as v0.8, on top of v0.7.

- `docs/briefs/07-nightmare-rooms-conductor-zombie-mechs.txt`

**Prompt 12 (2026-11-21)**, answering "Do you want them to appear earlier?" about the Hangar and the Last Safe Room

> Yes.
> Add more basic enemies like light mech to scale up combats better

Read as: open both rooms from tier II; add basic piloted enemies in the Light Mech's weight class, and make packs grow with depth.

**Prompt 13 (2026-11-28)**

> Bigger descent update options, like simple card art as placeholder and expanding the dungeon level system

Answered in the conversation with a ranked list of options, not stored here.

**Prompt 14 (2026-11-28)**, answering that list

> Do 1, 2, 4 for descent

The numbers refer to that list: 1 dungeon levels, 2 placeholder card art, 4 enemies that move. Read as: build all three as v1.0 on a new branch, choosing the open details and marking them tentative.

**Prompt 15 (2026-11-29)**, with one attached patch (uploaded as `Descent-Opening-Improvements.patch`)

> Apply git patch for things like 3 card icons

Read as: apply the attached patch to the current build (v1.0) on a new branch. The patch's own title is "Preview Jubey shifts and illustrate starter cards"; it is committed as he sent it, and this note is a separate commit.

**Prompt 16 (2026-11-29)**

> Pull latest build and suggest quick enhancements

Answered in the conversation with a list of seven, not stored here.

**Prompt 17 (2026-11-29)**, answering that list

> 1-3, 5,7

The numbers refer to that list: 1 the blank box on the route screen, 2 the press shown on the board, 3 a shorter spawn log, 5 enemy tile identity, 7 deeper legs harder again. Item 4 (more card art) needs Anthony's drawings; item 6 (shift-destination hints) was not picked.

**Prompt 18 (2026-11-30)**, with two attached files (uploaded as `d4bf3d21-attachment.txt` and `cf172fb7-attachment.txt`)

> Gemini implementation brief for capture and workshop

Read as: build the attached brief as v1.3, on top of v1.2 (still an open pull request), fitting its helper names to this build's source.

- `docs/briefs/08-capture-and-workshop-refit-loop.txt`
- `docs/briefs/08b-capture-and-workshop-drop-in-modules.txt`

**Prompt 19 (2026-12-05)**, answering the cross-game appraisal, which ranked as item 2 "Deep Blue Sea's service record and save codes for Descent" and as item 3 Jubey's gear mastery for Twin Drakes

> Do 2 and 3

Read as: for Descent, item 2: carry Deep Blue Sea's service record (Record96) and save codes (SaveCode) into Descent as v1.4, on a new branch on top of v1.3, shaped to Descent's own content and look. Item 3 is a Twin Drakes build, done there.

**Prompt 20 (2026-12-25)**

> Do an overhaul of the UI, look at other game builds for inspiration and also consider popular card video games. It can be customized afterward. You can leave out card art but make simple placeholders if needed / Create a set of cards based on MT mechs, and their weapons. Don't use the weapons as straight conversions, instead focus on their more dramatic game opportunities.

Read as: v1.5 on a new branch from main (v1.4). Part one is the interface overhaul, with settings and tokens so it can be changed afterward. Part two is a card set from Mechanica Tactical's mechs and weapons, built on what those weapons do dramatically rather than on their numbers.

**Prompt 21 (2026-12-25)**, in reply to "Want me to update the playable page so you can try it on the iPad?"

> Yes
> Add a slot machine featuring Rare, spending dragon tokens. Make every spin at least be slightly valuable, and make 2 wild red dragon-themed big reward animations. Doesnt show up anywhere unless you have them, a semi-secret feature. Tokens a very uncommon special drop unless you last long in a run, then chance ramps up
> Add Batterer, Barger and plane creature-themed nightmare card encounters, based on worst case scenarios you could encounter while fighting them in MT. Special animation for each when they show up. No normal room option.

Read as: "Yes" updates the playable page to v1.5 (done). The rest is v1.6 on a new branch from v1.5. Rare is RA-RE. Barger is MT's second wreck giant, and the plane creature is MT's Deadstick. Each giant comes only as a Nightmare card in a red hall, never as a normal room.

**Prompt 22 (2026-12-25)**, in reply to v1.6's open questions and "Want me to put v1.6 on the playable page so you can try the giants on the iPad?"

> 1. The machine is another special place so it's in line with that rule of no ordinary encounters.
> 2. He has a dragon mode.
> 3. Still working on their models.
> 4. In at least one mode, yes, so you can turn that on by default for now.
>
> Update the page
> Create a stacked dungeon-style isometric map system, and fill it out with rooms chosen and unchosen as they're decided (unchosen darkened and faded, a later special ability can allow you to go back to them)

Read as: the four lines answer v1.6's questions in order (RA-RE's machine and the Nightmare-card rule; whether RA-RE is a dragon; the giants' names and models; whether tokens carry between runs). "Update the page" puts v1.6 on the playable page. The map is v1.7.

**Prompt 23 (2026-12-25)**, in reply to v1.7's open questions.

> 1. Advanced cards and items can give it, with 1, 2 or more opportunities to visit a missed room.
> 2. Ok for now
> 3. Yes
>
> Content addition options

Read as: the three lines answer v1.7's questions in order (the go-back ability; whether a passed-by hall's card shows its pack; a Wrong Hallway branch on the map). "Content addition options" asks for a list of content to add, to pick from.

**Prompt 24 (2026-12-26)**, in reply to the content addition options and "My picks for the next slice would be 1, 2, 7 and 17."

> Do your picks plus 6

Read as: build options 1 (return cards and items), 2 (the Wrong Hallway's branch on the map), 7 (hazard rooms shown on the map), 17 (sound), and 6 (elite packs). That is v1.8.

**Prompt 25 (2026-12-26)**, in reply to "Want me to update the page to v1.8 so you can hear it on the iPad?"

> Yes
> Do 11 and 12

Read as: "Yes" updates the playable page to v1.8 (done). Then build options 11 (card upgrades: spend Scrap at a Tech Stop to make a card stronger) and 12 (relics: rare passive items that last the whole run). That is v1.9.
