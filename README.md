# Downfall

A computer version of the 1970s two-sided Milton Bradley board game Downfall (German: Slotter).

Status: the engine (phase 1), a playable solo game in one HTML file (phase 2, with the build-time geometry of phase 2b and the solo mode of phase 3) the mode for two players side by side (phase 4), the mode for two players with a hidden side (phase 5, hot seat) and the mode for one player against the computer (phase 6) are built, with the three computer levels Easy, Medium and Hard.

Plan and rules research: [261215_downfall-rules-and-plan.md](261215_downfall-rules-and-plan.md). Earlier versions are in `_archive/`.

The geometry lives in `config/geometry.json`, which holds five presets (two geometries and three variants of the measured one with other side offsets). The game draws and plays whatever that file says, and says on its start screen which preset is in use and what is known about it. See "Geometry presets" below.

## Play

Needs Node 18 or newer for the build. No packages to install, no network access.

```
npm run build
```

This writes `dist/downfall.html` (not kept in git). Open that file in a browser, for example by double click. It is one self-contained page: engine, interface, styles, sound and all geometry presets are inside, and it loads nothing else, so it runs offline.

The start screen offers the mode: "Solo practice", "Two players, side by side", "Two players, one hidden" and "One player against the computer". All four are built.

In solo practice you play your side of the frame with two chutes of five chips each. The far side carries hidden chips with their own two chutes. They are not drawn and cannot make you lose, but they turn with your wheels and, with the sound switched on, you hear them change wheels. On the start screen you choose the starting order (1-2-3-4-5, 5-4-3-2-1, or 5-5-3-3-1 and 4-4-2-2-1 with alternating colours) and the rules (standard, beginner, random loading order).

### Two players, side by side

Tick "Two players, side by side" on the start screen (key P steps through the modes) and press Enter, or open `downfall.html?mode=side_by_side`. Add `&start=1` to skip the start screen.

- Both sides are drawn at the same time: player 1 in the left half of the window, player 2 in the right half, each as its own player sees it. Player 2's side is the mirror image, so a wheel that sits on the right for player 1 sits on the left for player 2.
- Nothing is hidden in this mode. Each board shows the ten chips of its own player, as the engine stores them: blue and yellow for player 1, green and white for player 2.
- The wheels are shared. When the player to move turns wheel n, wheel n turns on both boards in the same animation, mirrored on the other board, and chips that change wheels on either board are shown. The selected wheel and the locked wheel are marked on both boards.
- One keyboard, one set of keys. The keys always act for the player to move, so the waiting player cannot play. Enter ends the turn and passes the move. Right turns the wheel clockwise as the player to move sees it.
- The board of the player to move has a bright border and the badge "to move", and the bar at the top says "Player 1 to move". The other board is slightly dimmed and carries the badge "waiting".
- The top bar shows the turn number, the time, the selected wheel and the locked wheel. Each board shows its tray count. The bottom bar shows the message line, the last three log lines (they name the player) and the main keys. The full key list, the settings of the game and the geometry note are in the key list overlay, opened with H or ?.
- The wheel the other player has just turned is greyed out with a padlock and cannot be selected. Pressing its key gives a message that says why. The exception of the rule sheet holds: when your last chip is in wheel 5, wheel 5 is not locked.
- The game ends when a player has all ten chips in the tray in order (that player wins), or when a chip reaches the tray out of order (its owner loses, whoever turned the wheel). A banner over both boards says who won and why, for example "Player 2 wins. Player 1's blue chip 3 reached the tray before blue chip 2."
- Options on the start screen: who starts (player 1, player 2, or random with an optional seed), the three-in-a-row limit (off by default) and the classic penalty (off by default). With the classic penalty the wheel the other player just turned can be turned, with a warning. A notice across the boards then says that the player misses the next turn, and says so again when the turn is missed.
- Sound is the same as in solo practice and off by default: M switches it.
- Window sizes: made for 1280x800, usable at 1024x640. In a portrait window the boards stay side by side and shrink. In a very narrow and tall window they are stacked, player 1 above player 2, when that gives the larger picture.

### Two players, one hidden (hot seat)

Tick "Two players, one hidden" on the start screen (key P steps through the modes) and press Enter, or open `downfall.html?mode=hot_seat`. Add `&start=1` to skip the start screen. The options are the same as side by side (starting order, rules, geometry preset, sound, who starts, three-in-a-row limit, classic penalty), plus "Allow full undo", see "Analysis mode" below.

Two players share one screen and one keyboard and take turns at it. While one player plays, only that player's own side is in the page.

The cover:

- Between the turns the window shows a cover and nothing else: "Player 2, it is your turn. Press Space when only you are looking." The board, the status, the message line and the log are taken out of the page, not just covered.
- Space takes the cover away. It must be a fresh key press, at least 400 milliseconds after the cover went up. A key that is still held down (Enter from the end of the turn, an arrow, Space itself) does nothing. Behind the cover only Space, H (key list) and N or Esc (start screen) work.
- The game starts behind the cover for the player who starts. A restart (R) goes behind the cover of the player who starts. N or Esc puts the cover up before the start screen opens, so no board is left behind the start screen.
- With the classic penalty a player can move twice in a row, because the other one misses a turn. Then there is no cover in between: the same player keeps the board.

What the player who is looking sees and hears:

- The own side as large as the window allows: the wheels, the own ten chips, the own tray. In the column next to it: who is to move, turn, time, the own tray count, the selected wheel, the locked wheel, a message line, a log and the main keys. H opens the full key list.
- The other player's last turn, played out on the own side when the cover goes away: the wheel turns as it turned, own chips that it carried along fall, and the log says "player 1 turned wheel 3 by 24 degrees clockwise (as you see it)". The wheels are shared, so this is what the player would have seen across the real game. The wheel the other player turned is greyed out, as in side by side.
- Own chips by name: "your blue 3 fell from wheel 2 to wheel 3", "your blue 1 is in the tray (1 of 10)".
- Of the other side only this: "a chip on the far side changed wheels", once for every chip that changes place there, whether it leaves a chute, changes wheels or reaches the tray. With the sound on each one is the same tick, also for the tray. No chip number, colour, wheel or tray count of the other side is shown, said or written anywhere in the page, and the other side is not drawn.
- The classic penalty and a missed turn are announced to both players. They are not hidden: they follow from which wheels were turned.
- When the game is over both sides are shown next to each other, with a banner that says who won and why.

Undo in this mode:

- Z and Shift+Z work inside the running turn only: back to the start of your own turn. They never take back the end of a turn, because the turn before it belongs to the other player. Y and Shift+Y redo what was undone.
- A step that is undone is taken back on the far side too. So within a turn a player can try a turn of the wheel, hear whether a chip moved on the far side and take it back. The real game has no take-backs: agree between the players whether Z is used.
- Once the game is over and both sides were shown there is no undo. R restarts.

Analysis mode ("Allow full undo (analysis, reveals hidden information)" on the start screen, or `analysis=1` in the address, off by default): Z, Shift+Z, Y and Shift+Y work through the whole game as in the other modes. The cover and the column next to the board then carry the note "Analysis mode: hidden information may be revealed (full undo is on)." When undo or redo crosses the end of a turn, the cover goes up for the player who is then to move. A finished game can be stepped back.

Limits of the mode: it hides what is on the screen. It cannot stop the other player from looking, and the browser console still gives access to the whole game.

### One player against the computer

Tick "One player against the computer" on the start screen (key P steps through the modes) and press Enter, or open `downfall.html?mode=vs_computer`. Add `&start=1` to skip the start screen. One person sits at the keyboard and plays one side. The computer plays the other side and answers every turn.

Options on the start screen, in the box "Against the computer":

- You play: player 1 or player 2 (`seat=1` or `seat=2`). Player 1 has blue and yellow, player 2 green and white.
- Computer level: Easy, Medium or Hard (`level=easy`, `level=medium`, `level=hard`). Easy is the default.
- View (`view=hidden` or `view=both`), see below. Hidden is the default.
- The box "Two sides" holds the options shared with two players: who starts (player 1, player 2, or random with a seed), the three-in-a-row limit, the classic penalty and "Allow full undo". Starting order, rules, geometry preset and sound are as in the other modes.

The levels and what each one knows:

| Level | How it plays | What it knows |
|---|---|---|
| Easy ("sequential") | Brings one chip at a time down the board: the lowest chip first, one wheel down per hop (the receiving wheel is turned until a free slot is at the contact point, then the giving wheel). It does not plan a second chip. It makes no step that puts an own chip into the tray out of order while a safe step exists, and it does not itself bring a chip into wheel 5 before that chip is due. When no chip can move it makes a small waiting move. | Its own side only: its chips, the wheel angles, which wheel was turned last. The human's chips are not passed to it. |
| Medium ("pipeline") | Tries every legal wheel, both directions, from one key step to a full turn, and takes the option with the best progress of all its chips: a score per hop made, a bonus for every chip whose way down is open after the turn (so it fills a second slot while a first chip drops), a penalty for an own chip in wheel 5 that is not due. The best six options get a second own turn searched, as if the other player did nothing. It never takes an option that puts an own chip into the tray out of order while another exists. | Its own side only, as Easy. |
| Hard ("hunter") | Like Medium, and it scores what a turn does to your chips: a turn that makes one of your chips reach the tray out of order wins and is taken, every hop it gives your chips costs, and a chip of yours left exposed in wheel 5 counts for it. | Both sides. Your side follows from the known starting position and the wheel turns, which are all visible, so the level tracks it exactly, as a player with a perfect memory could. That is the intended information model of Hard, and Hard is the only level that is given your chips. |

Where the levels come from. Medium and Hard are the policies "pipeline" and "hunter" of the measurement lab (`tools/lab/policies.js` on the branch `analysis-lab`, commit 9db18d7), with the lab's default numbers. Their logic was moved into `src/ai/search.js` and runs there on the engine's own physics instead of the lab's fast tables. One turn in ten of Medium and Hard is a random turn that does not lose at once, as in the lab. Easy was written for this page (the lab branch had no committed code when the work began) and is built on the planner of `scripts/solver.js`. It is not the lab's "sequential" policy: the two follow the same idea but choose differently, so lab numbers for "sequential" do not describe this Easy.

Why the own side is enough for Easy and Medium: chips never interact across the two sides. The sides share the wheel angles and nothing else, so a level can simulate its own chips exactly without knowing the chips of the other side. `test/ai.test.js` checks that two games that differ only in the human's chips get the same choices from Easy and from Medium.

The computer follows the rules of the game: it never picks the wheel the human just turned (but for the wheel 5 exception), respects the three-in-a-row limit when it is on, and never takes the classic penalty. Its choice depends on the position and a seed only: the seed of the game when one is set, else one drawn at the start and shown in the key list overlay ("computer seed").

The turn flow:

- You play with the usual keys. After your Enter the banner says "Computer is moving". The computer waits about 0.6 seconds, then selects its wheel and turns it one key step at a time with the normal animation, then ends its turn. Its actions go through the engine like yours, so the log, undo and replay do not tell the two players apart.
- While the computer moves, the keys of the game (1 to 5, arrows, Enter, undo, redo) do nothing and a message says so. H, M, F, D, R and N work. The computer waits while the key list or the start screen is open. In fast mode (F) the pause is short and the whole turn is made at once.
- When the computer starts, it moves right after the game starts. With the classic penalty, when you miss a turn the computer moves again.
- The indicator is the banner text "Computer is moving" with a dashed border and the badge "waiting" on your board, not a colour alone.

The two views:

- Hidden: only your side is shown, as large as the window allows, with the status column of the mode with a hidden side. There is no cover, because only one person looks. Everything you are told follows from what you could see or hear across the real game: "the computer turned wheel 3 by 24 degrees clockwise (as you see it)", and for its chips only "a chip on the far side changed wheels" (a tick with the sound on). The computer's chips and tray are not in the page: removed, not hidden. While the computer moves, the wheel it picked is not marked: you see it turn. When the game is over both sides are shown next to each other.
- Both sides visible: the side by side layout, your board titled "You" and the other one "Computer". All events are told with names, for example "the computer: green 1 from the left chute to wheel 1".
- The result says who won and why, for example "The computer wins: your blue chip 3 reached the tray before blue chip 2" or "You win: all 10 of your chips are in the tray, in order".

Undo against the computer:

- Z inside your running turn takes back that turn so far (first a mere selection), as in the other modes. Z at the start of your turn takes back the computer's reply together with your turn before it, so you are never left in the middle of a turn of the computer. When only the computer has moved (it started), there is nothing to take back.
- Shift+Z takes back one single action, inside your running turn only.
- Y and Shift+Y redo your actions as before. After Y the computer replies again. The reply is the same as before: it is taken from the redo list when it is still there, and chosen again otherwise, and the choice depends on the position and the seed only.
- Hidden view: once the game is over and both sides were shown there is no undo, unless "Allow full undo" (`analysis=1`) is on. The page then carries the note "Analysis mode: hidden information may be revealed (full undo is on)." With both sides visible a finished game can always be stepped back.
- While the game runs, Z in the hidden view can take back a turn in which you heard chips of the far side. The real game has no take-backs.

Limits: the hidden view hides what is on the screen, and the browser console still gives access to the whole game. In a scripted game Easy was held up by a human who turned wheel 1 every turn, because that wheel then stays locked for the computer (the three-in-a-row limit stops that). The same lock holds for the other levels, which was not tried. Medium and Hard take about 50 milliseconds to choose a turn on the machine this was built on, Easy a few.

How strong the levels are was only measured in a few headless games between them (both presets, sides and starter swapped, cap 600 to 800 turns, no game stalled). These are small samples, not a rating:

| Pairing | Order 1-2-3-4-5 | Orders 5-4-3-2-1 and 5-5-3-3-1/4-4-2-2-1 |
|---|---|---|
| Easy against Easy, 20 and 40 games | all ended with a full tray, longest 199 turns | most ended with a chip out of order, longest 394 turns |
| Medium against Easy, 12 and 24 games | Medium won 11 of 12 | Medium won 5 of 24 |
| Hard against Easy, 8 and 16 games | Hard won 6 of 8 | Hard won 11 of 16 |
| Hard against Medium, 8 and 16 games | Hard won 4 of 8 | Hard won 14 of 16 |

With the two orders that start with high numbers a game is mostly decided by a chip that reaches the tray out of order. Easy and Medium do not see the other side, so their turns carry chips of the other player into the tray by accident, and in these games that hurt Medium more often than Easy. So Medium is not reliably stronger than Easy with these orders.

### Keys

| Key | Action |
|---|---|
| 1 to 5 | Select a wheel |
| Left, Right | Turn the selected wheel by one step (6 degrees for every wheel, from the geometry file). Right is clockwise as you see the wheel. Keys repeat when held: hold Left or Right to keep turning. |
| Enter | End the turn. Needed before another wheel can be chosen. |
| Z, Ctrl+Z, Cmd+Z | Undo the last wheel move: the selection of the wheel, all its turn steps and the end of the turn if it follows. A wheel that was only selected and not turned yet is unselected by one undo. Works move by move back to the start of the game. |
| Shift+Z | Undo one single action: one turn step, one selection or one end of turn |
| Y, Ctrl+Y, Ctrl+Shift+Z, Cmd+Shift+Z | Redo one wheel move |
| Shift+Y | Redo one single action |
| R | Restart with the same settings (asks for a second R while a game is running) |
| N, Esc | Start screen (Esc there returns to the running game) |
| M | Sound on or off. Sound is off by default. The key list on the page shows "sound off" or "sound on". |
| F | Fast mode: no animation |
| D | Debug: contact points, slot tolerance and wheel angles |
| H, ? | Show or hide the key list. While it is open the game takes no other key. Esc closes it too. |
| Space | Two players, one hidden: take the cover away |

The keys are the same in all modes. With two players they act for the player to move. With one side hidden, undo stays inside the running turn unless analysis mode is on. Against the computer the keys of the game work while it is your move, and Z and Shift+Z work as described under "One player against the computer".

On the start screen: P picks the next mode that is built, 1, 2, 3 pick the starting order, G picks the next geometry preset, M ticks or unticks the "Sound" checkbox (unticked by default), Tab and the arrow keys move between the options, Enter starts.

### Options in the address

Add them after the file name, for example `downfall.html?order=54321&start=1`.

| Option | Meaning |
|---|---|
| `mode` | `solo` (default), `side_by_side`, `hot_seat` (two players, one hidden) or `vs_computer` (one player against the computer). Unknown names are ignored. |
| `seat` | Against the computer: `1` (default) or `2`, the player you play |
| `level` | Against the computer: `easy` (default), `medium` or `hard` |
| `view` | Against the computer: `hidden` (default, only your side) or `both` (both sides visible) |
| `analysis=1` | Two players, one hidden, and the hidden view against the computer: allow full undo (analysis mode, reveals hidden information) |
| `first` | Two players and against the computer: `1` (default), `2` or `random`. Who starts. |
| `three=1` | Two players and against the computer: three-in-a-row limit on (a player may not turn the same wheel in more than three turns in a row) |
| `penalty=1` | Two players and against the computer: classic penalty on |
| `order` | `12345`, `54321` or `mixed` (also 1, 2, 3) |
| `variant` | `standard`, `beginner` or `random` |
| `chuteA=right` | Third starting order only: the 5-5-3-3-1 chute is the right one |
| `seed` | Whole number for the random variant, for `first=random` and for the computer. The same seed gives the same loading order, the same starting player and the same choices of the computer in the same positions. Without it a new seed is drawn for every game. |
| `geometry` | Name of a geometry preset: `diagram_3`, `best_estimate`, `balanced_1`, `balanced_2` or `balanced_3`. Without it, or with an unknown name, the default preset of the build is used. |
| `start=1` | Skip the start screen |
| `fast=1`, `debug=1` | Start with fast mode or debug drawing |
| `sound=on` | Start with sound. It is heard from the first key press or click on, because browsers do not allow sound earlier. Without the option sound is off. The earlier `mute` option was removed. |
| `speed` | Animation speed factor, 0.01 to 10. `speed=0.1` is slow motion. |
| `dev=two_player` | The old name of `mode=side_by_side`, kept as an alias. It used to be a developer view that showed one side at a time. |

### Geometry presets

| Preset | What it is |
|---|---|
| `diagram_3` | Wheel sizes, wheel positions, slot layout, start angles, start arrows, slot width, slot depth and hub size measured on Diagram 3 of the official rule sheet (Golden 1994 instructions). |
| `best_estimate` | The earlier placeholder: invented sizes and positions with touching wheels, start angles 0, one slot tolerance of 8 degrees. Not measured. |
| `balanced_1` (default) | `diagram_3` with the side offsets 88, 6.4, 0, 9.4, 43.6. Side offsets chosen by balance search, not measured from the real game. The most balanced candidate of the search, with about twice the usual interference between the players. |
| `balanced_2` | `diagram_3` with the side offsets 93, 4, 60, 75, 28. Chosen by balance search, not measured. Balanced, little interference. |
| `balanced_3` | `diagram_3` with the side offsets 104, 41, 73, 22, 18. Chosen by balance search, not measured. Balanced for the two simpler policies and their mix, not for the one that watches the opponent. |

Pick one on the start screen (key G) or with `geometry=NAME` in the address, for example `geometry=diagram_3` or `geometry=balanced_1`. The default is the preset named by `"default"` in `config/geometry.json`. `balanced_1` is the default: it was the most balanced geometry of the balance search (`tools/lab/results/balance/REPORT.md`). The planner in `scripts/solver.js` wins a standard solo game with every preset for the orders 1-2-3-4-5 and 5-4-3-2-1 (`test/solver.test.js` checks this). Lab runs default to `diagram_3` as their base.

What `diagram_3` knows and does not know:

- Measured on the drawing, by circle fitting on a 300 dpi render of the scan: precision about plus or minus 1.5 percent on radii and plus or minus 2 degrees on angles. Method, raw numbers and helper scripts are in `analysis/diagram3/`. It is a drawing in a rule sheet, not a physical copy of the game.
- The wheels do not touch. The rim gaps between linked wheels are 5 to 7.5 units (wheel 5 has diameter 100), 12 to 25 percent of the smaller radius. The slots bridge the gap.
- The slots have the same linear width on every wheel (15.5 units) and are open to the rim.
- Estimated by eye, not measured: the two chute entry angles on wheel 1 (about 300 and 65 degrees) and the tray exit on wheel 5 (about 119 degrees).
- Unknown: the side offsets, that is how the slots of player 2's side are shifted against player 1's side. The rule sheet shows one side only. The preset uses half a slot pitch per wheel, the same placeholder as `best_estimate`.
- The three `balanced` presets replace only these five side offsets. They come from a search with the lab (`tools/lab`, report in `tools/lab/results/balance/REPORT.md`): about 622000 games between the lab's computer policies, looking for offsets with which neither side of the frame is favoured, whoever starts, for a player who moves one chip at a time, one who brings several chips per turn, one who also watches the opponent, and mixed pairs. "Balanced" means within about 3 points of 50 percent for those heuristic policies at their default settings (2000 games per pair); it does not hold for every setting of the policies (see the report), `balanced_3` is not balanced for the policy that watches the opponent, and none of it says anything certain about people or about the Easy level of this page, which is not the lab's one-chip policy. Each preset lists its measured numbers in its `_comment`. The default preset is unchanged.
- The key steps (6 degrees for every wheel) are a choice of this program, not taken from the rule sheet. 6 divides every slot pitch: 360, 120, 180, 90 and 72 degrees give 60, 20, 30, 15 and 12 steps per slot. Both presets use these steps. Earlier values were 15 and 12, then 10 and 9; the plan file may still name them.
- When exactly a chip changes place is a model, not a measurement, see "Slot width, tolerance and rim gaps" below.

### Not built yet

- The option of the plan that lets any level see everything, for testing.
- One shared copy of the policies for the page and the measurement lab. Medium and Hard were ported from the lab branch by hand. The lab still has its own copy on its branch (with its fast simulator), and its "sequential" differs from Easy here.
- No tuning of the levels for play against people: the numbers of Medium and Hard are the lab's defaults, and no level was play-tested by a person.
- Any tuning of the geometry against a real copy of the game. A balance search for the side offsets was run with the lab (the `balanced` presets, see "Geometry presets"); the default preset still has the placeholder offsets.
- The choice of chute A is an engine option without a control on the page (only through the address). The three-in-a-row limit and the classic penalty have controls for two players only: solo practice does not use them.
- Export of the game log from the page. The log holds the starting player, the seed and the optional rules, but only the engine can write it out so far.
- Touch and mouse control, a rules page, a text description of the board for screen readers (plan phase 7). The page is keyboard only. Messages are announced through a live region, but the board itself is a picture.

## Interface (phase 2)

Sources are in `src/ui/`. The build (`scripts/build.js`) wraps every module in a function, in dependency order, and puts them with the styles and the geometry into `src/ui/index.template.html`. The geometry is checked at build time: an invalid `config/geometry.json` stops the build. Every preset of the file is embedded, as JSON data in the page, together with the name of the default preset. To change the geometry of the game, edit the file and build again.

| Module | Content |
|---|---|
| `keymap.js` | Key to action, and the key hints shown on screen (pure) |
| `settings.js` | Start settings, the options in the address, timer text (pure) |
| `transform.js` | Board units to picture coordinates for one side: wheels, slots, chutes, tray, chip places, contact points (pure) |
| `animation.js` | Engine events to animation steps and sound cues, and the animator that plays them against a copy of the board (pure) |
| `sound.js` | WebAudio sounds made in code: click, tick, tray, win, lose. Off until switched on. |
| `render.js` | SVG drawing of one side |
| `duo.js` | Two players side by side: where the two boards go for a window size, who a key belongs to, which board shows an engine event, the texts for the end of the game and the classic penalty (pure) |
| `boardview.js` | One board on the page: one side with its title strip (player, colours, tray count, badge). Made once per side and reused by both modes for two players. It has a `visible` flag (`setVisible`). Switched off, a board holds no drawing, no sample chips and no tray count: they are removed, not hidden by a style. |
| `hotseat.js` | Two players, one hidden: what a player may be told about an engine event (a chip event of the other side is reduced to the fact that it happened, before any text is made), the lines for the log, the status of the player who is looking, the cover as a small state machine, the undo limit, the place of a single board (pure) |
| `hotseatview.js` | The page of that mode: the cover, one board with the status column, both boards at the end. What is hidden is taken out of the page. Also the page of the hidden view against the computer, without the cover. |
| `versus.js` | One player against the computer: who moves when, the computer's turn played through the engine one action at a time with its pauses, how far undo goes, the texts with "you" and "the computer" (pure) |
| `app.js`, `main.js` | Start screen, key handling, the solo layout, the layout for two players side by side, the mode with a hidden side, the game against the computer, key list overlay, frame loop |

The computer opponent is in `src/ai/` (pure, no page access, bundled into the page by the build):

| Module | Content |
|---|---|
| `index.js` | `LEVELS`, `createPolicy(level, { seed })` which returns `{ level, chooseTurn(view) }`, `viewFor(level, game, player)`, `turnActions(turn)` and `applyTurn(game, turn)`. A turn is `{ wheel, steps: [{ direction, count }] }`. |
| `view.js` | What a level may know: `ownSideView` (own side and public facts, for Easy and Medium) and `fullView` (both sides, for Hard) |
| `sim.js` | Exact simulation of a view with the physics and rules of the engine. An own-side view is simulated with an empty far side. |
| `easy.js` | The Easy level. Its planner is the one of `scripts/solver.js`, made to work for either player and with the locked wheel. |
| `search.js` | The Medium and Hard levels: the search of the lab's "pipeline" and "hunter", on the engine's physics |

Choices made in the interface, where the plan was open:

- The picture is the view of the player: player 1's side is drawn as the config file gives it, player 2's side as its mirror image.
- The config file has no chip size, chute shape or tray place. A chute runs straight outwards from its entry angle on wheel 1, and the tray is a box next to the exit point of wheel 5 that shows the chips in order of arrival. Both follow the wheel centres of the preset. These are drawing choices only: they do not change when a chip falls.
- Chips and slots. With a linear slot width in the preset (`diagram_3`), a slot is drawn as a channel of that width from the rim to its inner end (`slotInner`), open to the rim, the hub has the preset's radius, and a chip is drawn at 90 percent of the slot width, at the rim end of its slot. Without it (`best_estimate`), chips are drawn with 26 percent of the radius of the smallest wheel and a slot is a round pocket at the rim, as wide as a chip.
- Linked wheels with a rim gap are joined by a short drawn channel along the line between their centres. It only shows the way of the chip.
- The slot tolerance of the engine is an angle per wheel, shown by the debug drawing, so a chip can fall when its slot is drawn slightly off the contact point.
- Start marks: each wheel has a white arrow that turns with it, and the frame has an orange outline that the arrow fills in the start position. With `arrowAngle` in the preset (`diagram_3`) both sit at the measured angle of the arrow on the wheel, otherwise at 12 o'clock. They are drawn next to the hub. For player 2's side the angle is mirrored, which is a guess: the rule sheet shows one side only.
- The engine applies a key at once. The picture follows by replaying the engine's events (rotation in 1 degree sub-steps, chip moves), and speeds up when keys are held so that it does not fall behind.
- Sound is off by default. While it is off the page creates no audio context and plays nothing. Switching it on (M, the checkbox on the start screen) creates the context in that key press or click.
- Sounds: one click per key step, a soft tick for every chip that changes wheel on either side (the hidden chips are heard, as on the real game), a low double knock for the tray, and a win and a lose tune.
- Chips: colour is not the only cue. Every chip shows its number, and the second colour of a player has an inner ring (blue solid and yellow ringed for player 1, green solid and white ringed for player 2).
- Locked wheel. The wheel the other player has just turned cannot be selected by the next player. It is drawn greyed out: a plain grey wheel with a grey outline and reduced contrast, and a small padlock under the hub so that it can be read without colour. Pressing its number key gives a message that says why it cannot be selected. The exception of the rule sheet holds: when your last chip is in wheel 5, wheel 5 is not locked. In solo practice no wheel is ever locked. With two players the lock is drawn on both boards, because the wheel is shared.
- Two players, one hidden, choices made here. The plan asked for a cover between turns and the own side only. Added here: Space as the cover key with the 400 millisecond delay; the other player's turn is played out on the own side after the cover, because the player could not watch it; a chip of the other side that reaches the tray sounds like any other far chip (a tick), so the sound does not give away the tray; the player who is looking hears the win tune or the lose tune from the own point of view; the clock stands still while the cover is up; each player has an own log.
- Two players, choices made here: the lose tune is played once when a chip leaves out of order and the win tune once when a player finishes, whoever it is. A random starting player is drawn by the page from the seed, and the engine gets the drawn player, so the exported log stores who really started. The log lines carry the turn that is on screen.

### Checks

```
npm test
npm run build
npm run screenshot -- /some/output/directory [preset]
```

`npm test` also runs tests of the build (the page is self-contained and holds the geometry values), of the pure interface logic, of the mode with a hidden side (`test/hotseat.test.js`: scripted games in which no line and no page element for a player may hold anything of the other side; the page elements run against a small stand-in document, `test/fake-dom.js`), of the computer opponent (`test/ai.test.js`: for every level legal moves against a player who turns at random and determinism, what a level is given, the own order, Hard taking a turn that wins, and headless games between the levels), of the game against the computer (`test/versus.test.js`: who moves when, the classic penalty, undo with the computer's reply, either seat, and the leak tests of the hidden view with the human as the viewer), and of the shipped geometry (a greedy planner in `scripts/solver.js` walks chips to the tray with the keys of the game, so every preset is known to be playable and winnable).

`npm run screenshot` is a developer check of the built page in a real browser. It needs Playwright with Chromium on the machine (it is not a dependency of this project and is not installed by it). It opens `dist/downfall.html`, plays scripted games by key presses in solo practice, with two players side by side, with two players and a hidden side and against the computer in both views, saves screenshots (default directory: `downfall-screenshots` in the system temp directory) and fails on any browser console error. It checks the default preset, or the preset named as second argument, for example `npm run screenshot -- /some/output/directory best_estimate`.

## Engine (phase 1)

The engine is pure logic: no graphics, no sound, no file access (except `load-node.js`).

The geometry is meant to be tuned (plan sections 4.1 and 7).

### Slot width, tolerance and rim gaps

A preset gives the window in which a chip changes place in one of three ways, per wheel in this order:

1. `slotTolerance` on the wheel: an angle in degrees to either side of the gate.
2. `slotWidth` on the preset: a linear slot width in the units of the file. The tolerance of a wheel of radius R is then `asin(slotWidth / (2 R))` degrees, the half angle that the slot mouth covers at the rim as seen from the wheel centre. A chip changes place while the gate lies inside the mouth. The same width gives a wider window on a smaller wheel: about 14.6, 12.2, 14.7, 10.5 and 8.9 degrees for wheels 1 to 5 of `diagram_3`.
3. `slotTolerance` on the preset: one angle for all wheels (`best_estimate`: 8 degrees).

A gate is a chute entry, the tray exit, or an end of the line between the centres of two linked wheels. Linked wheels must touch unless the preset sets `maxRimGap`, the largest allowed rim gap as a fraction of the smaller radius (`diagram_3`: 0.3, a validation limit, not a measurement). Overlapping wheels, an unreachable wheel and no route to the tray stay errors.

Transfer across a gap: a chip moves from the upper to the lower wheel in the 1 degree sub-step in which the centre line runs through the mouth of the occupied slot above and through the mouth of a free slot below, each within its own wheel's tolerance. It crosses at once and never rests in the gap. The loader warns when a gap is not smaller than half the slot width, because then a chip (about as wide as a slot) could leave the upper wheel without reaching the lower one, which the engine does not model.

This rule is a model. The rule sheet does not say how far a slot may be off for a chip to fall, and the real chip size is not known.

### Running the tests

Needs Node 18 or newer. No packages to install.

```
npm test
```

This runs `node --test test/*.test.js` with the built-in test runner. The engine tests use small hand-made geometries with exact angles (`test/helpers.js`), one of them with a rim gap and a linear slot width, so they do not depend on the values of the config file. Tests that read `config/geometry.json` do so on purpose: `test/solver.test.js` and `test/build.test.js` (every preset is playable and embedded), and some tests in `test/geometry.test.js`, `test/rules.test.js`, `test/history.test.js` and `test/ui.test.js` that check the shipped presets themselves.

### What the engine exposes

Everything is exported from `src/engine/index.js` (ES modules, no dependencies, no file access). Reading the config file under Node is in `src/engine/load-node.js`.

```js
import { createGame, replay } from './src/engine/index.js';
import { loadPreset } from './src/engine/load-node.js';

const { name, preset } = loadPreset(); // the default preset of config/geometry.json
const game = createGame({ geometry: preset, geometryName: name });

game.selectWheel(1);         // wheels 1 to 5
game.turn('left');           // one key step, as often as wished, 'left' or 'right'
game.endTurn();
game.undo(); game.redo();    // one single action, through the whole game, back to the start
game.undoMove(); game.redoMove(); // one wheel move: selection, all its turn steps, end of the turn
const copy = replay(game.exportJSON());
```

| Module | Content |
|---|---|
| `geometry.js` | `validatePreset`, `validateGeometryFile` (errors and warnings), `resolvePreset` (contact angles derived from centres and diameters, rim gaps, one tolerance per wheel), `slotAngle`, `slotWidthTolerance` |
| `load-node.js` | `loadGeometryFile`, `loadPreset` (Node only) |
| `setup.js` | Starting orders `1-2-3-4-5`, `5-4-3-2-1`, `5-5-3-3-1/4-4-2-2-1`, random order, check that every colour has 1 to 5 |
| `state.js` | Plain state: one angle per wheel, and per side the two chutes, the slots and the tray |
| `physics.js` | `rotateWheel` (1 degree sub-steps) and `settle` (gravity to a fixed point, lowest wheel first) |
| `rules.js` | Legal wheels, wheel 5 exception, three-in-a-row limit, classic penalty, tray order, win and loss |
| `game.js` | `Game` and `createGame` (turn flow, events, `undo`, `redo`, `undoMove`, `redoMove`, `exportLog`, `exportJSON`), `replay` |

`createGame` options: `geometry` (one preset, required), `geometryName`, `mode` (`two_player` or `solo`), `variant` (`standard`, `beginner`, `random`), `startingOrder`, `chuteA` (`left` or `right`), `seed` or `rng` (random variant), `randomPerPlayer`, `firstPlayer` (1 or 2, the starting player, stored in the exported log so that a replay is exact; solo always starts with player 1), `threeInARowLimit` and `classicPenalty` (both off by default).

Every action returns `{ ok, reason, events }`. Events: `wheel_selected`, `wheel_rotated` (one per 1 degree sub-step), `chip_moved` (from, to, side, owner), `chip_in_tray`, `note` (solo: ghost chip out of order), `loss`, `win`, `penalty`, `turn_skipped`, `turn_ended`, `turn_started`, `undo`. `game.on(listener)` delivers them as they happen.

Conventions: players, sides, wheels and colours count from 1 (colours 1 and 2 belong to player 1, colours 3 and 4 to player 2). Angles are degrees clockwise from 12 o'clock. The wheel angle in the state is the view from player 1's side. Player 2 sees the mirror image, so `turn('right')` is clockwise for whoever presses it and turns the shared wheel the opposite way for the other side.

### Choices made where the plan was open

- Two chips of different players falling in the same 1 degree sub-step: the chip of the player who is turning is resolved first.
- A turn must contain at least one key step. Ending a turn without turning is only accepted when no wheel may be turned at all.
- Once a wheel has been turned in a turn, no other wheel can be chosen in that turn.
- Undo by wheel move (`undoMove`, the Z key): when the history ends with a turn step or the end of a turn, the whole turn is undone, back to the end of the turn before it. This includes selections that were dropped for another wheel, and a second selection of the same wheel in the middle of the move. When the history ends with selections only, just those are undone. `redoMove` restores the same units. The log stays a list of single actions, so export and replay are not affected.
- Starting order `5-5-3-3-1/4-4-2-2-1`: chute A starts with the first colour and chute B with the second, so that every colour has 1 to 5 exactly once.
- Random variant: both players get the same random order unless `randomPerPlayer` is set.
- The first colour of each player sits in the left chute (plan section 7, point 4 is still open).
- The check "solvable in principle" from plan section 4.3 is not implemented. Only the chip sets are checked.
