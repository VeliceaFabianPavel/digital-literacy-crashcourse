# Lumen course

A digital literacy course for one learner. He works in a simulated Windows 11 PC at an invented company, Lumen Bakery Supplies. The full brief is summarised here; the design is in `docs/DESIGN.md`, the reasons in `docs/DECISIONS.md`, the state of the work in `docs/PROGRESS.md`.

## Commands

| Command | What it does |
| --- | --- |
| `npm install` | Installs everything |
| `npm run dev` | Course on http://localhost:5173. `/dev/parity` compares windows with real pictures, `/dev/task/<task id>/<alone, help or see>` opens one task |
| `npm test` | Vitest: simulator, content, checks, server |
| `npm run e2e` | Playwright: every task by each route, pages, axe. `TASK=usb npm run e2e` plays only tasks with "usb" in the id. `FIREFOX=/path/to/firefox npm run e2e -- --project firefox` plays them in that Firefox |
| `npm run check` | All checks after each other |
| `npm run typecheck`, `npm run lint` | TypeScript and Biome |
| `npm run materials` | Makes the practice files in `apps/web/public/materials` |
| `npm run build`, `npm start` | Finished app and server on port 8790 |
| `npm run invite -- learner "Name"`, `npm run backup`, `npm run restore` | Personal link and PIN; copies of the database |
| `npm run build:static` | Version for GitHub Pages in `apps/web/dist-static` |

## Where things are

- `packages/sim`: the practice PC as plain TypeScript. One `Pc` object holds everything; functions change it. No React.
- `packages/content`: company facts, lessons, tasks, questions, glossary, progress rules, checks of handed-in files. Checked by `schema.ts` at every build.
- `apps/web/src/pc`: the windows that show a `Pc`. `apps/web/src/player`: demonstration, guided task, task alone. `apps/web/src/pages`: the course pages. `apps/web/src/text/en.ts`: every word of the course interface.
- `apps/server`: Fastify and SQLite. `materials`: scripts that make the practice files. `deploy/windows`: scripts for the Windows Server, explained in `docs/DEPLOY.md`.

## Rules

- He must be able to do the task on a real PC afterwards. Leave out what does not help with that.
- Check results, not clicks. Say what happened and why. Never only "Wrong". Never make him feel guilty.
- Lesson pages have at most 150 words, common words, one new term at a time. The first use of a technical word is `[[linked]]` to the glossary.
- No exclamation marks in instructions. None of: unlock, seamless, journey, empower, dive into, master.
- A control that does nothing says "Not part of this exercise". Use `useNotPart()`.
- Every thing that can be used on the practice PC has a `data-t` name. Tasks and tests find it by that name.
- Match real Windows 11. Do not draw from memory: use the pictures in `reference/` or Microsoft Support, and write the source in `docs/ACCURACY.md`. Facts that can change go into `docs/SOURCES.md` with a date.
- No logos, fonts or sign-in pages of real companies. Nothing typed into a password field is stored or sent.
- Prices, names, dates come from `packages/content/src/company.ts`.
- Course pages: square corners, ruled lines, one yellow thing per screen. No gradients, glows, emoji, pills or fade-in.
- No `any`, no dead code, no TODO. Small commits with plain messages and no attribution lines. Work on `main`.
