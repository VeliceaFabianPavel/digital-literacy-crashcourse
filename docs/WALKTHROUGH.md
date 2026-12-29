# Walkthrough

Each day was played from "Today" to "Finish day" on the real course pages, in December 2026. Nobody sat there: a script did the clicking, and I looked at the pictures that it took. The script behaved like somebody who is not sure. It pressed "Check my work" before it had started, gave a wrong answer first, clicked beside the target, closed and minimised windows in the middle of a step, opened the wrong program and then went on.

Two things were only marked as done in this walk, because other tests play them: handing in a file from his own PC, and the final assessment.

So this shows where a page misleads and where the course gets stuck. It does not show how he feels in front of it. Watch him on day 1 if you can.

## On every day

| What confused me | What changed |
| --- | --- |
| In a guided task I closed the document by mistake. The yellow line still said "Click cell B7", and "Take me back" brought me to a place where the same thing happened again | The guide looks whether the step can be done at all. If not, it goes back to the step that brings the window or the document back. Each return goes further back, so there is no circle |
| I minimised a window and typed. Nothing appeared, because the keys went to the window that I could not see | The keys go to the window in front |
| The instruction said "Press Ctrl and C", but another program was in front | The step waits until the right program is in front, and says how to get there |
| The first of the three answers was right in 54 of 67 questions. After two days I would only click the first one | The right answer now stands at different places. A test watches this |
| Codes broke at the end of a line: "E-" and on the next line "27". I would type a space | Codes stay on one line |
| After a long request the button "Continue" was below the edge of the panel | The text is shorter, and the button comes into view by itself |
| "This file is now in Documents on your PC." I looked on my real PC | It says "Kept for you on the Practice PC", and the menu says "Practice PC" too |
| I did a finished task a second time, to be faster. It opened with half of the work done already | A finished task is no longer kept as "in the middle". It begins at the start |
| I stopped in the middle and went on later. My time began again at 0:00, and the replay in the evening could break off | Time and replay go on from the place where I stopped |
| "Now you can" on the last page of a day also named skills of earlier days | It names only what is new today |
| An accent key (´ and then e) stopped the typing in documents | Accents work |

## Day 1: files

| What confused me | What changed |
| --- | --- |
| In the first look I did not know how many jobs were still coming | The bar says "First look, job 2 of 6" |
| The content of the Recycle Bin window slid sideways, and its left part was gone | It stays where it is |
| The button on the lock screen was white on white | It has dark text |
| The help box ended below the edge of the panel, so I did not see that it had more text | It moves into view when it opens |

## Day 2: the web

| What confused me | What changed |
| --- | --- |
| "-whiskey" broke after the hyphen, and a search for "- whiskey" does something else | It stays on one line |

## Day 3: email, chat, meetings

| What confused me | What changed |
| --- | --- |
| "Closing your eyes does not end a meeting." I read it twice and did not know what to do | "Click the red button Leave. Then the others cannot see or hear you any more." |
| "Each person gets 900 messages" when 30 people answer all. It is 30 for each person | Corrected |

## Day 4: documents and sheets

| What confused me | What changed |
| --- | --- |
| The first instruction of the letter was there for a moment and then gone, because the cursor already stood in the first line | The first step says so and goes on from there. A test checks that every instruction stays until it is done |
| Sorting: I had clicked a cell outside the list, and the menu sorted nothing. The guide sent me to the menu again and again | The guide asks for a cell in the list first |
| Dates in a sheet appeared as numbers such as 46489 | They are shown as dates |
| The names under the chart ran into each other | They wrap or stand apart |
| In Firefox the cursor jumped to the start of the line in a document | It stays |
| "An employer looks at a CV for less than a minute." There was no source for that | The sentence is gone |
| The tasks for his own PC did not say what to do without Word or Excel | They name LibreOffice, which is free and opens the files |
| The day takes about 85 minutes | The page says that it may take two evenings |

## Day 5: accounts and fraud

| What confused me | What changed |
| --- | --- |
| "The last two parts of an address are the owner." That is wrong for `.co.uk` | "First comes the ending, and then the owner", read from the first single slash to the left |
| Answers said "most of the time" and "one of the most common tricks" without a source | They say only what is certain |

## Day 6: AI and copyright

| What confused me | What changed |
| --- | --- |
| "The printer will cut the picture round. He asked me…" I thought of the machine | It says "print shop" |
| The licence ND was explained as "no changes". May I cut a piece out? | "Use it as it is. A changed version, also a cut one, stays with you." |
| A closed document opened again as an empty page | The guide opens the saved file |

## Day 7: faults and the final assessment

| What confused me | What changed |
| --- | --- |
| The printer worked again, but the message "was not printed" was still on the screen | The old message goes, and "Document printed" comes |
| The window with the print queue slid sideways when I opened its menu | It stays where it is |
| The last page said "Tomorrow starts with a few minutes of review" | It says that the course stays open |
| After the last day "Today" showed the ticked list of day 7 for ever | It shows the reviews that are due, open work on his own PC, and the way to his result |

## For the mentor

The handbook named a menu of Edge that has moved: installing the course as an app is now under "More tools", "Apps". Corrected, with the source in `SOURCES.md`.

## Found on the way

While I made the button "Continue" come into view, the course crashed after the first finished task. The tests did not see it, because they stopped at "Done". `tests/day.spec.ts` now goes from the first look through a complete skill, with a click on every "Continue", to the ticked line on the day page. It also leaves a task in the middle, goes on, and does a finished task again.
