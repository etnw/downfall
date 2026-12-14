# Downfall (Slotter): rules and build plan

Version: 261214v3. Status: plan only, nothing built yet. Replaces earlier versions (archived in `_archive/`).

What changed since v1: the official rule sheet was read (section 2), the chip layout was corrected (section 3), the user's answers on turns, winning and UI were added (sections 4 and 5), and the remaining open points are now small (section 7). v3 adds an editable geometry (sections 4.1 and 5).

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
| 10 chips each | Each player has two colours, in two chutes. The colours may come out jumbled, but each colour must drop in 1-2-3-4-5 order. |
| Reverse order | Chutes are loaded 5-4-3-2-1. To win, chips must still come out 1-2-3-4-5. |
| Random order | Each set is loaded into the opponent's chute in random order. Chips must still come out 1-2-3-4-5. |
| Team play (4 players) | Two teams of two. Both chutes on each side are filled. Turns alternate by player number between the teams. Out of scope here. |

### Differences between sources
- English Wikipedia [2] adds "players cannot repeat the same dial more than three consecutive times". This is not in the official rule sheet [3]. Plan: implement it as an option, off by default.
- [3] says losing a wrong-order chip loses "the game"; [1] says "the round". Plan: the game ends immediately, as in [3].
- [3] says the base game is five chips each; the user's own edition (MB Games, photo, section 3) plays with ten each. Plan: both as selectable variants, ten each as the default (user choice).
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

### Not known yet (see section 7)
Exact start angles, the front-to-back offset of each wheel, the width of a slot, and the exact contact angles between neighbouring wheels. The German table [1] lists angles for the compact edition only, and the user's edition may differ. Because of this, the geometry is user-editable in the game (section 4.1), with a best-estimate default.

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

### 4.1 Editable geometry

The user can change the geometry in a settings panel, without touching code. One JSON file holds it; the panel edits it live.

Per wheel (five wheels), one number each unless stated:
| Parameter | Meaning |
|---|---|
| Diameter | Wheel diameter (relative units). Together with the wheel centre it fixes where neighbouring wheels touch, so the contact angles follow from the layout. |
| Centre position | x and y of the wheel centre on the frame (two numbers). Needed because a diameter change moves the contact points. |
| Start angle | Angle in degrees of slot 1 on player 1's side at the start of the game (the "arrows lined up" position). |
| Side offset | Angle in degrees by which slot 1 on player 2's side is shifted relative to player 1's side at the start. This is the one number per wheel that makes the two sides unaligned. Both sides use their own view and the back side turns in the mirrored direction. |
| Slot count | Default 1, 3, 2, 4, 5. Editable for experiments; slots stay equally spaced. |

Global parameters:
- Slot width (the tolerance within which a chip falls), applied to all wheels or optionally per wheel.
- Chute entry angles on wheel 1 (default about 10 and 2 o'clock) and the exit angle of wheel 5 into the tray.
- Optional per-link override of a contact angle, for the case that the centre-line approximation differs from a real edition.

Behaviour of the editor:
- Presets: "best estimate" (default), "MB compact edition from [1]" and the user's own saved set. Import and export as a JSON file; reset to the default.
- The preview shows both sides with their slots and the contact points, so an offset or start angle can be checked visually before playing.
- A change applies to a new game. Changing the geometry in a running game restarts it and clears the undo history, because the history is only valid for one geometry. The geometry is stored with an exported game log, so an analysis can be replayed exactly.
- Validation: warns when wheels overlap in an impossible way, when a wheel is unreachable, or when no chip can reach the tray (an unwinnable configuration).
- Tests cover loading, saving and validating geometry files, and that changing a parameter changes the transfers as expected.

## 5. User interface and modes

### Controls (all modes)
- Keys 1 to 5 select a wheel; Left and Right arrows turn it by one step; Enter ends the turn.
- One step is 15 degrees by default and is a setting.
- You may turn back and forth within a turn, with no limit on total rotation (the rules allow any amount and either direction [3]).
- The wheel the opponent just moved is shown as locked and cannot be selected.
- Undo and Redo keys go through the history to the beginning of the game.
- Only the active player's input is accepted. Both players can therefore share one keyboard with one control set, so there is no key conflict in two-player modes.

### Modes
1. **Solo (practice).** Your side only. An empty opponent side or ghost chips on the far side (setting), so you can practise routing, order and the effect of the coupling. Turn counter and timer.
2. **Two players, side by side.** Both sides drawn at once, one half of the screen each. Note that this removes the hidden-information element by design, as requested.
3. **Two players, one hidden.** One screen, hot-seat. Only the active player's side is visible. A cover screen between turns ("hand over to player 2"). The opponent's chips and pockets are never drawn; the sound of chips changing wheels stays on.
4. **One player against the computer.** The same choice: hidden (your side only) or both sides visible.
   - Easy: random legal wheel, avoids a loss it can see.
   - Medium: searches ahead on its own side, using only what a human could see and hear.
   - Hard: tracks the set of opponent positions consistent with what it has seen and heard and plays to hurt the opponent while keeping its own order safe. An option lets it see everything, for testing.

### Settings
Geometry (4.1: wheel diameter, start angle, side offset per wheel, slot width and more), turn step in degrees, variant (ten chips each, five chips each, beginner, reverse order, random order), three-in-a-row limit on or off, classic penalty on or off, sound on or off, colour-blind safe chip numbers.

### Technology and location
Single self-contained HTML file with JavaScript and SVG, no libraries, runs offline in any browser. Proposed location: `downfall/` in this repository. Public release would need a different name and own artwork, since Downfall and Slotter are Milton Bradley and Hasbro names.

## 6. Build phases
| Phase | Content | Done when |
|---|---|---|
| 0 | Settle section 7 | Geometry data file agreed |
| 1 | Engine, rules, history, tests | Tests pass; a scripted full game replays |
| 2 | Renderer for one side, keyboard controls, sound | A chip can be walked to the tray by hand |
| 2b | Geometry editor with live preview, presets, import and export | Changing diameter, offset or start angle visibly changes the game |
| 3 | Solo mode | Timer, move counter, undo and redo |
| 4 | Side-by-side mode | Both sides, half screen each |
| 5 | Hidden hot-seat mode | Cover screen, own-side view only |
| 6 | Computer opponent | Three levels, hidden or visible |
| 7 | Polish | Touch support, accessibility, rules page, variants |

## 7. Remaining open points

1. **Geometry numbers.** Start angle of each wheel, front-to-back offset of each wheel, slot width, contact angles. Proposal: I derive a first estimate from the rule sheet diagram and your photo, and you correct it in the geometry editor (4.1) against your physical copy. A close-up photo of each side at the start position, with arrows lined up, would shorten this considerably.
2. **Fixed or random offsets.** Real copies have fixed offsets. A random offset per game would be a fun variant but removes the "known start position" of the original. Default: fixed.
3. **Two chips hitting the tray in the wrong order in the same turn.** Proposal in section 4; confirm or change.
4. **Chute loading in the ten-chip game.** Which colour goes in which chute, and does the other player see it? Proposal: your choice, fixed per game.

## Sources

[1] Slotter. de.wikipedia.org. https://de.wikipedia.org/wiki/Slotter. Published: date unknown (raw wikitext, including a commented-out table for the MB compact edition). Accessed: 2026-12-14. Secondary.
[2] Downfall (board game). en.wikipedia.org. https://en.wikipedia.org/wiki/Downfall_(board_game). Published: date unknown (raw wikitext). Accessed: 2026-12-14. Secondary.
[3] Downfall instructions (Golden, Western Publishing, (c) 1994, 1970). Scanned two-page rule sheet, hosted by Fab Tin Toys. https://www.fabtintoys.com/pdf/downfall-rules.pdf. Published: 1994 (printed on the sheet). Accessed: 2026-12-14. Primary (publisher's document, hosted on a retailer's site). The identical file is at https://www.hasbro.com/common/instruct/DownFall.PDF (checked byte for byte).

User-supplied, not a web source: the user's description of their MB Games edition and a photo of it (chutes, wheel layout, slot counts per wheel).

Not opened, so not relied on: BoardGameGeek entry 1099, and retailer and review pages from search results.
