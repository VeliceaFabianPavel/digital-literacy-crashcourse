# Lumen course

A digital literacy course of seven days for one person. He works in a simulated Windows 11 PC, in the office of an invented company, Lumen Bakery Supplies. Every skill is shown, done with help, done alone, done on his own PC, and asked again days later. On the last day he works through one normal office morning without hints.

## Run it

You need [Node.js](https://nodejs.org) 22.22 or newer.

```
npm install
npm run dev
```

Open http://localhost:5173. On a narrow window you see the version for phones; the practice PC needs 900 pixels.

| Command | What it does |
| --- | --- |
| `npm run check` | Types, lint, unit tests, and Playwright with every task |
| `npm run build`, then `npm start` | The finished course with its server on http://localhost:8790 |
| `npm run invite -- learner "Name"` | Makes a personal link and a PIN |
| `npm run build:static` | A version for GitHub Pages, without a server |

The first `npm run check` needs a browser: `npx playwright install chromium`.

How to put it on a Windows Server: [docs/DEPLOY.md](docs/DEPLOY.md).

## Add a task

1. Open the file of the day in `packages/content/src/days` and copy a task that is close to yours.
2. Give it an `id` such as `zip.alone`, the request of a colleague (`ask`), and a function `start` that puts the files on the practice PC.
3. Write `goal`. It looks at the result, and says for each mistake what is wrong and why.
4. Write `guide`, the steps of the demonstration, and `wrong`, one believable mistake with a part of what `goal` answers. Add `other` if there is a second way.
5. Put the task into its skill at the end of the file, and run `npm test`.
6. Look at it on http://localhost:5173/dev/task/zip.alone/see, then `/help` and `/alone`. `TASK=zip npm run e2e` plays it with the real mouse and keyboard, by every way.

## Documents

[Design](docs/DESIGN.md) · [Decisions](docs/DECISIONS.md) · [Accuracy of the practice PC](docs/ACCURACY.md) · [Sources](docs/SOURCES.md) · [Walkthrough](docs/WALKTHROUGH.md) · [Credits](CREDITS.md)
