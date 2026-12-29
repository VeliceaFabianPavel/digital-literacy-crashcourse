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
| The final assessment has no "right" or "wrong" before the end | The brief asks for a morning without hints. A check button per request would be a hint |
| He may do the assessment on the next day | Day 7 has five short skills before it. The first page of the assessment says that a clear head helps more |
| A screenshot in the practice PC is a list of visible words with their places | The check can read what is in the picture, also a pay list that he sent by mistake, and nothing has to be drawn as pixels |
| The three emails count as three results | They need three different skills, and the report must say which one to repeat |
| Each day has a core and a part "If you have time" | He has one hour a day. The core of a day stays near one hour, a test watches this, and the day can end without the rest. Day 4 needs about 85 minutes because the CV is on it, and the page says that it may take two evenings |
| Practice files are made again at every start and build | It takes under a second, and an old file can never stay behind after a text has changed |
| The mentor handbook is made from the same content as the course | Minutes, titles and right results cannot differ from what he sees |
| The personal link carries its secret behind the `#` | A browser never sends this part, so it does not appear in any server list. The PIN is the second lock |
| `why` texts stay in his browser | A check can repeat words that he typed. The server throws the field away as well |
| A new version waits until all windows of the course are closed | A page never mixes old and new parts in the middle of a task |
| The server notices a restore and a deletion by itself | After a restore his browser sends everything again. After a deletion his other devices delete their copy too |
| Nightly copies are made by the server, not by a Windows task | One part less to set up, and it catches up when the machine was off |
| At most two unfinished tasks from earlier days move to a day | Otherwise a missed day makes the next one endless |
| Cloudflare Tunnel, WinSW and a virtual service account | Reasons and sources in `docs/DEPLOY.md` |
