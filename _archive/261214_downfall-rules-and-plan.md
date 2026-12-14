# Downfall (Slotter): rules research and build plan

Version: 261214. Status: plan only, nothing built yet.

## 1. What the game is

Downfall is a two-player Milton Bradley game. The German edition is called Slotter. A vertical, two-sided board carries five slotted wheels per side. Players turn the wheels so that their numbered discs fall, pocket by pocket, to a tray at the bottom, in the order 1-2-3-4-5. Each player sees only their own side of the board [1][2].

Naming and date (sources differ):
- English Wikipedia: first marketed by Milton Bradley in 1970 [2].
- German Wikipedia: published "early 1970s" as Downfall, in German as Slotter in 1977; the infobox and category say 1973 [1]. So "1970s" holds, but the exact year is not settled.
- Publishers named in [1]: MB-Spiele, Golden, Western Publishing, Hasbro, Editrice Giochi. Mensa Select 1994 [1].
- Still sold in the UK as New Downfall (Hasbro), same rules, new red and yellow design [2].

## 2. Rules as documented

### Components
- Two sides, five wheels each, of different sizes. Each wheel has between one and five pockets on its rim, and each pocket holds one disc [1].
- When pockets of two adjacent wheels face each other, a disc falls by gravity into the next pocket [1].
- The wheels of both sides are rigidly coupled through a common axle. Turning a wheel turns the matching wheel on the other side, including any opponent discs in it. The pockets of the two coupled wheels are offset against each other, so a player cannot easily know where the opponent's pockets and discs are [1].
- After wheel 2 the path forks: a disc continues through wheel 3 or through wheel 4, and the player chooses [1]. Both branches rejoin at wheel 5, then exit to the tray [1] (the wheel 3 to 5 and 4 to 5 links are from the commented geometry table, see 2.3).
- Wheel pockets per wheel (compact edition, from a table commented out in the German article source): wheel 1: 1, wheel 2: 3, wheel 3: 2, wheel 4: 4, wheel 5: 5 [1]. Treat as unverified.
- A newer edition has different angles and ships with two half-wheels with one pocket fewer for positions 4 and 5. Swapping them for one or both players handicaps unequal opponents [1].

### Turn and restrictions
- Players alternate turns, each turning one wheel [2].
- You cannot turn the wheel your opponent just turned [2].
- You cannot turn the same wheel more than three times in a row [2].

### Winning and losing
- The winner is the first player to get all their discs into the bottom tray in sequence order 1-2-3-4-5 [2].
- A disc arriving out of sequence loses the round for its owner (for example 3 reaches the tray before 2) [1][2].

### Hidden information
- The starting position is fully known to both players, as in chess. Afterwards each player sees only their own side. They must infer the opponent's position from the visible rotation of wheels and from the audible hand-over of discs between wheels, so the game has a memory and deduction element [1].
- Because the wheels are coupled, your move can advance or hinder the opponent. Players try to trap the opponent into turning a wheel that advances their own disc, while keeping their own discs from being dropped out of order [2].

### Setup for 2 and 4 players
- Two players: each gets two sets of discs numbered 1 to 5. Four players: each gets one set [1].

### 2.3 Open points that block an exact implementation

These are the things I cannot take from the two articles and will not guess:

1. **Chip distribution.** Largely resolved by the user's description and photo, see 2.4. Still to confirm: exactly which chips are visible from your own side, and whether winning needs all ten chips of a player or one set of five.
2. **What counts as one turn.** Whether a turn is a free rotation of any amount and direction, or a limited number of steps, is not stated.
3. **Exact geometry.** Pocket positions, transfer angles and coupling offsets exist only in a commented-out table for the MB "Kompakt" edition [1], and the current edition differs [1]. Treat all numbers as placeholders until verified.
4. **Whether the order rule is per side or overall**, and what happens to a round after a loss (the other player continues? the game ends?). [1] says "the round is lost for the player"; [2] says "loses the game".
5. **Four-player rules** are only mentioned. Out of scope for your four modes.

### 2.4 Confirmed by the user (from their own copy and a photo of an MB Games edition, box text "2 or 4 players")

Terms: "chips" are the numbered pieces, "wheels" are the rotating parts.

- Each player has two sets of chips numbered 1 to 5 (ten chips). One set sits on each side of the board, consistent with [1] (two sets per player) and [2] (ten per player, five on each side).
- On one side, the two chip colours are stored in a left hopper and a right hopper at the top of the board (in the photo: green on the left, red on the right). Each hopper feeds wheel 1 through its own entrance, at roughly 10 o'clock and 2 o'clock. This matches the two entrance angles (20 and 160 degrees) in the commented table in [1].
- Wheel layout in the photo, top to bottom: wheel 1 centre top; wheel 2 right; wheel 3 left; wheel 4 right; wheel 5 bottom left; tray at the bottom right. This matches the transfer chain 1 to 2, 2 to 3 or 4, 3 to 4 or 5, 4 to 5, 5 to tray.
- The two wheels of a pair are coupled: when a player turns wheel n on their side, wheel n on the other side turns with it. Chips in the coupled wheel move too.
- The box text, as far as readable in the photo, says the opponent's chips are hidden from you, so beware of helping them by mistake. How much of the opponent's chips can be seen on your own side is still to confirm.

The official rule sheet is linked from [2] (hasbro.com, rules PDF). This session's network blocks hasbro.com, and I did not open it. Resolving point 1 and 2 needs that PDF, or your own copy of the rules, or BoardGameGeek (also linked from [1] and [2]).

## 3. Proposed design

### 3.1 Game engine (pure logic, no graphics)
- State: for each of the five wheels, one rotation angle; for each side, the pocket layout and which disc (if any) is in each pocket; turn counter, last wheel turned and by whom, consecutive-turn count.
- Geometry as data, not code: wheel pocket counts, pocket angles per side, coupling offset per wheel, transfer angles between wheels, fork after wheel 2. This lets us swap the compact edition, the current edition and the half-wheel handicap without touching the logic.
- Rotation is simulated in small angle increments, with gravity resolved after each increment, so a disc can fall in the middle of a turn exactly as on the physical toy.
- Rule checks: legal-move filter (not the opponent's last wheel, not a fourth consecutive turn), order-violation detection, win detection.
- Events emitted for the UI: wheel rotated, disc fell from wheel a to b, disc reached tray, loss, win. The same events drive the sound cues (the audible information in the real game).
- Unit tests in Node for gravity, coupling, restrictions and win/loss, plus a replay of a hand-worked example once the geometry is verified.

### 3.2 Game modes
1. **Solo (practice).** One board, your side visible, no opponent restrictions. Counts turns and time. Optional: the far side can carry ghost discs so you feel the coupling, switchable off.
2. **Two players, side by side.** Both sides rendered at once, each player gets half the screen. Controls: two key clusters on one keyboard (for example A/D and S to pick and turn a wheel versus arrow keys), and touch on a tablet. Note that this mode removes the hidden-information element by design.
3. **Two players, one hidden.** One screen, hot-seat. Only the active player's side is shown. A cover screen ("hand over to player 2") appears between turns. The opponent's wheel rotation is visible on your side; their discs and pockets are not. Sound cues for disc hand-overs stay on, as in the original.
4. **One player against the computer.** The same choice of view: hidden (your side only) or both sides visible (open book, good for learning). Computer levels:
   - Easy: random legal wheel, avoids the immediate self-loss when it can see one.
   - Medium: looks ahead on its own side only, uses what a human could infer from visible rotations.
   - Hard: tracks the set of possible opponent positions consistent with what it has seen and heard, and chooses moves that hurt the opponent while keeping its own order safe. The computer will only use information a human player could have, unless you pick the "sees everything" option.

### 3.3 Technology and location
- Single self-contained HTML file with JavaScript and SVG or canvas, no libraries, so it runs offline and in any browser (Mac, tablet).
- Proposed folder: `downfall/` in this repository (this file already sits there). If you prefer the game as a separate repository or as a page for the TEF website, say so.
- Dated file names per your convention for non-code artifacts. Game code will use stable names.

### 3.4 Build phases
| Phase | Content | Done when |
|---|---|---|
| 0 | Verify open points 1 to 4 against the official rule sheet | Geometry file and rule list signed off by you |
| 1 | Engine and tests | Tests pass, headless replay of a full game |
| 2 | Renderer for one side, wheel dragging, sound | A disc can be walked to the tray by hand |
| 3 | Solo mode | Timer, move counter, restart |
| 4 | Side-by-side mode | Two sides, two control sets, half screen each |
| 5 | Hidden hot-seat mode | Cover screen, own-side view only |
| 6 | Computer opponent | Three levels, hidden or visible toggle |
| 7 | Polish | Mobile and touch, accessibility (keyboard, colour-blind safe disc numbers), rules page |

### 3.5 Risks
- Geometry from memory or from one commented table would give a game that feels wrong. Phase 0 is therefore a gate.
- The hard computer level needs a sound model of "what the opponent might look like". It is the largest piece of work; phases 1 to 5 stand without it.
- Trademark: Downfall and Slotter are Milton Bradley and Hasbro names. For private use this is fine. If the game is ever published, use a different name and own artwork.

## 4. Decisions I need from you

1. May I open the official Hasbro rule sheet (needs a network allowance for hasbro.com), or can you send your own rules or photos?
2. Which edition should the default geometry follow: the original 1970s one or the current one?
3. Location and format: single HTML file in `downfall/` in this repository, as proposed?
4. In "side by side", do you want both players on one keyboard, or is this for a tablet?

## Sources

[1] Slotter. de.wikipedia.org. https://de.wikipedia.org/wiki/Slotter. Published: date unknown (article raw wikitext, includes a commented-out geometry table). Accessed: 2026-12-14. Secondary.
[2] Downfall (board game). en.wikipedia.org. https://en.wikipedia.org/wiki/Downfall_(board_game). Published: date unknown (article raw wikitext). Accessed: 2026-12-14. Secondary.

Not opened, so not relied on: BoardGameGeek entry 1099, the Hasbro rules PDF, and the retailer and review pages that came up in search (Geeky Hobbies, Usedgames.ca, Fabtintoys and others). Search snippets from them mention the same rules as [2] and a 1979 edition with a different mechanism, but I have not verified that.
