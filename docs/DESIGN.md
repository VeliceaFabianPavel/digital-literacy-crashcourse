# Design

## Where the look comes from

The office of a small wholesale bakery supplier runs on three printed things:

- **The delivery docket.** A numbered form with ruled lines, a box to tick on each line, and coloured copies underneath: white for the customer, yellow for the driver.
- **The bread tag.** The small notched plastic clip that closes a bread bag. Bakeries use its colour to tell one baking day from another, so nobody has to read a date.
- **The crate label.** A big code, a small description, nothing else.

The course uses these three and nothing decorative. A day is a docket. Its lines are the things to learn. A finished line gets a tick in the box. The next line to do is printed on yellow, and it is the only yellow thing on the screen. Each of the seven days has its own tag colour.

This would not fit a bank or a fitness app: without dockets, bake days and numbered lines, the layout has no reason to exist.

## Palette

| Name | Value | Used for |
| --- | --- | --- |
| Ink | `#1d2745` | Text, rules, solid buttons. The blue-black of carbon copy paper |
| Ink soft | `#515a75` | Secondary text (6.6:1 on white) |
| Sheet | `#ffffff` | The docket itself |
| Bench | `#dfe4e2` | Page background: a steel worktop |
| Rule | `#b9c1c6` | Lines on the docket |
| Copy yellow | `#ffe066` | The next action, once per screen |
| Stamp red | `#a92a1f` | Something needs attention |
| Pass green | `#1f6b45` | A finished line |

Bread tags, one per day: 1 blue `#2f62b0`, 2 green `#2c7a4b`, 3 orange `#c65a11`, 4 red `#b3261e`, 5 white with an ink outline, 6 yellow `#f2c200`, 7 brown `#7a4a21`. The colour never carries meaning alone; the number is always printed on the tag.

## Type

- **Atkinson Hyperlegible Next** for everything on the course pages. It was drawn so that `I l 1` and `O 0` cannot be mixed up. That matters here: he has to read file names and web addresses letter by letter.
- **Segoe UI Variable** inside the practice PC only, from the font already on his computer. Fallback: Segoe UI, then the system font.
- Sizes: 17 px body, 21 px line titles, 30 to 44 px page titles. Numbers in tables use tabular figures.

## Spacing and shape

- A 4 px step: 4, 8, 12, 16, 24, 32, 48.
- Corners are square on the docket. Only the bread tag is a shape.
- One solid button per screen. Everything else is a text link or a plain ruled button.
- No shadows on course pages. Paper lies flat on the bench.

## Three main screens

### 1. Today

```
 LUMEN COURSE            Today   Skills   Files   Words   Settings
---------------------------------------------------------------------
   ___
  | 1 |  Day 1                                    about 1 hour
  |_v_|  The PC and files                         4 of 9 lines done
  +------------------------------------------------------------------+
  | Line | Work                                   | Time   | Done    |
  |  1   | Put two windows side by side           |  4 min |  [x]    |
  |  2   | Name files so you can find them        |  5 min |  [x]    |
  |######|########################################|########|#########|
  |# 3   | Move files into the right folder       |  5 min | START ##|  <- yellow
  |######|########################################|########|#########|
  |  4   | Get a deleted file back                |  4 min |  [ ]    |
  |  ... |                                        |        |         |
  +------------------------------------------------------------------+
   Note from Fabian: "Call at 18:00. Tell me which line was hard."
```

### 2. The practice PC

```
 Practice PC  | Do it with help | step 2 of 6         Help  Reset  Leave
+--------------------+----------------------------------------------------+
| Tomas asks         |                                                    |
| "can you put the   |    +-- Downloads ------------------- _ [] X --+    |
| flour invoice in   |    | <- -> ^   Downloads            search    |    |
| the invoices       |    | New  | cut copy paste rename ...         |    |
| folder"            |    |  +==========================+             |    |
|                    |    |  | Northmill flour.pdf      |  <- outline |    |
| NOW                |    |  +==========================+             |    |
| Right-click the    |    +------------------------------------------+    |
| file               |                                                    |
| [I am stuck]       |            [#] [search] [f] [b]          9:14      |
+--------------------+----------------------------------------------------+
```

The strip at the top is ink-blue and always says "Practice PC". Below it everything is Windows: rounded corners, soft shadows, grey surfaces, Segoe. The docket on the left stays square, white and ruled. He can tell at a glance which side is the course and which side is the computer.

### 3. Lesson on a phone

```
+----------------------------+
| < Day 1        line 3 of 9 |
|                            |
| Move files into the        |
| right folder               |
|                            |
| Cut and paste moves a file.|
| Copy and paste makes a     |
| second one.                |
| ...at most 150 words       |
|                            |
| The practice PC needs a    |
| computer. On this phone    |
| you can read and answer.   |
|                            |
| [ Answer 2 questions    ]  |  <- yellow
+----------------------------+
```

## Movement and sound

- The tick is drawn in 180 ms. A window opens in 120 ms. Nothing else moves by itself.
- Two short tones: one for a finished task, one for something to look at. One click turns them off. If the system asks for reduced motion, sound starts off and movement is removed.

## Words we do not print

unlock, seamless, journey, empower, dive into, master, amazing. No exclamation marks in instructions. Praise names the thing he did.
