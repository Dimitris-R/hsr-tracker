# Pity Planner: an HSR pull tracker

A fan-made website for **Honkai: Star Rail** players to:

- **Track your stash:** Stellar Jade, Star Rail Special Passes and Star Rail Passes, with your total Warps worked out for you.
- **Track pity** on the Character, Light Cone and Standard banners, including whether your next 5★ is guaranteed (50/50 and 75/25) and your progress to the free standard selector at 300 Warps.
- **Plan ahead:** add an upcoming banner and a date, and the planner estimates how many Warps you will have by then and your chance of getting it.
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

---

## How the project is organised

```
hsr-tracker/
├─ index.html              The single HTML page. React fills it in.
├─ public/                 Files copied as-is (the little star favicon).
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
│  │  └─ Settings.jsx      "Data" page: backup, restore, reset.
│  └─ lib/
│     ├─ rules.js          Game numbers (pity, rates, income). Edit here if the game changes.
│     ├─ store.jsx         Saves and loads your data in the browser.
│     └─ planner.js        Maths for the planner.
└─ package.json            Project name, commands, and the packages it uses.
```

**Tools used:** [React](https://react.dev) for the pages, [Vite](https://vite.dev) to run and build them, and [Tailwind CSS](https://tailwindcss.com) for styling. Tailwind styles are the short class names like `rounded-xl` or `text-gold` you see in the `.jsx` files.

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
- Income defaults (60 jade daily, 225 weekly from the Universe modes, endgame and event jade per patch, 5 Special Passes a month from the shop) are rough free-to-play estimates and can be changed on the Planner page.

All of these live in `src/lib/rules.js`.

---

## Putting it online later (free)

Because there is no server, the built `dist` folder can be hosted for free:

- **Vercel:** sign in with GitHub, import this repository, and click Deploy. It detects Vite by itself.
- **GitHub Pages:** the project is already set up with relative paths (`base: './'` in `vite.config.js`), so the `dist` folder works from any address. A GitHub Actions workflow can build and publish it automatically.

---

## Ideas for next steps

- Show a timeline of upcoming banners and spend Warps across several plans in order.
- Import Warp history from the game.
- Charts of jade over time.
- Light / dark theme switch.
