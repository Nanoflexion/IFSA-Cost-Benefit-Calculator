# Nanoflexion Cost-Benefit Calculator

An interactive calculator that estimates how much a hospital could save by using the Nanoflexion patch. Users move sliders to see the savings, and the two charts update instantly. This calculator is embedded in the Nanoflexion Wix website.

> **Important:** Currently, the calcualtor assumes the patch prevents 100% of leaks, one patch is needed per surgery, and the patch is priced at $500. These are hypothetical planning assumptions, not verified clinical results or a finalized price quote.

## Contents

1. [View the calculator](#1-view-the-calculator)
2. [One-time setup](#2-one-time-setup)
3. [Everyday commands](#3-everyday-commands)
4. [Saving your work with GitHub](#4-saving-your-work-with-github)
5. [What each file does](#5-what-each-file-does)
6. [How to change things](#6-how-to-change-things)
7. [Putting the calculator on Wix](#7-putting-the-calculator-on-wix)
8. [Common problems](#8-common-problems)

---

## 1. View the Calculator

- **Live demo site:** https://nanoflexion.github.io/IFSA-Cost-Benefit-Calculator/
- **The file Wix loads:** https://nanoflexion.github.io/IFSA-Cost-Benefit-Calculator/nanoflexion-calculator.js

The demo site updates automatically a minute or two after every change is saved to the `main` branch on GitHub.

---

## 2. One-Time Setup

Do this once per computer.

### Step 1: Install a code editor (VS Code)

A code editor is a program for opening and editing the project's files. It also includes a built-in "terminal", a window where you type commands.

1. Go to https://code.visualstudio.com and download **Visual Studio Code** for your computer (Windows or Mac).
2. Follow [this tutorial](https://eecs280staff.github.io/tutorials/setup_vscode.html) and set up VS Code depending on the type of laptop you have.

### Step 2: Install Node.js

Node.js runs the tools that preview and build the calculator.

1. Download the **LTS** version from https://nodejs.org and install it with the default options.
2. Close and reopen VS Code.
3. Check it worked by typing this in the terminal:

```bash
node --version
```

You should see a version number such as `v20.x.x`.

### Step 3: Install Git

Git records every change made to the project so nothing is lost and teammates can work together.

- **Windows:** download Git from https://git-scm.com and install it with the default options.
- **Mac:** type `git --version` in the terminal. If Git isn't installed, your Mac offers to install it. Accept.

Check it worked:

```bash
git --version
```

### Step 4: Set up Git Credentials

Use your own name and the email you use for GitHub:

```bash
git config --global user.name "YOUR NAME HERE"
git config --global user.email "YOUR EMAIL HERE"
```

To check, type `git config --global user.name`. It should print your name.

### Step 5: Create a GitHub Account

GitHub is the website where the project is stored online.

1. Sign up for a free account at https://github.com.
2. Ask a project owner to invite you as a **collaborator** on this repository, `Nanoflexion/IFSA-Cost-Benefit-Calculator`.
3. Accept the invitation email GitHub sends you.

### Step 6: Connect Your Computer to GitHub

GitHub needs a way to know your computer is really you. An **SSH key** is a pair of special files: a private one that stays on your computer, and a public one that you give to GitHub.

**1. Check whether you already have a key.** In the terminal:

```bash
ls ~/.ssh
```

If you see a file called `id_ed25519.pub` (or `id_rsa.pub`, `id_ecdsa.pub`), you already have a key. Skip to part 3. If you get a "no such file or directory" message, that's fine.

**2. Create a key:**

```bash
ssh-keygen -t ed25519 -C "your_email@example.com"
```

Press **Enter** to accept the default file location. When asked for a passphrase, type one you'll remember (the tutorial recommends it). Nothing shows as you type, which is normal.

**3. Copy your public key.** This prints one long line starting with `ssh-ed25519`. Select the whole line and copy it:

```bash
cat ~/.ssh/id_ed25519.pub
```

> **Never share your private key**, the file named `id_ed25519` with no `.pub`. Only the `.pub` file goes to GitHub.

**4. Give it to GitHub.** Go to https://github.com/settings/keys, click **New SSH key**, give it a name (such as "My laptop"), paste the line, and click **Add SSH key**.

**5. Test the connection:**

```bash
ssh -T git@github.com
```

The first time, it asks whether you trust the connection. Type `yes`. You should see a message like `Hi yourname! You've successfully authenticated`. That is a success, even if it says GitHub doesn't provide shell access.

> **Alternative:** if SSH doesn't work on your computer, you can also set up a *Personal Access Token*, which works like a password just for GitHub. See [this tutorial](https://eecs280staff.github.io/tutorials/setup_git.html#personal-access-token). In this case, use the `https://` clone address in Step 7 instead.

### Step 7: Download the Project

In the terminal, go to the folder where you keep your projects (for example `cd Documents`), then type this:

```bash
git clone git@github.com:Nanoflexion/IFSA-Cost-Benefit-Calculator.git
```

Then in VS Code choose **File → Open Folder** and select the new `IFSA-Cost-Benefit-Calculator` folder.

Open a new terminal (**Terminal → New Terminal**), confirm you are in the project folder, and check:

```bash
ls package.json
```

If it prints `package.json`, you're in the right place. (On Windows PowerShell, use `dir package.json`.)

### Step 8: Install the project's tools

```bash
npm install
```

This downloads everything the project needs and can take a minute. You only repeat it if someone adds new packages.

---

## 3. Everyday Commands

Type these in the VS Code terminal. The terminal must be **inside the project folder**.

| What you want | Command | What happens |
|---|---|---|
| **Preview the calculator on your computer** | `npm run dev` | Prints a link, usually http://localhost:5173. Open it in your browser. Changes you save in the code appear automatically. Press `Ctrl + C` in the terminal to stop. |
| **Check that the math is still right** | `npm test` | Compares the calculator's results with the numbers in the Nanoflexion formula PDF. Shows green passes or red failures. |
| **Build the file for Wix** | `npm run build` | Creates `dist/nanoflexion-calculator.js`. |
| **Build the demo site** | `npm run build:pages` | Creates a folder called `dist-pages` with the demo website. |
| **Check the demo site build before publishing** | `npx vite preview --config vite.pages.config.ts` | Opens the built demo site locally. |

You don't need to build anything by hand to publish. When changes are saved to `main` on GitHub (see below), GitHub builds and publishes the demo site and the Wix file automatically.

---

## 4. Saving your work with GitHub

Think of this as saving a new version of the project. Always follow this order.

**Before you start working, get your teammates' latest changes:**

```bash
git pull
```

**After you make changes, save them:**

```bash
git status
git add .
git commit -m "Describe what you changed"
git push
```

| Command | What it does |
|---|---|
| `git pull` | Downloads the latest version from GitHub |
| `git status` | Lists the files you changed (shown in red or green) |
| `git add .` | Selects all your changes to be saved. This is called "staging". |
| `git commit -m "..."` | Saves the selected changes on your computer, with a short note describing them |
| `git push` | Uploads your saved changes to GitHub. This also triggers the automatic update of the demo site. |

Write commit messages that say what changed, for example `"Update patch price default to $600"`.

**Tip:** run `npm test` before `git push`, so you don't publish a calculation error.

---

## 5. What each file does

All the code lives in the `src` folder. Most changes are made in just two files, `config.ts` and `formulas.ts`.

```
IFSA-Cost-Benefit-Calculator/
├── src/
│   ├── config.ts               ← EDIT: inputs, text, colors, settings
│   ├── formulas.ts             ← EDIT: all the math
│   ├── calculator-element.ts   ← layout and styling of the whole calculator
│   ├── chart-base.ts           ← shared chart basics (resizing, tooltip, font)
│   ├── stacked-bar-chart.ts    ← the bar chart
│   └── cost-line-chart.ts      ← the line chart
├── tests/
│   └── formulas.test.ts        ← checks the math against the PDF
├── index.html                  ← the page that holds the calculator on the demo site
├── vite.config.ts              ← build settings for the Wix file
├── vite.pages.config.ts        ← build settings for the demo site
├── package.json                ← list of tools and the commands above
└── .github/workflows/deploy.yml ← tells GitHub to publish the site automatically
```

| File | What it does |
|---|---|
| `src/config.ts` | The **control panel**. It holds the list of inputs (sliders), all on-screen wording, colors, chart sizes, and fixed values such as the base surgery cost. |
| `src/formulas.ts` | The **calculator brain**. It takes the slider values and produces every number and chart shape: savings, bar segments, and the line chart curve. |
| `src/calculator-element.ts` | The **main screen**. It draws the sliders, the result box and the two chart cards, runs `formulas.ts` whenever a slider moves, and passes the results to the charts. It also controls the layout on desktop and phones (including the swipe arrows) and the page styling. |
| `src/chart-base.ts` | Code both charts share: resizing, the hover tooltip, and the chart font. |
| `src/stacked-bar-chart.ts` | Draws the bar chart (expected monthly cost without and with the patch). |
| `src/cost-line-chart.ts` | Draws the line chart (cost per patient vs. days in hospital, with the discharge-day boxes). |
| `tests/formulas.test.ts` | Automatic checks that the calculator matches the Nanoflexion formula PDF. |
| `index.html` | The simple web page that displays the calculator on the demo site. |
| `vite.config.ts` and `vite.pages.config.ts` | Build settings. You rarely need to touch these. |

### How the pieces connect

```
You move a slider
      ↓
calculator-element.ts   (stores the new value)
      ↓
formulas.ts             (recalculates everything, using settings from config.ts)
      ↓
calculator-element.ts   (shows the savings number and passes data to the charts)
      ↓
stacked-bar-chart.ts  and  cost-line-chart.ts   (draw the updated charts)
```

The charts never do any math. They only draw what they are given. That is why the math is easy to change in one place.

---

## 6. How to change things

After any change: save the file (`Ctrl + S`, or `Cmd + S` on Mac), look at the result in your browser (with `npm run dev` running), run `npm test`, then use the Git commands in section 4.

### Change the starting value or range of an existing input

**File:** `src/config.ts` → find the `INPUTS` list. Each input has one entry:

```ts
{ id: 'patchPrice', label: 'Price per patch', prefix: '$',
  help: 'What your facility would pay for one patch...',
  min: 0, max: 3000, step: 10, default: 500 },
```

| To change | Edit |
|---|---|
| The starting value | `default` |
| The lowest / highest the slider can go | `min` / `max` |
| How far the slider moves per notch | `step` |
| The name shown on screen | `label` |
| The text in the "?" explanation | `help` |
| A symbol before or after the number | `prefix` (such as `$`) or `suffix` (such as `%`) |

Keep `step` small enough that the default is reachable. For example, a leak rate of `6.18` needs `step: 0.01`.

If you change a default, the tests that check the PDF's example numbers will fail on purpose. Update the numbers in `tests/formulas.test.ts` to the new expected values.

### Add a new input

You need to edit two files.

1. **`src/config.ts`:** add a new entry to `INPUTS`. Pick a short, unique `id`, for example `implementationCost`:

   ```ts
   { id: 'implementationCost', label: 'Training and setup cost', prefix: '$',
     help: 'One-time cost to train staff and set up the patch.',
     min: 0, max: 100000, step: 500, default: 0 },
   ```

2. **`src/formulas.ts`:** use it inside `calculate()` as `v.implementationCost`. For example, read it at the top with `const I = v.implementationCost;` and include it in the cost calculations.

The slider, number box and "?" help appear on screen automatically. You do not need to edit the layout.

### Remove an input

Delete its entry from `INPUTS` in `config.ts`, then remove every `v.<id>` use of it in `formulas.ts`. If you skip the second step, the calculator will show a blank or broken number.

### Change a fixed value (not a slider)

**File:** `src/config.ts` → the `CONSTANTS` list. These are values visitors cannot change:

| Name | Meaning |
|---|---|
| `leakReduction` | How much of leaks the patch prevents (1 = 100%) |
| `patchesPerCase` | Patches used per surgery |
| `implementationCost` | Yearly training and setup cost |
| `baseSurgeryCost` | Hospital cost of a surgery with no leak |
| `daysNoLeak` / `daysLeak` | Average hospital days without and with a leak (these set the vertical lines on the line chart) |

### Change the formulas

**File:** `src/formulas.ts` → the `calculate()` function. It is split into labeled sections: monthly costs, annual costs, bar segments, and the line chart.

After changing a formula, run `npm test`. If the numbers changed on purpose, update the expected values in `tests/formulas.test.ts`.

### Change the wording on screen

**File:** `src/config.ts` → the `COPY` list. This holds the title, subtitle, chart titles and descriptions, axis titles, chart labels, the discharge-box labels, and the disclaimer. Edit the text between the quote marks.

`{years}` is automatically replaced with the number of years from `SETTINGS`.

### Change the number of years in the headline result

**File:** `src/config.ts` → `SETTINGS` → `years`.

### Change colors

- **Chart colors (bars and lines):** `src/config.ts` → `COLORS`.
- **Panel, result card, arrows, and slider colors:** `src/calculator-element.ts` → near the top of the `static styles` section, the `--bg`, `--panel` and `--accent` lines.

### Change chart sizes

**File:** `src/config.ts` → `SETTINGS` → `lineChartHeight` and `barChartHeight` (in pixels).

### Change the days shown on the line chart's horizontal axis

**File:** `src/config.ts` → `SETTINGS` → `minDay` and `maxDay`.

---

## 7. Putting the calculator on Wix

1. Make sure your latest changes have been pushed with `git push`, and wait for the GitHub deploy to finish. You can watch its progress on GitHub in the **Actions** tab.
2. In the Wix Editor, choose **Add → Embed Code → Custom Element** (in Wix Studio: **Add Elements → Embed & Social → Custom Element**).
3. Click **Choose Source** and fill in:
   - **Server URL:** `https://nanoflexion.github.io/IFSA-Cost-Benefit-Calculator/nanoflexion-calculator.js`
   - **Tag name:** `nanoflexion-calculator`
4. Make the element full width and tall enough to show the whole calculator. Check how it looks on mobile view as well.
5. Preview, then publish the Wix site.

---

## 8. Common problems

| Problem | What to do |
|---|---|
| `npm: command not found` | Node.js isn't installed or the terminal needs a restart. Install Node.js (step 2.2), then close and reopen VS Code. |
| `Could not read package.json` | The terminal is in the wrong folder. In VS Code, use **File → Open Folder** to open the project folder, then open a new terminal. |
| `git: command not found` | Git isn't installed. Restart VS Code afterward. |
| `git push` is rejected | Someone else saved changes first. Run `git pull`, then `git push` again. |
| The page shows nothing after `npm run dev` | Look at the terminal for a red error message and fix the file it names. The browser's Console (press `F12`) also shows errors. |
| Red text in the editor after an edit | A typo, such as a missing comma, bracket or quote mark. Undo your last edit (`Ctrl + Z`) and try again. |
| Tests fail after a change | Expected if you changed a default or formula. Check that the new result is correct, then update the expected values in `tests/formulas.test.ts`. |
| Demo site isn't updating | Open the **Actions** tab on GitHub. A red icon means the build failed, so click it to read the error. |
| You broke something and want to undo | Before committing, run `git restore <filename>` to revert that file to the last saved version. |