# Decisions

| Decision | Reason |
| --- | --- |
| One `Pc` object holds the whole practice PC | Reset, demonstration, going back after a mistake, saving in the middle of a task and replay all become "put this object back" |
| Changes go through Immer patches | A replay is the list of patches. It stays in his browser |
| Tasks name things on the screen with `data-t`, never with coordinates | The demonstration, the yellow frame, the help and the tests share one list of steps |
| A step is finished when its result is there | He may use a shortcut or another menu, and the instructions follow him |
| Playwright uses the real mouse and keyboard on the same steps | If a target is covered or missing, the test fails before he sees it |
| Progress is a list of events with their own ids | Two devices can be joined without conflicts: the union of the lists is the truth |
| "Today" is the first unfinished day, not a date | A missed day moves the plan, and nothing is ever late |
| Own formula engine, own Word and Excel readers | The brief asks for the engine; the readers need only the parts that the checks look at, and never run anything from a file |
| Biome instead of ESLint | typescript-eslint does not support TypeScript 7 yet (checked December 2026) |
| Server written in TypeScript and run by Node without a build | Node 22 removes the types itself, so the Windows Server needs no extra step |
| `node:sqlite` | No native module to compile on Windows |
| Own small service worker script | It only needs a list of files with a version. A library would add more than it saves |
| Every practice file carries a hidden number | He may rename a file as he likes, and the check still knows which one it is |
| The Windows version is current Windows 11 (26H2) | The brief says to assume this when there is no answer |
