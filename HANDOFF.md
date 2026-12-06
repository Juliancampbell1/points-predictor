# Points Predictor version 2: build plan

Version 1 (`index.html`) works but uses stats typed in by hand: Jalen Brunson and Luka Dončić as of Dec 2, 2026, plus a custom-player box. Version 2 makes the data real and fresh. Do the steps in order, and stop after each one so Dijon can try it (see "How to work with Dijon" in `CLAUDE.md`).

## Step 0: Install the Taste Skill

```
npx skills add https://github.com/Leonxlnx/taste-skill --skill "design-taste-frontend"
```

It needs Node 22+. If the install fails, tell Dijon and carry on.

## Step 1: Pick the data source (ask Dijon first)

Research two or three NBA stats sources and show Dijon a short comparison: cost, whether the terms allow automated use, whether it needs an API key, and whether it has season averages, game logs and box scores. Some big stats sites forbid scraping, so leave those out. Recommend one, and wait for his pick before writing code.

**Decided (Dec 5, 2026):**
- **Stats:** the Kaggle dataset "NBA Dataset: Box Scores and Stats (1947 - Today)" by Eoin A Moore (`eoinamoore/historical-nba-data-and-player-box-scores`). CC0, updated nightly, game-by-game player box scores. Download it with Kaggle's official API; the Kaggle username and key go in repository secrets. The numbers come from NBA.com, so credit NBA.com on the page.
  - Known risks: it's one volunteer's pipeline (the author reported nightly-upload trouble in Dec 2026, and whole-dataset downloads sometimes fail, so download single files). NBA.com's terms restrict "comprehensive, regularly updated" stats sites, which makes this a gray area for a personal, non-commercial tool.
  - Keep the download in one swappable module, so BALLDONTLIE All-Star ($9.99/mo, clear terms) can replace it.
- **Injuries:** Sleeper's free public API (`https://api.sleeper.app/v1/players/nba`, no key, non-commercial use allowed). Fields: `injury_status`, `injury_body_part`, `news_updated`. Pull once a day. NBA isn't officially documented by Sleeper, so it could change.
- **Ruled out:** NBA.com, ESPN, Basketball-Reference, StatMuse and theScore. Their terms forbid automated collection or comprehensive stats sites.

## Step 2: Nightly data pipeline

- A Node script in `scripts/` pulls the data and writes JSON files to `data/`:
  - `players.json`: every active player, with team, season averages (games, minutes, points, FGA, FTA, turnovers, rebounds, assists, steals, blocks) and the last 10 game logs (date, opponent, home or away, minutes, points, FGA, FTA, turnovers).
  - `updated.json`: when the data was last pulled.
- A GitHub Action runs it every night (pick a time after West Coast games end, about 4 AM Central), commits any changed JSON, and pushes. It can also be run by hand from the Actions tab.
- The API key, if one is needed, lives in a repository secret. Walk Dijon through adding it.
- This runs on GitHub's computers, so it doesn't use any of Dijon's Claude usage.

## Step 3: Player lookup

- Replace the hard-coded Brunson and Luka buttons with a search box: type part of any name, pick the player, and his season and last-5 numbers load into the predictor and the stats tables.
- Keep the custom-player option for entering numbers by hand.
- Show "Stats as of ..." from `updated.json`.
- Remember the last few players picked (localStorage, wrapped in try/catch) as quick chips.

## Step 4: Two player sections

Add both as sections on the page. Tapping a player in either one loads him into the predictor.

**Leaders this week**
- Over the last 7 days, the top 5 in each core stat: points, rebounds, assists, steals, blocks, plus true shooting % and tickets (Dijon's own lenses).
- Per-game averages, with a minimum of 2 games played that week. True shooting also needs at least 10 tickets per game, so a 2-for-2 night doesn't top the list.

**Consistent scorers**
- Players whose points keep landing near what's expected of them.
- Starting definition: over his last 10 games, the share of games where his points fell within ±4 of his season average. Rank by that hit rate, then break ties with the smaller spread. Minimum 8 games and 20 minutes per game.
- **Check this definition with Dijon before building.** He might mean landing near his average, meeting or beating it, or, once Step 5 exists, landing near Dijon's own calls. Make the ±4 band easy to change.

## Step 5: Call log, graded against box scores

- A "Save this call" button stores the player, game date, opponent, chosen factors, predicted points and range.
- The nightly job also writes recent final box scores to `data/results.json`. The page grades each saved call when the result arrives: actual points, the miss (actual minus predicted), and whether it landed inside the range.
- A "How my calls are doing" view shows:
  - Average miss and the share of calls inside the range.
  - **Which factors he misjudges:** group the misses by each factor he picked (for example, "When you pick Teammate out: Second scorer, you're 3.1 points low on average"). This is the main point of the log, because it tells him which dials to tune.
- Start with localStorage plus Export and Import buttons (a JSON file), so his calls don't get lost. Ask Dijon whether he wants them synced between phone and laptop later. He already uses Supabase for another app, which could do it.

## Not in Claude Code

Dijon is finishing a hand-worked walkthrough of the math (Deni Avdija) in chat. That's learning, not building, so it stays there.
