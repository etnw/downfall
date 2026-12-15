# Downfall (Slotter): rules and build plan

Version: 261215. Status: all four modes and the lab are built; the balance search is done. Replaces earlier versions (archived in `_archive/`).

What changed since v1: the official rule sheet was read (section 2), the chip layout was corrected (section 3), the user's answers on turns, winning and UI were added (sections 4 and 5), and the remaining open points are now small (section 7). v3 added an editable geometry; v4 changed it from a player-facing editor to a developer config file used for tuning and balance (section 4.1); v5 recorded the side-advantage evidence and the search method for the offsets (section 4.2); v6 added selectable chip starting orders (section 4.3); v7 moved the key step into the geometry file, per wheel (section 4.1); v8 makes two feeds of five chips per player the only starting layout, in every mode including solo (sections 3 and 5); v9 made the ghost chips on the far side in solo mode fixed behaviour; v10 corrects the colour order in the 5-5-3-3-1 / 4-4-2-2-1 starting order (4.3) and records that phase 1 (engine) is built; v11 recorded phase 2 (playable solo page) and the geometry measured from Diagram 3; v12 records the smaller key step, undo by wheel move, sound off by default and the greyed-out wheel rule; v13 recorded phase 4 (two players side by side) as built; v14 sets the key step to 6 degrees on every wheel and records how the side offsets will be chosen; v15 records phase 5 (hidden hot-seat) as built and adds what was learned from real play: the throughput observation, the play-on rule, the reframed computer levels and the lab data plan; v16 records phase 6 (computer opponent, three levels) as built, with the first small-sample observations; v17 records the measurement lab (phase 6a) as built and merged, with its first findings; the 261215 version records the balance search (phase 6b, section 4.2b) and makes `balanced_1` the default preset.

## 1. What the game is

Downfall is a two-player Milton Bradley game from 1970 (German edition: Slotter). A vertical, two-sided board carries five wheels ("dials" in the English rules) per side. Players turn wheels so that their numbered chips ("disks" in the rules) fall from a chute, wheel by wheel, into a tray at the bottom, in the order 1-2-3-4-5. Each player sees only their own side. The two sides are mechanically coupled, so every turn also moves the opponent's chips [1][2][3].

Date and naming (sources differ): English Wikipedia says 1970 [2]; the rule sheet carries "(c) 1994, 1970 Western Publishing" [3]; German Wikipedia gives early 1970s, with 1973 in the infobox and Slotter in German in 1977 [1].

## 2. Rules, from the official rule sheet [3]

Source: Golden (Western Publishing) 1994 instructions, a two-page scan. The Hasbro file linked from [2] is byte-identical to it, so both links give the same sheet.

**Contents.** Plastic base, two-sided plastic frame, 20 chips in 4 colours.

**Object.** Be the first player to get all your chips through the wheels and into the bottom tray in the right order.

**Setting up.** Neither player may see the opponent's side. Set all wheels to the start position, where the arrows on the wheels line up with those on the frame. Each player chooses a set of five matching-coloured chips and fills the chute in the order 1-2-3-4-5, starting with 1.

**Turn (2 players).**
1. Decide who starts. On your turn, turn any one wheel slowly, in either direction, as far as you like. You may keep turning after a chip has fallen into or out of the wheel. That chip might be yours or your opponent's, and you may have helped the opponent without knowing it.
2. The pockets ("gates") on each wheel are positioned differently on the two sides of the frame. Turning a wheel therefore opens and closes gates on both sides, and helps or hinders the opponent without your knowing.
3. Once a chip reaches wheel 2, it can move to either of the two wheels next to it. For example, from wheel 2 to wheel 3 or wheel 4.
4. You may never turn the wheel your opponent has just moved. If you do by mistake, you miss your next turn.
   Exception: when your very last chip reaches the bottom wheel (wheel 5), you may turn it even if your opponent has just moved wheel 5 on their last turn.
5. If you let one of your chips fall into the tray in the wrong order (for example 1, then 3, instead of 1-2-3), you immediately lose the game.

**Winning.** You win if you are the first to get all your chips into the tray in the correct order, or if you force your opponent's chips into the tray in the wrong order.

**Alternative games (all from [3]).**
| Variant | Rule |
|---|---|
| Beginner level | Chips may drop out in any order. First player to get all their chips out wins. |
| 10 chips each (the standard game in this project) | Each player has two colours, in two chutes. The colours may come out jumbled, but each colour must drop in 1-2-3-4-5 order. |
| Reverse order | Chutes are loaded 5-4-3-2-1. To win, chips must still come out 1-2-3-4-5. |
| Random order | Each set is loaded into the opponent's chute in random order. Chips must still come out 1-2-3-4-5. |
| Team play (4 players) | Two teams of two. Both chutes on each side are filled. Turns alternate by player number between the teams. Out of scope here. |

### Differences between sources
- English Wikipedia [2] adds "players cannot repeat the same dial more than three consecutive times". This is not in the official rule sheet [3]. Plan: implement it as an option, off by default.
- [3] says losing a wrong-order chip loses "the game"; [1] says "the round". Plan: the game ends immediately, as in [3].
- [3] describes the base game as five chips each (one chute) and ten chips each as an alternative. The user's own edition (MB Games, photo, section 3) always starts with two feeds of five chips per player, in every mode including solo. Plan: the game always uses two feeds of five chips per player; the five-chip game is not offered.
- [3] says a mistakenly turned wheel costs your next turn. The user's description is "the other player cannot turn the same wheel". Plan: the interface blocks the move by default; an option "classic penalty" allows it and skips the next turn.

## 3. Components and geometry

### Confirmed by the user
- Each player has two sets of chips numbered 1 to 5 (ten chips, two colours), all on their own side. They sit in two chutes, left and right, at the top of the side. The left chute feeds wheel 1 at roughly 10 o'clock and the right chute at roughly 2 o'clock. (Correction to v1: both colours in the user's photo belong to one player; the other player's two colours are on the other side. This also matches "20 chips in 4 colours" in [3].)
- Slots per wheel: wheel 1 has 1, wheel 2 has 3, wheel 3 has 2, wheel 4 has 4, wheel 5 has 5. Slots are equally spaced around each wheel.
- The two sides of a wheel are rigidly coupled. Turning wheel n on one side turns wheel n on the other side, including any chips in it.
- The slots on the front and back of a coupled wheel are not aligned with each other.
- A player sees only their own chips.

### From the photo and the rule sheet diagram
- Layout: wheel 1 top centre, wheel 2 right, wheel 3 left, wheel 4 right, wheel 5 bottom left, tray bottom right.
- Chip routes: 1 to 2; 2 to 3 or 4; 3 to 4 or 5; 4 to 5; 5 to the tray. This matches the German article's commented table [1].
- Wheels are different sizes. Each carries an arrow that must line up with the frame arrow at the start.

### Measured from Diagram 3 of the rule sheet [3] (preset `diagram_3`)

The drawing was measured by circle fitting on a 300 dpi render of the scan; precision is about 1.5 percent on radii and 2 degrees on angles. The method and scripts are in `analysis/diagram3/` in the repository. Units: wheel 5 diameter = 100; centres relative to wheel 1, x right, y down; angles clockwise from 12 o'clock in the player's view.

| Wheel | Diameter | Centre (x, y) | Slots | Slot centres at start | Start arrow |
|---|---|---|---|---|---|
| 1 | 61.3 | (0, 0) | 1 | 145 | 359 |
| 2 | 73.3 | (37.6, 62.7) | 3 | 103, 223, 343 | 46 |
| 3 | 60.9 | (-21.0, 105.9) | 2 | 90, 270 | 315 |
| 4 | 84.8 | (47.8, 147.3) | 4 | 85, 175, 265, 355 | 51 |
| 5 | 100.0 | (-40.2, 189.2) | 5 | 50, 122, 194, 266, 338 | 313 |

Further findings: all slots have the same linear width (about 15.5 units, 52 px) and are open to the rim; slot inner ends lie at about 0.37 R (wheel 1), 0.5 R (2), 0.4 R (3), 0.55 R (4) and 0.59 R (5); the wheels do not touch, the rim gaps between linked wheels are about 5 to 7.5 units (12 to 24 percent of the smaller radius) and the slots bridge them; centre-line directions upper to lower are 1 to 2: 149, 2 to 3: 234, 2 to 4: 173, 3 to 4: 121, 3 to 5: 193, 4 to 5: 245 degrees. In the drawn start position wheel 1's slot points within about 4 degrees at wheel 2. Chute entries (about 300 and 65 degrees) and the tray exit (about 119 degrees) were estimated by eye, not measured.

The manual shows one side only, so the side offsets of the second side remain unknown. The preset keeps the placeholder offsets (half a slot pitch).

### Not known yet (see section 7)
Exact start angles, the front-to-back offset of each wheel, the width of a slot, and the exact contact angles between neighbouring wheels. The German table [1] lists angles for the compact edition only, and the user's edition may differ. Because of this, the geometry lives in a developer config file (section 4.1), with a best-estimate default that can be tuned.

## 4. Game engine design

Pure logic, no graphics, driven by a data file so editions can differ.

- **Wheel model.** Each wheel has k slots (1, 3, 2, 4, 5) equally spaced. A wheel has one rotation angle; each side has its own slot offset, and the back side turns in the mirrored direction when seen from the front.
- **Chips.** A chip is in a chute, in a slot of one wheel on one side, or in the tray.
- **Transfers.** For each allowed link (chute to 1, 1 to 2, 2 to 3, 2 to 4, 3 to 4, 3 to 5, 4 to 5, 5 to tray) the data file gives the contact angle on each of the two wheels and a tolerance. A chip moves down when its slot and a free slot on the next wheel are both within tolerance of the contact angles. Chips only move down, never up.
- **Slow turning.** Because the rules require turning slowly, every key press is simulated in fine sub-steps (for example 1 degree), with gravity resolved to a fixed point after each sub-step, lowest wheel first. A chip can therefore fall in the middle of a 15-degree step, as on the real toy, and the order of falls is deterministic.
- **Fork.** The choice between wheel 3 and 4 is not a setting: it follows from which wheel you turn and when its gate opens.
- **Geometry as an editable data file.** See 4.1.
- **Rules module.** Legal wheel selection (not the wheel the opponent just turned; the last-chip exception on wheel 5; optional three-in-a-row limit; optional classic penalty), wrong-order detection per colour, win detection including "force the opponent into a wrong order", and the variants in section 2. If a single turn would cause chips of both players to fall out of order, the plan is: the first fall in event order decides. This edge case is not covered by [3].
- **Events.** Wheel rotated, chip moved from a to b, chip in tray, loss, win. Sound cues use them: the audible hand-over of chips is part of the original's hidden information [1].
- **History.** The game state is an ordered log of turns. Undo steps back through the whole game to the start, and redo steps forward, for analysis. The log can be exported as text.
- **Tests.** Node unit tests for: gravity and fixed point, coupling and mirrored direction, slow-turning order, legal-move rules, loss and win, and replay of a full game from a log.

### 4.1 Geometry in a config file (developer tuning, not a player setting)

All geometry lives in one config file, `config/geometry.json`. It is not exposed in the game's menus. Players cannot change it; it exists so the author can tweak the game, in particular to balance the two sides.

Per wheel (five wheels), one number each unless stated:
| Parameter | Meaning |
|---|---|
| Diameter | Wheel diameter (relative units). Together with the wheel centre it fixes where neighbouring wheels touch, so the contact angles follow from the layout. |
| Centre position | x and y of the wheel centre on the frame (two numbers). Needed because a diameter change moves the contact points. |
| Start angle | Angle in degrees of slot 1 on player 1's side at the start of the game (the "arrows lined up" position). |
| Side offset | Angle in degrees by which slot 1 on player 2's side is shifted relative to player 1's side at the start. This is the one number per wheel that makes the two sides unaligned. Each side uses its own view, and the back side turns in the mirrored direction. |
| Slot count | Default 1, 3, 2, 4, 5, slots equally spaced. Part of the file, for experiments. |
| Key step | Degrees turned by one press of Left or Right on this wheel. Default 6 for every wheel. See the note below the table. |

Key step, by wheel. The slot pitch (360 divided by the slot count) is 360 degrees for wheel 1, 120 for wheel 2, 180 for wheel 3, 90 for wheel 4 and 72 for wheel 5. A step of 6 degrees divides every slot pitch evenly (60, 20, 30, 15 and 12 steps per slot pitch for wheels 1 to 5), so one value serves all wheels. Earlier versions used 15 and 12 degrees, then 10 and 9; the project owner found 10 too coarse. The cost of 6 degrees is more key presses (the helper solver needs about 1,115 presses for a full win in the 1-2-3-4-5 order, against 786 at 10 degrees), so holding an arrow key repeats the step; a big-step modifier key is an option if this feels slow. The step only decides which resting positions a player can reach. A chip still falls whenever a slot passes its gate during the movement, because each press is simulated in fine sub-steps of 1 degree (4). So a coarse step cannot make a chip skip a gate; it can only make some exact alignments impossible to stop on. The loader warns when a step does not divide the slot pitch, and when a step is not a whole multiple of the 1-degree sub-step.

Engine support for the measured geometry (built): a preset setting `maxRimGap` (fraction of the smaller radius, default 0 so older presets must still touch) allows a gap between linked wheels; the slot tolerance of a wheel is derived from the linear slot width, asin(slotWidth / (2R)); a chip crosses a gap in the 1-degree sub-step in which the centre line runs through the mouth of the occupied upper slot and of a free lower slot, and never rests in the gap. This crossing rule is a model, since the real chip size and frame channel are unknown.

Global values: slot width (the tolerance within which a chip falls), chute entry angles on wheel 1 (default about 10 and 2 o'clock), exit angle of wheel 5 into the tray, and an optional per-link override of a contact angle.

How it is used:
- The file is read at build time and embedded in the single HTML file, so the shipped game runs offline and has no way for a player to edit it from the interface. During development the engine and the tests read the same file directly.
- A schema check at load time rejects impossible values (overlapping wheels, unreachable wheel, no route to the tray).
- Several named presets can sit in the file ("best estimate", "MB compact edition from [1]", "balanced"), with one marked as the shipped default.
- The geometry is stored in every exported game log, so an analysis can be replayed with the exact geometry that was used.

### 4.2 Balancing the two sides (optional, developer tool)

Evidence so far: a single BoardGameGeek rating comment (screenshot supplied by the user, a 1-star rating dated Dec 2026) says: "Broken - one side has an unmistakable advantage over the other due to how the wheels are set up. Guaranteed win if you're making a basic effort." The reviewer gives no explanation. This is one unverified opinion, not a measurement, and the page itself was not opened here. A second effect, the advantage of moving first, would be mixed into any real result.

The offsets on the real game are fixed once and for all (not random). What is unknown is which values the manufacturer chose, and which values would make the two sides fair. The config file holds the values; the search below looks for good ones.

Plan: a command-line script (Node, not part of the shipped game) that plays many computer-against-computer games with a given geometry preset and reports:
- win rate of side 1 against side 2, with the starting player alternated, so the geometry effect and the first-move effect are measured separately;
- average length of a game and how often games end by a forced wrong order;
- the same figures for each preset in the config file.

The script is used to try different side offsets and start angles and to pick a preset whose win rates are close to 50 percent. Search method:
- Only part of the range matters. A wheel with k equally spaced slots looks the same after a turn of 360/k degrees, so its side offset only needs to be searched over 0 to 360/k degrees: 360 for wheel 1, 120 for wheel 2, 180 for wheel 3, 90 for wheel 4, 72 for wheel 5. The same holds for start angles.
- At a 15-degree resolution this is 24 x 8 x 12 x 6 x 5 = 69,120 offset combinations. That is too many for long games each, so the search starts coarse (30 degrees), keeps the most balanced presets, and refines around them.
- Besides self-play with a computer opponent, the script can look for a forced win from the start position (search with a depth limit) and report whether one side has one. This tests directly whether the reviewer's "guaranteed win" claim holds for a given geometry.
- A design hypothesis to test first: choose offsets so that the two sides are equivalent under a symmetry (for example a mirror image shifted by half a slot pitch), and check whether that also balances the results. Not assumed to work.

What the lab measures (built in a developer tool, `tools/lab/`): win rate by side and by who starts with confidence intervals; end reasons; game length; chips advanced per turn (throughput, the skill difference observed between a child and a parent); interference rate; deliberate-garble opportunities; zugzwang rate; the same for all three starting orders; a null experiment with all side offsets at 0 (the two sides are then mirror images and side win rates must be near 50 percent); sweeps over the side offsets with a per-wheel breakdown of which offsets drive the side bias. The policies are heuristics, so results describe them and not optimal play. A good preset is near 50 percent by side and still has real interference between the players.

The lab stores all its data for later analysis: one folder per run with a manifest (code commit, geometry values, seeds, arguments), one row per game, sampled positions, full action logs for a sample, a data dictionary (SCHEMA.md) and a SQLite builder. Games are deterministic and seeded, so any game can be regenerated. The data lives on its own branch (`lab-data`) so that `main` stays small; it can appear as a subdirectory of a local clone through a git worktree.

### 4.2a First lab findings (206,800 simulated games; policies are heuristics, not people)

Details and confidence intervals: `tools/lab/results/FINDINGS.md`; data on branch `lab-data`.
- The null experiment passes (equal sides give about 50 percent), and 860 sampled games replayed on the real engine with zero differences, so the lab matches the engine.
- With the placeholder offsets (180, 60, 90, 45, 36) the one-chip-at-a-time policy wins only 14 percent of games as player 1, whoever starts. So offsets alone can produce a very large side advantage, as a reviewer claimed for the real game. This is a property of the placeholder offsets, not evidence about the real ones.
- Pipelining beats one-chip-at-a-time play in 89 percent of games on side 1 and 78 percent on side 2, at 0.77 to 0.79 chip hops per turn against 0.46 to 0.53. The owner's throughput observation holds for these policies.
- The game is mostly a race for the sequential policy (no wrong-order endings, no garbling option in 8,100 sampled positions); the faster policies end about half of their games by dropping an opponent chip out of order, possibly overstated because the policies have no defence. Zugzwang was never seen in 1.5 million sampled positions.
- Offset sweeps: only 10 to 21 percent of offset combinations are within 5 points of 50 percent; interference stays low (about 7 to 15 percent of turns) almost everywhere and is highest near the symmetric geometry. Wheel 1's offset explains 37 to 46 percent of the side bias for the sequential policy; wheel 4 matters most for the pipeline policy; wheel 3 shows no visible effect. A preset balanced for one policy is not balanced for another (for example 180, 60, 60, 60, 0 gives 50.5 percent for sequential but 77 percent for pipeline).
- Grid steps that are multiples of the 6-degree key step (60, 30) explore a single alignment class and bias the averages; use 20, 15 or 10 degree grids.
- In the two other starting orders no game was ever finished by the lab policies (they cannot hold high chips back); this shows a weakness of the policies, not that the orders are unwinnable.
- Next for the balance search: judge a preset by several policy pairings at once (sequential, pipeline, mixed seatings), on a grid that is not a multiple of 6 degrees, and confirm candidates with 1000 or more games.

### 4.2b Balance search result (phase 6b, 15 December 2026)

Full report: `tools/lab/results/balance/REPORT.md`; data on branch `lab-data` (27 runs, 622,260 games, 117 minutes of lab time). All runs use `diagram_3` with only the five side offsets changed, order 1-2-3-4-5, standard rules. The policies are heuristics; nothing here is a statement about people or optimal play.
- **Fairness can be met.** Two geometries are within 3 points of 50 percent for sequential, pipeline, mixed (both seatings) and hunter pairings, with a first-mover effect within about 2 points (2000 games per pairing, two fresh seeds, 95 percent intervals about plus or minus 2.2 points; the target holds on point estimates only).
- **Fair and very rich was not found.** Candidates with 30 percent interference or more missed fairness by 4 to 6 points, had a first-mover effect near 5 points, or played twin games (the loser ends one chip short). Equal sides are fair by symmetry and richest (58 to 63 percent interference) but are twin games in 99 to 100 percent of full-tray games. Interference comes from wheels 3, 4 and 5 being aligned between the two sides.
- **No candidate is balanced under every change of play style.** None stays within 3 points for random-move share 0.05 and 0.2 and pipeline lookahead 1 together. Balance belongs to a geometry together with a way of playing.
- **Alignment is decisive.** A shift of 1 to 5 degrees on wheel 4 or 5 moves the side share by 12 to 13 points on average (up to 41). The offsets must be used exactly as given.
- **Presets (side offsets for wheels 1 to 5):**

| preset | offsets | interference | worst distance from 50 | robustness conditions failed (of 3) |
|---|---|---|---|---|
| `balanced_1` (default) | 88, 6.4, 0, 9.4, 43.6 | 21.4% | 1.2 | 1 |
| `balanced_2` | 93, 4, 60, 75, 28 | 9.7% | 2.2 | 1 |
| `balanced_3` | 104, 41, 73, 22, 18 | 16.5% | 3.2 | 2 |

- **Decision (project owner):** `balanced_1` is the default; `diagram_3` (equal-sides placeholder offsets 180, 60, 90, 45, 36) and the others stay selectable. The offsets are chosen by balance, not measured from the real game.
- **Not done:** hunter was not in the screening; only order 1-2-3-4-5; no unequal settings between players; pipeline and hunter were not run in the shift tests; 2,373 combinations searched, a tiny part of the space. The lab's own base preset stays `diagram_3`, so lab runs remain comparable.

### 4.3 Chip starting order

The order in which chips are loaded into the chutes is a setting. Chips must still leave through the tray in the order 1-2-3-4-5 (per colour) to win, whatever the starting order. The order is listed from the exit of the chute (the chip that enters wheel 1 first) to the back.

| Option | Layout (two feeds of five chips per player: two colours, two chutes) |
|---|---|
| 1-2-3-4-5 (default) | Each chute holds one colour in order 1-2-3-4-5. |
| 5-4-3-2-1 | Each chute holds one colour in order 5-4-3-2-1. This is the "reverse order" variant of the rule sheet [3]. |
| 5-5-3-3-1 / 4-4-2-2-1, alternating colours | Chute A holds 5, 5, 3, 3, 1 and chute B holds 4, 4, 2, 2, 1, with the two colours alternating inside each chute. Chute A starts with colour 1 and chute B starts with colour 2, so that each colour holds exactly one chip 1. Together the two chutes hold the full set of both colours. |

Notes:
- The 5-5-3-3-1 / 4-4-2-2-1 option is the user's wording; the reading above (chute A and chute B of one player, two colours alternating) is my interpretation and still to confirm (section 7).
- Which chute is "A" (left or right) is a setting. Both players get the same starting order.
- The rule sheet's other variant, random order [3], stays as a separate option.
- Checks at game start: every colour has all five numbers; the layout is solvable in principle (enough free slots on the wheels to park chips that must wait).
- Starting order is stored in the game log, so a replay and the undo history restore it exactly.

## 5. User interface and modes

### Controls (all modes)
- Keys 1 to 5 select a wheel; Left and Right arrows turn it by one step; Enter ends the turn.
- One step is set per wheel in `config/geometry.json` (default 6 degrees for every wheel). It is not a player setting.
- You may turn back and forth within a turn, with no limit on total rotation (the rules allow any amount and either direction [3]).
- Selection: a player may change the selected wheel with the number keys until the first arrow press; after that the wheel is fixed for the turn.
- The wheel the other player just turned is shown greyed out (plain grey with a small padlock) and cannot be selected, for example when one player turned wheel 3 the other cannot select 3. Exception from the rule sheet [3]: a player whose very last chip has just reached wheel 5 may turn it. In solo practice no wheel is greyed out.
- Undo and redo go through the history to the beginning of the game:
  - Z (also Ctrl/Cmd+Z) undoes a whole wheel move: the last selection, all its rotation steps and the end of turn if it follows. Selections abandoned before an arrow press go with it; if only a selection is pending, Z drops just that.
  - Shift+Z undoes one action at a time: one key step, one selection or one end of turn.
  - Y (also Ctrl+Y and Ctrl/Cmd+Shift+Z) redoes a wheel move; Shift+Y redoes one action.
  - The exported log stays a list of single actions, so replays are exact.
- Only the active player's input is accepted. Both players can therefore share one keyboard with one control set, so there is no key conflict in two-player modes.

### Modes
1. **Solo (practice).** Your side starts exactly as in a two-player game: two feeds of five chips (ten chips). The far side always carries ghost chips with their own two feeds of five, so the coupling affects you as in a real game. The ghost player never moves; you cannot lose by the ghost chips' order, and a wrong-order ghost chip simply counts as a note in the log. The turn rules about the opponent's last wheel do not apply. Turn counter and timer.
2. **Two players, side by side.** Both sides drawn at once, one half of the screen each. Note that this removes the hidden-information element by design, as requested.
3. **Two players, one hidden.** BUILT. One screen, hot-seat. Only the active player's side is visible, drawn in their own view. A cover screen ("Player N, it is your turn. Press Space when only you are looking.") appears at the start and after every Enter; it needs a fresh key press about 400 ms after it appears, and shows nothing about the board. The opponent's chips and tray are never in the page (removed, not just hidden), and every message is built from what the player could see or hear: the opponent's wheel turns are told, far-side chip events are only "a chip on the far side changed wheels" (with a tick sound if sound is on). The opponent's last turn is replayed on the viewer's own side after the cover. At game over both sides are revealed. Undo works only within the running turn unless the start-screen option "Allow full undo (analysis, reveals hidden information)" is on.
4. **One player against the computer.** The same choice: hidden (your side only) or both sides visible.
   - Levels are defined by how the computer plays, mirroring the human styles observed by the project owner (a child moving one chip at a time, a parent bringing several chips per turn):
     - Easy ("sequential"): brings one chip at a time down the board, avoids dropping its own chips out of order, does not plan second chips.
     - Medium ("pipeline"): chooses each turn the wheel and rotation that maximise the progress of all its chips (filling a second slot while a first chip drops), with a lookahead of one or two turns on its own side, never allowing its own wrong order.
     - Hard ("hunter"): like medium, and also tracks the opponent's side exactly (it is computable from the history, since every wheel turn is visible and the start position is known) and scores moves by damage to the opponent: a turn that forces an opponent chip out of order wins; helping the opponent is penalised. An option lets any level see everything, for testing.
   - The policies were first built in the measurement lab (4.2); medium and hard were ported from the lab into `src/ai/search.js` on the engine's own physics. Easy is separate code with the same idea as the lab's "sequential" but different choices, so lab numbers for "sequential" do not describe the computer's Easy level. One shared copy of the policy code is a pending decision.
- First observations (small samples, from the agent's report, not statistically solid): Easy against Easy finished with a full tray in all games of the default order and mostly ended by a wrong-order chip in the two other starting orders; Medium beat Easy in 11 of 12 games in the default order but only 5 of 12 in the other two orders; Hard beat Easy in 6 of 8 and 11 of 16, and Hard beat Medium in 4 of 8 and 14 of 16. Medium and Hard play one turn in ten as a random non-losing turn (the lab's epsilon of 0.1). Medium and Hard need about 50 ms per turn.
- Not done: a test option that lets any level see everything; play-testing by a person.

### Play-on rule (planned option, for games with a child)
After the first player finishes all chips in order and is declared the winner, the other player may keep turning wheels until they finish too or give up. The winner has no chips left and makes no moves, so the other player is no longer restricted by the opponent-just-turned lock. At the end the screen shows both finishing turns. Applies after a normal finish only; after a wrong-order loss the game stays over. Off by default. A possible handicap option (removing one chip from one player's start, as in a real box with a missing chip) is noted but not planned.

### Settings
Variant (standard ten chips, beginner, random order), starting order (4.3), three-in-a-row limit on or off, classic penalty on or off, colour-blind safe chip numbers. Sound is off by default: M toggles it, the start screen has a Sound checkbox (unticked) and `?sound=on` starts with it on. While sound is off, no audio is created at all.

### Technology and location
Single self-contained HTML file with JavaScript and SVG, no libraries, runs offline in any browser. Proposed location: `downfall/` in this repository. Public release would need a different name and own artwork, since Downfall and Slotter are Milton Bradley and Hasbro names.

## 6. Build phases
| Phase | Content | Done when |
|---|---|---|
| 0 | Settle section 7 | Geometry data file agreed |
| 1 | Engine, rules, history, tests | Tests pass; a scripted full game replays. DONE (92 tests pass; geometry values are placeholders) |
| 2 | Renderer for one side, keyboard controls, sound | A chip can be walked to the tray by hand. DONE (one HTML file, 173 tests pass; sounds not yet listened to) |
| 2b | Geometry config file, loader, schema check, build-time embedding, debug drawing of contact points | Editing `config/geometry.json` changes the game on the next build |
| 3 | Solo mode (basic version exists since phase 2; remaining: polish) | Timer, move counter, undo and redo |
| 4 | Side-by-side mode | Both sides, half screen each. DONE (211 tests pass; start screen with who starts, three-in-a-row limit and classic penalty; hidden hot-seat and computer opponent shown as not built yet) |
| 5 | Hidden hot-seat mode | Cover screen, own-side view only. DONE (241 tests pass, leak tests and a page-level check that no element of the other side exists) |
| 6a | Measurement lab with policies sequential, pipeline, hunter (4.2) | DONE (310 tests pass on main with the lab merged; code in `tools/lab/`, data of 11 runs, 84 MB, on branch `lab-data`; first findings in `tools/lab/results/FINDINGS.md`) |
| 6 | Computer opponent | Three levels (the lab policies), hidden or visible. DONE (285 tests pass; levels easy, medium, hard in `src/ai/`; hidden or both sides visible; undo takes back the computer's reply with your turn) |
| 6b | Balance search (4.2, 4.2a) | DONE (348 tests pass; three presets `balanced_1` to `balanced_3` confirmed with 2000 games per pairing; `balanced_1` is the default; see 4.2b) |
| 7 | Polish | Touch support, accessibility, rules page, variants |

## 7. Remaining open points

1. **Geometry numbers.** Wheel sizes, centres, slot layout and start angles are now measured from Diagram 3 (preset `diagram_3`, the measured base; the shipped default is `balanced_1`, section 4.2b). Still unknown: the real side offsets of the second side (the central input for the side-advantage question; the shipped default uses the balanced values of 4.2b), and the real chip size and channel shape that decide how a chip crosses the gap. The project owner has no physical copy and played the game once elsewhere, so the real offsets cannot be measured. Decision: the offsets are design parameters, chosen for fairness by the balance tool (section 4.2); the result is documented as a balanced design on the measured wheels, not as a copy of the original. A photo of the back of a real copy remains welcome and would be compared against the balanced values.
2. **Fixed or random offsets.** Real copies have fixed offsets. Default: fixed per preset in the config file. A random offset per game is dropped from the plan.
3. **Two chips hitting the tray in the wrong order in the same turn.** Proposal in section 4; confirm or change.
4. **Chute loading.** Which colour goes in which chute? Proposal: your choice, fixed per game (the opponent never sees your side).
5. **Reading of the 5-5-3-3-1 / 4-4-2-2-1 starting order.** My interpretation is in 4.3: the two chutes of one player, colours alternating inside each chute, the first number listed leaves the chute first. Confirm or correct.
6. **Greyed-out wheel.** Resolved by the project owner: the wheel the other player last turned is greyed out for the next player (section 5, controls). Solo shows none.

## Sources

[1] Slotter. de.wikipedia.org. https://de.wikipedia.org/wiki/Slotter. Published: date unknown (raw wikitext, including a commented-out table for the MB compact edition). Accessed: 2026-12-14. Secondary.
[2] Downfall (board game). en.wikipedia.org. https://en.wikipedia.org/wiki/Downfall_(board_game). Published: date unknown (raw wikitext). Accessed: 2026-12-14. Secondary.
[3] Downfall instructions (Golden, Western Publishing, (c) 1994, 1970). Scanned two-page rule sheet, hosted by Fab Tin Toys. https://www.fabtintoys.com/pdf/downfall-rules.pdf. Published: 1994 (printed on the sheet). Accessed: 2026-12-14. Primary (publisher's document, hosted on a retailer's site). The identical file is at https://www.hasbro.com/common/instruct/DownFall.PDF (checked byte for byte).

User-supplied, not a web source: the user's description of their MB Games edition and a photo of it (chutes, wheel layout, slot counts per wheel).

Not opened, so not relied on: BoardGameGeek entry 1099, and retailer and review pages from search results.
