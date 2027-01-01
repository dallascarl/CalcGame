# CalcGame

A practice game for Calculus 1. Students walk a map, and each stop has a lesson and drills. Points come from a minigame that students earn by answering questions.

## Where things live

| File | What it is |
| --- | --- |
| `worlds.json` | The list of world map files, in order |
| `maps/*.json` | One map per world: every stop, where it sits, what it requires, and which deck it opens |
| `decks/*.json` | One file per stop: its graphs, lesson steps, and drill questions |
| `js/app.js` | The game engine. Does not change when content changes |
| `js/items.js` | More item types (formulas, intervals, multi-part problems, sketching, explorers) |
| `js/items2.js` | Item types added for Worlds 1, 2 and 4 (secant, derivative tracer, Riemann sums, limit answers) |
| `tools/gen/` | The scripts that generated the World 1, 2 and 4 decks, and the answer checker |
| `js/config.js` | Server settings (Supabase URL and public key). Empty = no accounts |
| `js/backend.js`, `js/account.js`, `js/avatars.js` | Accounts, syncing, feedback, leaderboard, codes, and the 21 characters |
| `instructor.html`, `js/instructor.js` | The instructor page (desktop) |
| `supabase/schema.sql`, `supabase/SETUP.md` | The database and how to turn accounts on |
| `glossary.json`, `js/help.js` | The words and formula sheets behind **Look up**, and the Hint button |
| `css/app.css` | The look |
| `index.html` | The page that loads everything |

## Editing content

Edit the JSON files directly on GitHub (pencil icon) or on your computer. After a change, open the game, tap **Instructor: deck test** at the bottom of the map, and check for errors.

### maps/*.json

Add a new world by creating a map file in `maps/` and listing it in `worlds.json`. Each map has `id`, `world` (its number), `title`, `short` (tab name), `height`, optional `regions`, and `nodes`.

Each stop:

```json
{ "id": "limits", "kind": "main", "title": "Limits", "x": 50, "y": 12,
  "deck": "limits-intro", "requires": ["start"], "blurb": "One line shown under the title." }
```

- `kind`: `start`, `main` (numbered level), `review` (side quest), `extra` (optional side quest), or `boss`.
- `x` runs 0 to 100 across the screen. `y` runs 0 to `height` down the map.
- `deck`: the file name in `decks/` without `.json`, or `null` for a stop that is not built yet (shown as Coming soon).
- `requires`: stops that must be cleared first. A road is drawn from each one.
- `from` (optional): draw the road from these stops instead, without changing what is required.
- `label` (optional): a shorter name to show on the map.

A stop is cleared when every drill at it is **passed** (see Game rules). Lessons are recommended but never lock anything.

### Deck files

A deck has `id` (must match the file name), `title`, `graphs`, an optional `lesson`, and `drills`.

For a stop with more than one lesson, use `lessons` instead of `lesson`: a list of `{"id", "title", "slides"}`. The stop shows them as Lesson 1, Lesson 2, … with each title underneath. Everything is open from the start; the stop panel suggests an order ("best after Lesson 1"). See `decks/maxmin.json`.

Text markup: `$...$` is math, `\\$` is a plain dollar sign (money), `lim[x->2^-]` draws a limit, `**bold**`, and `\n` starts a new line. Inside math, `x_0` or `x_(n-1)` is a subscript and `frac{top}{bottom}` is a stacked fraction. In a word bank (`bank`), `frac{___}{___}` in the plain text puts blanks in a stacked fraction.

Students can type answers as decimals or as fractions (the fraction key), so `7/4` and `1.75` are both accepted. A fraction is drawn stacked while it is typed.

**Multiple choice is shuffled.** Write the right answer anywhere (first is fine). Students see the choices in random order, except: `"fixed": true` keeps the order; single-letter choices (A, B, C) and the "Both / max only / min only / Neither" family keep their order; choices like "Does not exist", "None of these", "Neither" stay last; and lists of plain numbers are shown smallest first.

Item types: `info`, `explore`, `extrema`, `newton`, `bisect`, `mvt`, `linear`, `diff`, `optim`, `rr`, `curvex` and `ratio` (lesson only), `graph`, `mc`, `tf`, `bank`, `num`, `crit`, `multi`, `match`, `pick`, `expr`, `interval`, `order`, `steps`, `sketch`, `tap`. See the files in `decks/` for examples.

- `tap`: the student taps a spot on a graph (for example, roughly where the root is). Needs `graph`, `answers` (the x-values that count) and `tol` (how close, default 0.15); optional `howto`. The deck test checks that the graph crosses the x-axis at each answer; set `"root": false` when the spot is not a root (e.g. where a tangent line crosses).

- `num`: the student types one number. Needs `answer`, an optional `label` for the box, and an optional `tol` (default 0.01).
- `crit`: the student builds a list of x-values (used for critical points). Needs `answers`, a list of numbers; an empty list means "there are no critical numbers" and the student has a button for that.
- `multi`: several answer boxes sharing one number pad, e.g. $f(x_0)$, $f'(x_0)$ and $x_1$. With a Newton `verify`, a picture of the curve and the tangent lines appears after the answer is checked (`"picture": false` turns it off). Needs `parts`, a list of `{"label", "answer", "tol"}` (tol defaults to 0.001). `"fail": true` adds a "Newton's method breaks down here" button; set `"fails": true` when that button is the right answer (then the part answers are not needed).
- `newton`: the tangent-line explorer. The student drags to choose $x_0$, sees where the tangent hits the axis, then steps to $x_1, x_2, …$ with zoom. The table shows $x_n$, $f(x_n)$ and $f'(x_n)$. Needs `fn` and `window`; optional `dfn` (derivative), `range` for the slider, `start`, `pick: false` to start at `start` with no slider, `tol` (default 0.0005: done when a step moves less than this), and `after`, where `{x}` is the root and `{n}` the number of steps. `"slow": true` does it one piece at a time: choose $x_0$ (no tangent shown yet), tap **Draw the tangent line**, then tap where it crosses the axis (the first `tapSteps` steps, default 2; after that a button slides down for them).
- `bisect`: the bisection game. Needs `fn`, `a`, `b` (opposite signs) and `goal` (stop when the interval is narrower than this); optional `window` and `after` (`{n}`, `{a}`, `{b}`).
- `match`: tap-to-match cards. `pairs` is a list of `["left", "right"]`; the right column is shuffled. Keep it to 6 pairs or fewer.
- `pick`: select all that apply. `options` and `answers` (a list of positions, 0 is the first).
- `crit` also takes `var` (e.g. `"c"`), `label`, and `noneText` for the "none" button, so it works for any list of x-values.
- `mvt`: drag a point until the tangent is parallel to the secant (Rolle's Theorem when the ends are level). Needs `fn`, `a`, `b`, `window` and `cs`, every c-value to find; optional `secLabel`, `start`, `found`, `after` (`{c}`). The deck test checks each c and looks for any you missed.
- `linear`: the linearization explorer for `fn` at `a`. `goal: "zoom"` (zoom in until the curve looks like its tangent; `zoomGoal`, default 16), `"target"` (drag x to `target` and compare f and L), or `"far"` (drag until the error passes `err`, then `recenter: true` lets them make a new linearization).
- `diff`: differentials for `fn` at `a`. The student first picks which segment is dy, then drags dx toward 0 until dy and Δy agree within `agree`.
- `extrema`: the walk-through widget. The student finds the critical numbers, then the app lays out every candidate with its value and the student taps the largest and the smallest. Needs `fn` (`{"expr": ..., "domain": [a, b]}`) and `crit`, the list of critical numbers.

Graph questions also take `ask: "absmax" | "absmin" | "argmax" | "argmin"`. The answer is a number, or `"NONE"` when no such point exists. Graphs can take `arrow: "L"`, `"R"` or `"LR"` on a piece to draw an arrowhead, `vlines` for dashed vertical lines, and `xstep`/`ystep` to set the tick spacing.

**The deck test checks your answer keys against the real functions.** For a `num` question add `verify: {"expr": ..., "domain": [a, b], "ask": "max"|"min"|"argmax"|"argmin"}` and it recomputes the answer. For a `crit` question add `verify: {"expr": ..., "range": [a, b], "dexpr": "the derivative"}` and it scans for critical numbers and checks your derivative formula. `extrema` items are always checked this way. For a Newton `multi` question add `verify: {"expr": ..., "x0": ...}` and give each part a `calc` such as `"x1"`, `"x2"`, `"f(x0)"` or `"f'(x1)"`; the test runs Newton's method and compares, and also checks that `fails` is set exactly when $f'(x_0)$ = 0.

Graphs: `window` is `[xmin, xmax, ymin, ymax]`. Each piece has `expr`, `from`, `to`. Write multiplication out (`2*x`, not `2x`). `holes` are open circles and `dots` are filled points. `tangents` is a list of x-values where the tangent line is drawn, and `labels` is a list of `[x, y, "text"]` (add `"big"` as a fourth entry for a large, bold label).

### Stop options (added for World 3)

- `"lessonOptional": true` on a deck: the lesson is marked Optional (used by the review side quests).
- A drill with `"after": "<lesson id>"` is listed right under that lesson.
- A lesson with `"needs": ["<drill kind>"]` shows "best after …" until those drills are passed. (Nothing locks; L'Hôpital uses this to suggest doing the 0/0 and ∞/∞ drill before Lesson 3.)
- `"stages"` on a drill runs it in parts, in order: a list of `{"id", "title", "oneOf"}`, and each question gets `"stage": "<id>"`. Three right in a row skips the rest of that part. `oneOf` (question ids) puts one of them among the first three of that part, e.g. a "Newton's method breaks down" case. Finishing all the parts passes the drill. See the Calculation drill in `decks/newton.json`.
- `"setSize": n` on a drill sets how many questions are in a set (default 8). Long multi-part drills use 2 to 4.
- `"exam": true` on a drill runs it as a practice test: no feedback until the end, then a score, a time, a score for each `topic`, and a review of every miss. Give questions a `"topic"` to get the breakdown (any drill shows it).

### More item types (js/items.js)

- `expr`: the student types a formula on a math keypad. `answer` (one string, or a list of acceptable ones) is checked by plugging random numbers into both, so any equivalent form is right. `vars` lists the variable keys (e.g. `["r", "h", "r'", "h'"]`; a prime means d/dt). `keys` adds keys such as `"pi"`, `"sqrt("`, `"sin("`, `"ln("`, `"e^("`, `"sec("`. `show` is how the answer is displayed after a miss. The deck test checks that the answer can be typed with the keys given.
- `interval`: interval notation with ( [ ] ) , ∞ ∪ keys. `answer` like `"(-inf,2)U(2,inf)"` (or a list of acceptable answers); `"none"` with a `noneText` button for "never". Endpoints may be decimals (within 0.01) or fractions.
- `order`: tap `items` into the right order (write them in the correct order; the app shuffles).
- `steps`: a word problem done one part at a time. `text` (and an optional `figure`, an inline SVG) stays at the top; `steps` is a list of ordinary items (mc, num, expr, interval, crit, sketch, …). In lessons a wrong part gets its `hint` and a second try, then the answer; in drills a wrong part shows the answer and the problem continues. The question counts as right only if every part was right the first time.
- `sketch`: the graph-sketching experience. `fn`, `window`, and `data` with `points` (`[x, y, "label"]`), `crit`, `infl`, `va`, `ha`, optional `slant`, and `lines` (the data shown to the student). Phases: place the points and asymptotes on the grid, mark each region ↗/↘ and ∪/∩ on a sign chart, then draw with a finger or mouse. The drawing is graded on key points, coverage, rising/falling, concavity and asymptote behavior, and the real graph is shown afterward. `"phases": ["draw"]` with `"prefill": true` skips straight to drawing with the data already placed.
- Explorers (lessons only): `optim` (drag $x$ and watch a scene and the quantity being optimized; `scene` type `rect` or `box`), `rr` (related-rates scenes `ladder`, `ripple`, `balloon`, `cone` with a time slider and live rates), `curvex` (slide along a curve; the tangent shows rising/falling, or the curve is colored by concavity), `ratio` (tap closer and closer to a limit and watch the two parts of an indeterminate form fight; `op` is `/`, `*`, `-` or `^`).

## How the math is drawn

The app draws math itself from the markup in the decks, set in the fonts LaTeX output uses (bundled in `fonts/`, from KaTeX, under its licence there). `sqrt(...)` and `cbrt(...)` draw a root with a bar over everything inside. `$$...$$` puts a formula in a box on its own line, and ` ;; ` inside it starts a new line in the same box: `$$lim[x->1^-] f(x) = 2 ;; lim[x->1^+] f(x) = 5$$`.

House style for question text (from the review notes): a formula goes in a box on its own line and the words go around it; say a thing once (if the answer box is labelled `$f^(-1)(7)$ =`, the text does not also ask for it); and when a fraction is simplified by cancelling, the explanation says where the two sides are equal.

**The deck files are the source of truth.** The scripts in `tools/gen/` built them, and the one-time passes in `tools/fix/` (`layout.py`, `layout2.py`, `notes2.py`) then edited them, so running a generator again would undo those edits. Edit the JSON. `tools/maps.py` lays out the Limits, Derivatives and Integration maps by class day.

## The stop format (every world)

Every stop has three parts:

1. **A short lesson** (4 to 6 steps) on the one new idea, and every step asks the student to do something.
2. **Theory** (`"mode": "all"`): a handful of questions, and every one is required. A miss comes back at the end of the set until it is answered right. Finishing the set passes it.
3. **Practice** (`"mode": "pool"`): a big pool (about 60 problems). Each set is 12 problems drawn at random (`"setSize"` changes it). Passing takes 80% on a finished set; anything less means a fresh set from the pool. Problems the student has not seen yet come first.

Each practice problem has a `"level"`:

- `1`: **Warm-up**, one small piece (find the inside function, one derivative, one value).
- `2`: **Build it**, a few pieces (fill in the missing factor, simplify one step).
- `3`: **Full problem**, usually a multi-part `steps` problem.

A set takes problems from every level in proportion to the pool, and shows them in level order, so each set builds up from pieces to whole problems. To rename the levels for a drill, add `"levels": ["Warm-up", "Build it", "Full problem"]`.

In a multi-part `steps` problem, each finished part shrinks to one line of work (its `"work"` text, or its label and answer), so the whole solution so far stays on the screen. A missed part shows the right line, marked ✗, and the problem continues from the right answer. The problem grades itself when the last part is done.

World 3 was converted to this format by `tools/gen/world3.py`, which reads the older decks kept in `tools/gen/src/w3/`. Its stops are laid out by class day (22 to 31), and four stops were split out of longer ones: Related Rates II, the First Derivative Test, Concavity, and Optimization II. Any drill without a `"mode"` still runs on the older rules (3 in a row or 80%); none do now except the practice tests, which have rules of their own.

### New item types

- `expr` also takes `"post"` (text after the answer box, for "fill in the missing piece" questions like $f'(x) = 10(3x^2 + 1)^9·($ ▢ $)$) and `"upToC": true` (any antiderivative counts: the answer may differ from the key by a constant).
- `lim`: a limit answer. The pad has ∞, −∞ and DNE buttons. `"answer"` is a number, `"inf"`, `"-inf"` or `"DNE"`.
- `secant` (lesson): slide the second point toward the first and watch the secant slope settle on f′(a). `fn`, `a`, `h` (start gap, negative to start on the left), `goal`, `left` (offer both sides), `window`, `after`.
- `dtrace` (lesson): slide along a curve; each slope visited drops a dot on a second graph, so the graph of f′ appears. `fn`, `window`, `dwindow` (`[ymin, ymax]` for f′), `after`.
- `riemann` (lesson): rectangles under a curve with an n slider and left/right/mid buttons. `fn`, `a`, `b`, `window`, `exact`, `rules`, `goal` (n to reach), `after`.
- Word-bank chips (`bank`) can now hold math: `"$h'(g(x))$"`.

Math markup also has `int[a,b]` (a ∫ with limits), a plain `int` (∫), `sum[k=1,n]` (Σ with limits), `theta` (θ) and `Delta` (Δ). Exponents may contain parentheses: `e^(sin(x))`.

### Where the World 1, 2 and 4 decks came from

`tools/gen/` holds the scripts that wrote them (`world1.py`, `world2.py`, `world4.py`). Every formula answer was checked against a computer algebra system (sympy) and again with the app's own answer checker (`node tools/gen/verify.js`). **Edit the deck JSON files directly from now on.** Running a script again overwrites its decks and would undo hand edits.

## Help for students

Every lesson step and drill question has the same row of help (practice tests have none):

- **Hint** shows the question's `"hint"`. Hints never cost anything. In a multi-part problem each part has its own. The deck test warns about a drill question with no hint, and the instructor answer key shows every hint.
- **Words** in `glossary.json` are underlined the first time they appear in a question or explanation; a tap shows the definition, and a picture if the word has one. Words that appear only in the choices are listed next to the Hint button.
- **Look up** opens this stop's formula sheets, every other sheet, and all the words. It is also on each stop's panel on the map.

`glossary.json` has two lists:

- `terms`: `id`, `term` (the title), `def`, and `match` (the phrases to underline; plurals are automatic). Optional: `graph` (same format as a deck graph), `only` or `skip` (deck names), and `raw` (a pattern looked for in the question's markup, for words that show up only as symbols).
- `sheets`: `id`, `title`, `decks` (the stops that list it first) and `rows` of `[name, formula, note]`. The formula is math without the `$` signs; leave any part as `""`.

`cards` (lesson only) is a list the student can see whole, where tapping a card opens an example: `"cards": [["Sum", "lim (f + g) = lim f + lim g", "Add the two limits."], …]`. The step is done when every card has been opened.

The first hints were written by pattern: `tools/help/hints1.txt` and `hints2.txt`, applied by `tools/help/apply_hints.py`. Running it again only fills in questions that have no hint, so edits in the decks are safe.

## Continue

The end of a lesson or set has a **Continue** button. It goes to the next unfinished part of the stop, then to the next uncleared stop on the main path (and on to the next world). A practice set that did not pass offers **New set** first.

## Calculator

Every lesson and drill has a **Calc** button with a scientific calculator (RAD/DEG). After =, its **Use ↓** button puts the result in the answer box. To hide it for a deck, add `"calculator": false` to the deck.

## Game rules

- **Nothing at a stop is locked.** Students can open any lesson or drill. Lessons and drill sets remember where the student is, so leaving by accident picks up at the same step or question. ‹ and › move back and forward (in a drill, › on an unanswered question skips it to the end; it breaks the in-a-row count).
- **Passing a drill** (this is what clears a stop): a theory drill (`"mode": "all"`) passes when every question has been answered right; a practice pool (`"mode": "pool"`) passes with 80% on a finished set of 12. Older drills with no mode: 3 right in a row in a set, or 80% on a finished set. Staged drills and practice tests pass when finished.
- **Mastering a drill** (★): 8 of the last 10 answers in that drill right.
- Finishing a lesson earns a game play the first time every step in it has been done (skipping ahead is allowed but does not earn the play).

The numbers are in the `RULES` line near the top of `js/app.js`: streak length, questions per set, the pass and mastery rules (`passRun`, `passPct`, `masterWin`, `masterPct`), plays per day, and minigame scoring.

## Answer key (instructor)

Tap a stop on the map, then **Answer key** under its buttons: every lesson step and drill question with its answer, graphs included, the right choice marked ✓. Wider on a computer (two columns).

## Accounts and the instructor page

See `supabase/SETUP.md`. Students sign up with a class code, a made-up username and a password, then pick a character. Progress syncs between devices; answers, finished lessons and drill sets, and cleared stops are logged for the instructor page, along with Feedback and "I don't understand" messages (which need at least 6 + 12 words). Cleared stops give a one-time completion code for Canvas. Open either page with `?mock=1` to try everything with a pretend server in your browser.

## Updates and browser caching

`index.html` and `instructor.html` load each script and stylesheet with `?v=<date>`. Change that number when you change a `.js` or `.css` file, or phones may keep the old copy for up to 10 minutes. (Deck and map JSON files are always fetched fresh.)

## Running it

GitHub Pages serves the site from the `main` branch. Opening `index.html` straight from a folder will not work, because the browser blocks it from reading the JSON files. To test on your computer, run `python3 -m http.server` in this folder and open `http://localhost:8000`.

## World 0, The Toolkit (added November 2026)

The review world for the first six class days of spring: twelve stops (two per class day) plus a
Readiness Check practice test. Every row of the map is open from the start. The decks are
`decks/t-*.json`, built by `tools/gen/world0.py` (which runs `world0a.py`, `world0b.py`, `world0c.py`);
`t-ready` is assembled from the other twelve, so regenerate it last.

Text markup added with it (works in every deck):

| You write | It shows |
|---|---|
| `$$f(x) = x^2 - 3x$$` | the formula on its own line, in a box, apart from the question about it |
| `$f(x) = cases{x + 1, x < 2; x^2, x >= 2}$` | a piecewise function with its brace |
| `{{table: x \| f(x) ;; 1.9 \| 3.61 ;; !2 \| ?}}` | a small table; the first row is the heading, a row starting with `!` is highlighted |
| `frac{frac{1}{x} - frac{1}{3}}{x - 3}` | fractions may now sit inside fractions |

Formula (`expr`) answers gained three optional checks. The answer must still be equal to the key:

- `"maxLen": 7` also requires it to be about as short as the key, so retyping the unsimplified expression is not accepted.
- `"form": "product", "factors": 2` also requires it to be written as a product with at least that many factors ("factor it").
- `"form": "single"` also requires it to be one fraction, not a sum of pieces.
- `"template": "f([]) = ([])^2 - 3([])"` shows the formula with a box for each `[]`; what the student types appears in every box.

New item types (`js/items3.js`):

- `cancel`: a fraction made of tappable pieces. `"top": {"op": "*", "parts": ["3", "x", "(x + 2)"]}`, same for `"bot"`. `op` is `"*"` for factors or `"+"` for terms. The app works out what may cancel: matching factors when both sides are products, nothing otherwise.
- `transform`: move a graph onto a dashed target. `"base": "x^2"`, `"window"`, `"target": {"h": 2, "k": -3, "a": 1}`, `"controls": ["h", "k", "flip", "stretch"]`.
- `ucircle`: the unit circle. `"ask": "explore"` with `"need": [1, 2, 3]` (lessons), `"ask": "angle"` with `"answer": 5`, or `"ask": "where"` with `"answers": [1, 7]`. Angles are numbered 0 to 15 counterclockwise from 0.

Graphs can draw rectangles (`"rects": [[x0, x1, height], ...]`) and a dashed piece (`"dash": true`).

`tools/fix/layout.py` is the one-time pass that moved formulas into boxes and piecewise functions into
brace notation across the older decks (from the October 2026 review notes).

## App codes (no server, Spring 2027)

Student data may not be stored on servers UVU does not own, so the Supabase account system is switched
off (`js/config.js` has no server address) and progress stays in each student's browser. Students hand
in an **app code** instead (`js/appcode.js`):

- On first launch the app asks for the 4-digit student number the instructor assigned. A student who
  has played on another device can restore from a code instead.
- **App code** (top right of the map) shows the code, with Copy, change number, and Restore.
- The code is cumulative: the student number; for every stop, whether it is not started, has its
  before-class work done (every lesson and the theory set), or is cleared; and Match Board points; plus a
  check. It is scrambled so that changing one stop changes the whole code. 40 characters, shown as
  8 groups of 5. Typing slips (O for 0, I or L for 1, lower case, missing dashes) are forgiven; any other
  typo is caught.
- The same code restores progress: entering it marks those stops finished and brings back the points.
  It never takes progress away, and it refuses a code made for a different student number.
- It is scrambled, not secure. The key is in the source, so it stops code sharing, not a determined forger.
- Every stop is open; the lines on the map are a suggested path.

**stops.json** gives each stop its digit. It is append-only: after adding a stop to a map, run
`python3 tools/stops.py`, which adds new stops at the end and never reorders or removes one.
Codes hold up to 88 stops (70 are used).

**codes.html** is the instructor's decoder. Paste a Canvas quiz export (or any text with codes in it);
add an optional roster (number and name per line) to see who has no code; mark the stops that were
due, each as "before-class work" or "cleared"; then copy the table or download a CSV. It also shows a Match Board leaderboard and can make a
code by hand. Everything it is given stays in that browser.

Instructor tools in the game (deck test, answer keys, preview) are hidden from students. Open the game
once with `?instructor` at the end of the address to turn them on in that browser.
