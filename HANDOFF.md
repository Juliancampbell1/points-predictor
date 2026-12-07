# Points Predictor version 2: build plan

Version 1 (`index.html`) works but uses stats typed in by hand: Jalen Brunson and Luka Dončić as of Dec 2, 2026, plus a custom-player box. Version 2 makes the data real and fresh. Do the steps in order, and stop after each one so Dijon can try it (see "How to work with Dijon" in `CLAUDE.md`).

## Step 0: Install the Taste Skill

```
npx skills add https://github.com/Leonxlnx/taste-skill --skill "design-taste-frontend"
```

It needs Node 22+. If the install fails, tell Dijon and carry on.

## Step 1: Pick the data source (ask Dijon first)

Research two or three NBA stats sources and show Dijon a short comparison: cost, whether the terms allow automated use, whether it needs an API key, and whether it has season averages, game logs and box scores. Some big stats sites forbid scraping, so leave those out. Recommend one, and wait for his pick before writing code.

**Decided (Dec 6, 2026):**
- **Stats: Highlightly NBA API, free Basic plan** (`https://nba.highlightly.net`, header `x-rapidapi-key`). $0, 100 requests a day, no card.
  - `GET /matches?league=NBA&date=YYYY-MM-DD` gives each game's id, date, state (use `Finished`), home team and away team. `GET /box-score/{matchId}` gives each player's stats as name/value pairs ("Total Minutes Played", "Total Points Scored", "Total Field Goals" = attempts, "Total Free Throws" = attempts, "Total Turnovers", and more).
  - Terms 6.1 allow storing the data and displaying it on your own website. No attribution required. Don't resell it or run a mirror of their API.
  - The API key goes in the repository secret `HIGHLIGHTLY_API_KEY`. Never put it in the repo or the page.
  - To check in the first test: free-tier responses say "Some results might be hidden with FREE tier", so make sure every NBA game for a date comes back, and that the 2026-27 season is covered.
  - A night is about 16 requests. Backfilling the season so far (about 330 games) takes about 4 nights at 100 a day; spread it out and stay under the quota.
- **Backup stats source:** the Kaggle dataset `eoinamoore/historical-nba-data-and-player-box-scores` (CC0, nightly, built from NBA.com numbers). Reliability depends on one volunteer, and NBA.com's terms make it a gray area. Use it only if Highlightly fails or for a one-time backfill, and keep the download in one swappable module.
- **Injuries (Dec 6, 2026): a tappable link to the team's ESPN injury page** under "Teammate out" (`injuryLink()` in index.html). Dijon reads it and sets the dials himself. No automatic injury data: CBS Sports and Basketball-Reference terms forbid automated downloads, BALLDONTLIE has injuries but costs $9.99/month (Dijon said no), and Sleeper needs written approval. Earlier notes: Sleeper's terms (General Terms of Use, section 11) forbid automated access without Sleeper's written approval. Its API docs approve the documented read-only API, but they say only NFL is supported, so pulling NBA injuries (`/v1/players/nba`) is a gray area. Sleeper's stats endpoints on `api.sleeper.com` aren't documented at all, so don't use them. Options: Dijon sets injury factors himself, or he emails Sleeper for permission.
- **Ruled out:** NBA.com, ESPN, Basketball-Reference, StatMuse, theScore, Google search results, Apify scrapers of those sites, and Yahoo Fantasy (needs an application and approval). Their terms forbid automated collection, or they don't fit.

## Step 2: Nightly data pipeline

- A Node script in `scripts/` pulls the data and writes JSON files to `data/`:
  - `players.json`: every active player, with team, season averages (games, minutes, points, FGA, FTA, turnovers, rebounds, assists, steals, blocks) and the last 10 game logs (date, opponent, home or away, minutes, points, FGA, FTA, turnovers).
  - `updated.json`: when the data was last pulled.
- A GitHub Action runs it every night (pick a time after West Coast games end, about 4 AM Central), commits any changed JSON, and pushes. It can also be run by hand from the Actions tab.
- The API key, if one is needed, lives in a repository secret. Walk Dijon through adding it.
- This runs on GitHub's computers, so it doesn't use any of Dijon's Claude usage.

## Step 3: Player lookup

- Data is in `data/players.json` (built in Step 2). Names come without accents ("Luka Doncic"), so make the search ignore accents and case, so "Dončić" and "doncic" both find him.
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
- **Decided (Dec 6, 2026): both, side by side.** Each row shows games within ±band of his season average and games at or above it, ranked by the first, then the smaller spread. The band is a number box on the page (default ±4, saved in the browser). Minimums: 8 games, 20 minutes and 10 points a game (Dijon added the points minimum so low scorers don't look steady by default).
- ~~Check this definition with Dijon before building.~~ He might mean landing near his average, meeting or beating it, or, once Step 5 exists, landing near Dijon's own calls. Make the ±4 band easy to change.

## Step 5: Call log, graded against box scores

- A "Save this call" button stores the player, game date, opponent, chosen factors, predicted points and range.
- The nightly job also writes recent final box scores to `data/results.json`. The page grades each saved call when the result arrives: actual points, the miss (actual minus predicted), and whether it landed inside the range.
- A "How my calls are doing" view shows:
  - Average miss and the share of calls inside the range.
  - **Which factors he misjudges:** group the misses by each factor he picked (for example, "When you pick Teammate out: Second scorer, you're 3.1 points low on average"). This is the main point of the log, because it tells him which dials to tune.
- Start with localStorage plus Export and Import buttons (a JSON file), so his calls don't get lost. Ask Dijon whether he wants them synced between phone and laptop later. He already uses Supabase for another app, which could do it.
- **Decided (Dec 6, 2026): no sync for now.** Export and Import are enough. Calls stay in each browser's localStorage (`pp.calls`).

## Not in Claude Code

Dijon is finishing a hand-worked walkthrough of the math (Deni Avdija) in chat. That's learning, not building, so it stays there.

## After Step 5: three-step calls (Dec 6, 2026)

Dijon's workflow, built into the predictor: (1) casual read from the matchup and last 5 games, model hidden, he types a number; (2) matchup dials only (`MATCHUP` in index.html), the tool suggests a number he keeps or changes; (3) every dial, the full true-shooting call. Saved calls carry `read`, `pick`, `match` (the tool's matchup number) and `pred`; the call log grades all three side by side.

**Built (Dec 6, 2026):** "Why it missed" (`explain()` and `renderWhy()` in index.html; calls now also save `exp` = expected minutes, tickets, points per ticket and turnovers). After grading, split each miss into minutes, volume (tickets) and efficiency (points per ticket), and name the cause: blowout (fewer minutes, 20+ point margin), left early (far fewer minutes in a close game; say "check if he got hurt"), stopped shooting (fewer tickets per minute), cold shooting or tough defence (points per ticket down), turnovers, or a hot night. Needs `results.json` to also store FGA, FTA, turnovers and the final score. Then count which kind of miss happens most.

## Rolling 30-day window (Dec 6, 2026)

Dijon only needs recent games. `WINDOW_DAYS` (30) in `scripts/fetch-data.mjs` limits what is fetched and what counts: the `season` block in `players.json` is really the last 30 days, and the page labels it "Last 30 days". Change the one number to widen it.

## Team rankings (Dec 6, 2026)

`data/teams.json` holds team totals per game (`TEAM_COLS` in fetch-data.mjs). The page (`teamStats()`, `renderRanks()`) ranks offence and defence per 100 possessions for this week or the last 30 days. Possessions = FGA + 0.44 FTA + TOV − 0.24 × missed FG (estimated offensive rebounds, since the box score only has total rebounds), averaged over both teams. Grades: Elite/Weak at ±0.75 standard deviations from the league average. Built: `suggestDials()` uses the luck-adjusted 30-day defence grade, both teams' pace, the schedule (back-to-back) and the chosen game (venue) to pre-set the step 2 dials once per player and game.

## Parked for later: a basketball explainer (start only when the predictor is done)

**When:** after Dijon says the predictor is finished, meaning no more features and only daily use and beta testing. Don't start it before then.

**The idea (Dijon, Dec 6, 2026):** something that makes basketball easy to understand. Not the predictor itself, but what goes into a game and why a player is doing well, framed around **opportunity**: what chances a player gets given the circumstances (minutes, role, who's out, pace, the defence, the score), and what he does with them.

**Format idea (Dijon, Dec 6, 2026):** like the Avatar Extras episodes, where pop-ups appeared during a scene explaining what went into it. Here: pop-up notes on a real game or player line (minutes, who was out, the defence, the score) explaining what created his opportunities and what he did with them.

**Plan when it starts:** use the learn skill to shape it as teaching material, and /deep-research for the content. The research report saved locally at `reports/NBA player points projection inputs.md` (and the offence follow-up) is the starting material.

## Tabled: a scheduled morning check (Dijon, Dec 6, 2026)

**When:** not yet. Dijon will say when to set it up as a scheduled task.

**What it would check each morning, after the nightly run (about 5 AM Eastern):**
- The nightly update ran: `data/updated.json` is from today, and the GitHub Actions "Nightly data" run passed.
- Last night's saved calls got graded, with a "Why it missed" cause.
- The schedule loaded, so the game picker lists his upcoming games and Venue gets suggested.
- How the 30-day backfill is going (`gamesStillToFetch`; it should reach 0 around Dec 8).
- A reminder to make the day's calls with the three steps, and to export when the backup reminder asks.

Calls live in Dijon's browser, so a scheduled task can't see his grades directly. It can check the data files and the Actions run, and remind him to look.
