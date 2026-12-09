# Pity Planner: an HSR pull tracker

A fan-made website for **Honkai: Star Rail** players to:

- **Track your stash:** Stellar Jade, Special Passes and Standard Warps (Star Rail Passes), with your total Warps worked out for you.
- **Track pity** on the Character, Light Cone and Standard banners, including whether your next 5★ is guaranteed (50/50 and 75/25) and your progress to the free standard selector at 300 Warps.
- **Plan ahead:** add an upcoming banner and a date, and the planner estimates how many Warps you will have by then and your chance of getting it.
- **Import your Warp history** straight from the game (Windows), so pity, 50/50 guarantee and 5★ history fill in automatically.
- **Back up your data** to a file and restore it on another device.

Everything is saved in your browser (localStorage). There is no account and no server.

> Fan project. Not affiliated with or endorsed by HoYoverse. No official game art or logos are used.

---

## Run it on your computer (Windows + VS Code)

You need **Node.js** (version 20 or newer) and **Git**. To check, open a terminal and type `node -v`.

1. Open the project folder in VS Code (**File → Open Folder…** and pick `hsr-tracker`).
2. Open the built-in terminal: **Terminal → New Terminal** (or press <kbd>Ctrl</kbd> + <kbd>`</kbd>).
3. Install the packages the project needs. You only do this the first time, or when `package.json` changes:

   ```bash
   npm install
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

5. The terminal prints a link like `http://localhost:5173/`. Hold <kbd>Ctrl</kbd> and click it to open the site.

While `npm run dev` is running, every time you save a file the browser updates by itself. To stop the server, click in the terminal and press <kbd>Ctrl</kbd> + <kbd>C</kbd>.

### Other commands

| Command           | What it does                                                        |
| ----------------- | ------------------------------------------------------------------- |
| `npm run dev`     | Runs the site locally while you work on it.                          |
| `npm run build`   | Makes the final website files in the `dist` folder, ready to host.   |
| `npm run preview` | Opens the built `dist` version so you can check it before deploying. |
| `npm test`        | Runs the automated checks for Warp import (in the `tests` folder).   |

---

## How the project is organised

```
hsr-tracker/
├─ index.html              The single HTML page. React fills it in.
├─ api/
│  └─ warp-log.js          Tiny relay to HoYoverse used by Warp import.
├─ public/                 Files copied as-is (favicon, get-warp-link.ps1 script).
├─ src/
│  ├─ main.jsx             Starting point. Loads the app and the styles.
│  ├─ App.jsx              Picks which page to show.
│  ├─ navigation.js        The list of pages in the menu.
│  ├─ index.css            Colours, fonts, the starfield and shared styles.
│  ├─ components/
│  │  ├─ Layout.jsx        Top bar, phone bottom menu and footer.
│  │  └─ ui.jsx            Small reusable pieces: number box, toggle, bars, icons.
│  ├─ pages/
│  │  ├─ Overview.jsx      Home page summary.
│  │  ├─ Resources.jsx     "Stash" page: jade and passes.
│  │  ├─ Pity.jsx          Pity counters and 5★ history.
│  │  ├─ Planner.jsx       Banner planner and income settings.
│  │  ├─ Import.jsx        Warp history import and its step-by-step guide.
│  │  └─ Settings.jsx      "Data" page: backup, restore, reset.
│  └─ lib/
│     ├─ rules.js          Game numbers (pity, rates, income). Edit here if the game changes.
│     ├─ store.jsx         Saves and loads your data in the browser.
│     ├─ planner.js        Maths for the planner.
│     └─ importer.js       Reads your Warp link and works out pity from your history.
└─ package.json            Project name, commands, and the packages it uses.
```

**Tools used:** [React](https://react.dev) for the pages, [Vite](https://vite.dev) to run and build them, and [Tailwind CSS](https://tailwindcss.com) for styling. Tailwind styles are the short class names like `rounded-xl` or `text-jade` you see in the `.jsx` files.

---

## Game rules used

| Banner                | Hard pity | Soft pity (about) | Featured chance |
| --------------------- | --------- | ----------------- | --------------- |
| Character Event Warp  | 90        | 74                | 50/50, then guaranteed |
| Light Cone Event Warp | 80        | 66                | 75/25, then guaranteed |
| Stellar Warp          | 90        | 74                | none; free selector at 300 Warps |

- 1 Warp = 160 Stellar Jade = 1 pass. Every 10 Warps guarantees a 4★.
- Pity and the guarantee carry over to the next banner of the same type.
- Soft pity rates are community estimates. They only affect the "chance" percentage in the planner, not the "100% safe" number.
- The upcoming banner list in the Planner lives in `src/data/banners.js`. Edit it when a new character is revealed or a version's banners are announced (each field is explained at the top of the file). Ended banners hide themselves. Entries marked `revealed` have estimated dates until the official announcement.
- Income defaults (60 jade daily, 225 weekly from the Universe modes, 2,700 endgame + 600 maintenance + ~4,000 event jade and 10 Special Passes per patch, 5 Special Passes a month from the shop) are free-to-play estimates cross-checked against several patch breakdowns in December 2026 (sources listed in `src/lib/rules.js`). They can be changed, or reset to these values, on the Planner page.

All of these live in `src/lib/rules.js`.

---

## Importing your Warp history (user guide)

The game doesn't let other sites look up pulls by UID. Instead, when you open your Warp history in game, it saves a temporary private link on your PC. Pity Planner reads your history through that link.

1. **Open your history in the game.** Start Honkai: Star Rail on your Windows PC, open **Warp**, click **View Details** and wait for the list to load.
2. **Get the link.** On the site's **Import** page, click **Copy command**. Press the Windows key, type `PowerShell`, press Enter, paste the command (right-click) and press Enter. You'll see "Warp link copied to your clipboard!"
3. **Import.** Back on the Import page, paste the link (Ctrl + V) and click **Import my Warps**. Check the summary and click **Save to my tracker**.

Good to know:

- The link works like a temporary password for your Warp history. Don't share it. The site never saves it.
- Links expire after about a day. Repeat the steps to get a new one.
- HoYoverse only keeps about 6 months of history. Import every few months; 5★ you imported before stay saved.
- Importing again is safe. The site remembers the newest Warp it has counted, so pulls that appear in two imports are never counted twice.
- The script ([public/get-warp-link.ps1](public/get-warp-link.ps1)) only reads the game's log and web cache to find the link and copies it to your clipboard.

### How it works (for developers)

```
Browser ──POST /api/warp-log──▶ api/warp-log.js ──▶ HoYoverse warp log API
```

Browsers block websites from calling HoYoverse directly (CORS), so a tiny relay in `api/warp-log.js` makes each call. It only talks to HoYoverse's two warp log servers, takes the authkey in the request body (so it never shows up in web logs), and never stores or prints it.

- With `npm run dev` the relay runs automatically inside Vite (see `vite.config.js`).
- On **Vercel**, any file in the `api` folder becomes a serverless function automatically.
- **GitHub Pages can't run the relay**, so use Vercel if you want import to work online.

The import logic lives in `src/lib/importer.js`. Wins and losses are worked out per banner (`gacha_id`): a 5★ that isn't in the lose pool, or one pulled while guaranteed, marks that banner's featured unit. The lose pool list (`LOSS_POOL` in `src/lib/rules.js`) is the fallback; add names there when the game adds more. Labels can also be fixed by clicking Won/Lost on the Pity page.

---

## Putting it online later (free)

Because there is no server, the built `dist` folder can be hosted for free:

- **Vercel (recommended):** go to vercel.com and sign up with your GitHub account (free "Hobby" plan). Click **Add New → Project**, pick `hsr-tracker` and click **Deploy**. It detects Vite and the `api` folder by itself. Every time you merge to `main`, Vercel updates the site.
- **GitHub Pages:** works for everything except Warp import. The project is already set up with relative paths (`base: './'` in `vite.config.js`), so the `dist` folder works from any address. A GitHub Actions workflow can build and publish it automatically.

---

## Ideas for next steps

- Show a timeline of upcoming banners and spend Warps across several plans in order.
- Charts of jade over time.
- Light / dark theme switch.
