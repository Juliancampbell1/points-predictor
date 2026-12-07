# Changelog

## Version 1 (Dec 2, 2026)

- Moved here from a Claude chat artifact.
- Brunson and Luka loaded with season and last-5 stats (ESPN, as of Dec 2, 2026), plus a custom player.
- Ten factors push volume or efficiency. The bridge chart shows usual points, volume, efficiency and the call, with a likely range.
- Every factor's percentages can be tuned on the page.

## Version 2, Step 0 (Dec 5, 2026)

- Installed Leonxlnx's Taste Skill (design-taste-frontend 2.5.1) for design work. Its files stay on this computer; `skills-lock.json` records the exact version so it can be reinstalled.

## Version 2, Step 1 (Dec 6, 2026)

- Picked the data sources: Highlightly's free NBA API for stats, with the free Kaggle dataset as a backup. Injuries are still to be decided (Sleeper turned out to be a gray area). The details are in `HANDOFF.md`.

## Version 2, Step 2 (Dec 6, 2026)

- A nightly GitHub Action ("Nightly data", 4 AM Central, or run by hand from the Actions tab) pulls box scores from Highlightly and writes `data/players.json` (every player's season averages and last 10 games) and `data/updated.json`.
- The free plan allows 100 requests a day, so the season so far fills in over about 4 nights (all games by about Dec 10). After that, each night adds the newest games.

## Version 2, Step 3 (Dec 6, 2026)

- A "Find a player" search box replaces the Brunson and Luka buttons. Type part of a name or a team (accents and capitals don't matter), and his season and last-5 numbers load into the predictor and the tables.
- Your last 5 picks stay as quick buttons (saved in this browser). Custom player still works for typing in numbers by hand.
- A "Stats as of" line shows how fresh the data is, and says when earlier games are still filling in.

## Version 2, Step 4 (Dec 6, 2026)

- **Leaders this week:** the top 5 over the last 7 days in points, rebounds, assists, steals, blocks, true shooting (at least 10 tickets a game) and tickets. At least 2 games that week.
- **Consistent scorers:** over each player's last 10 games, how many landed within ±4 of his season average and how many met or beat it, plus his spread. At least 8 games and 20 minutes a game. The ±4 band can be changed on the page.
- Tap a player in either list to load him into the predictor.
- The game logs in `players.json` now include rebounds, assists, steals and blocks.
- Consistent scorers now requires 10+ points a game, so low scorers don't look steady just because they barely score.

## Version 2, Step 5 (Dec 6, 2026)

- "Save this call" under the prediction stores the player, game, the dials you picked, the call and the range. It offers his next games from the schedule, or "Another game…" for any date. Saving the same player and date again replaces the old call.
- The nightly job now also writes `data/results.json` (the last 30 days of final scores) and `data/schedule.json` (the next 14 days of games).
- "How my calls are doing" grades each call when its box score arrives: what he scored, the miss and whether it landed inside the range. It shows the average miss, whether you run high or low, and the share inside the range.
- "Which dials you misjudge" groups the misses by each dial you picked, so you can see which ones to tune.
- Calls are saved in this browser. Export my calls and Import calls move them to another device or keep a backup.

## Injury report link (Dec 6, 2026)

- Under "Teammate out", a link opens the player's team injury report on ESPN in a new tab. You read it yourself and set the dials; the page never downloads ESPN's data. (CBS Sports and Basketball-Reference were checked too: both forbid automatic downloads, and the free injury APIs need permission or payment.)

## Three-step calls (Dec 6, 2026)

- A call is now made in three steps. **1 Your read:** pick the game and see his last 5 games, with the model hidden, then type your prediction. **2 The matchup:** set the matchup dials (starting point, defence, pace, rest, blowout, venue); the tool suggests a matchup number that you keep or change as your pick. **3 True shooting:** the roster dials join in and the full tickets × points-per-ticket call appears, with all three numbers side by side.
- "Save all three" stores your read, your pick and the true-shooting call. "How my calls are doing" shows each step's average miss and marks whichever is closest so far.

## Why it missed (Dec 6, 2026)

- Every graded call now gets split the same way the call was built: **minutes** and **shots per minute** (volume), then **points per ticket** (efficiency). The biggest piece names the cause: Blowout, Left early (check if he got hurt), Extra minutes, Stopped shooting, Took over, Cold shooting or tough defence, Hot night, or Close call. Big turnover nights get flagged too.
- A summary counts which kind of miss happens most, with a tip on what to change. The call table shows the cause next to each miss.
- The nightly results file now also stores shots, free throws, turnovers and each game's final score.

## Last 30 days instead of the whole season (Dec 6, 2026)

- The nightly job now only fetches and counts games from the last 30 days, since calls are made day by day and week by week. The fill-in finishes in about 2 nights (around Dec 8) instead of 4 or 5, which leaves spare requests for later features.
- "Season" is now "Last 30 days" everywhere on the page: the starting point, the stats table, the last-5 chart and Consistent scorers. Older stored games stay in the file but don't count.

## Team rankings: defence and offence (Dec 6, 2026)

- New "Team rankings" section. Defence ranks teams by points allowed per 100 possessions; offence by points scored per 100. Switch between this week and the last 30 days, and tap any column to sort by it.
- Each team gets a grade (Elite, Average or Weak) by how far it sits from the league average, plus the "how": opponent true shooting allowed, turnovers forced, opponent 3P% (marked as mostly luck), pace, and points per game for comparison. The team of the player you picked is shaded.
- The nightly job now writes `data/teams.json`: each team's totals for every game in the last 30 days.

## Team rankings: matched columns and luck (Dec 6, 2026)

- Offence and defence now show the same stats from each side, following the Four Factors: eFG% (shot value), TS% (with free throws), turnovers as a share of possessions, free throws per shot, 3-point attempt share and 3P%, plus points per game and pace.
- New "Luck-adjusted" column on both sides, with how lucky or unlucky each team has been. Defence: opponents' 3-point and free-throw percentages are swapped for the league average, since a defence barely controls whether shots fall. Offence: half of a team's 3-point percentage edge is kept as skill and the rest treated as luck.
- Opponent 3PA share is now on the defence table (a real, repeatable skill); opponent 3P% stays, marked "mostly luck".

## Suggested matchup dials (Dec 6, 2026)

- Step 2 now sets the matchup dials for you, each with a "Suggested" line saying why. Opponent defence comes from the opponent's luck-adjusted points allowed per 100 over the last 30 days (Elite or Weak at ±0.75 standard deviations). Pace multiplies both teams' paces over the league's (Fast or Slow at 2.5 possessions from average). Rest checks whether his team played the day before (back-to-back) or had two days off. Venue comes from the game you picked.
- Every dial stays yours to change. A changed dial says "You changed it" and stays changed until you pick a different player or game.

## "Data is old" warning (Dec 6, 2026)

- If the nightly update hasn't run for more than 30 hours, the line under the search box turns into a warning that says how many days old the data is, that recent calls can't be graded yet, and where to look (the Actions tab on GitHub) if it doesn't fix itself the next night.

## Backup reminder (Dec 6, 2026)

- Under Export and Import, a line now says when you last exported and how many calls you've saved since. It turns into a "Time for a backup" reminder when you've never exported, saved 5 calls since, or gone a week. Saving a call while a backup is due adds a "Back up your calls" link that jumps to the Export button.

## Notes on each call (Dec 6, 2026)

- Step 3 has an optional "Your notes" box for why you called it that way (up to 500 characters). The note is saved with the call, shown under it in Your calls, shown next to the cause in Why it missed once the game is graded, and kept in exports and imports.

## Team rankings extras (Dec 6, 2026)

- Tap any team name for its breakdown: how many points per 100 its shooting (eFG%), turnovers, free throws and "other" (mostly offensive rebounds, which the box score doesn't have) add or cost against an average team. It opens on the team of the player you picked.
- The breakdown also checks the schedule: how good the defences (or offences) it faced were, and its rating adjusted for that.
- Trust labels: grades from fewer than 8 games have a dashed outline and say "early read". The one-week view says so once in the column heading.
- Step 2's opponent defence suggestion now adds the defence's style when it's in the league's top or bottom 5: gives up a lot of threes or takes the three away, fouls a lot or rarely fouls, forces lots of turnovers.

## Scorecard against his usual number (Dec 6, 2026)

- Your calls now has a "His usual" tile: how far off you'd have been just using his usual number on the same games. That's the bar to beat. Each step's tile says how much closer or further off than his usual it was.

## Smaller rest and home dials, honest range (Dec 6, 2026)

Dijon approved these model changes from the research report.

- Back-to-back now costs 2% per ticket instead of 3% (studies find about 1.7%). Home and Away are now ±1% instead of ±1.5% (home court is worth about ±0.9% each side). If you had tuned these yourself, your values stay; untouched dials move to the new defaults.
- "Likely" is now an honest 8-in-10 range: ±1.28 standard deviations of his points over his whole last 30 days (not just 5 games), scaled to the call, never narrower than a quarter of the call, with the high side a bit wider because big nights stretch further than bad ones. Ranges are wider and steadier than before.
- The in-range tile now says the target is about 80%, and that under 30 calls it swings a lot by chance.

## Small fix (Dec 6, 2026)

- When volume and efficiency cancel out (for example +0.5 and −0.5), the call text now says so instead of "the efficiency drop beats the volume boost".

## Suggested blowout risk (Dec 6, 2026)

- Step 2 now suggests Blowout risk too, so every matchup dial is set for you. Expected margin = the gap in the two teams' luck-adjusted net ratings (halved, since 30 days is only about half signal) over the game's possessions, plus about 2 points for home court. How widely real margins scatter comes from the final scores of the last 30 days (about ±13 points). That gives the chance of a 20+ point game: Medium from 20%, High from 35%. No betting lines are used.

## Teammate with and without (Dec 6, 2026)

- In step 3, Teammate out now shows how he scored in the last 30 days with and without each regular teammate (20+ minutes) who missed at least 2 of his games: points, tickets and points per ticket, and the % change without him. It's real evidence for the Teammate out dial. Small samples are flagged as a hint.
- A reminder: a teammate who has been out the whole 30 days is already in his usual, so leave Teammate out at Nobody for him.

## Tickets in shots and free throws (Dec 6, 2026)

- Ticket numbers are now spelled out as shots (FGA) and free throws (FTA), and points per ticket as true shooting %, so a % means something concrete:
  - Teammate with/without: each line shows "pts on X shots + Y free throws = Z tickets", and the change reads like "tickets +38%, which is +7.3 shots and −1.9 free throws a game. Per ticket +13%, which is true shooting 56.4% → 63.7%."
  - Dial labels: "tickets +12% (+1.9 shots, +1.0 FT)" for the player you picked.
  - The call: under the formula, "22.6 tickets ≈ 18.4 shots + 9.6 free throws · 1.13 per ticket = 56.7% true shooting".

## Blend: recent volume, 30-day shooting (Dec 6, 2026)

Dijon approved this model change.

- The Blend starting point used to average every number half and half. Now it takes tickets (shots, free throws, minutes, turnovers) from his last 5 games, because volume reflects his current role, and points per ticket from his last 30 days, because 5 games of shooting is mostly luck. Example: Dosunmu's Blend is 17.1 tickets (last 5) × 1.21 per ticket (30 days) = 20.7.

## Beta testing begins (Dec 6, 2026)

- Feature work is done. From here: daily calls, and fixes for anything that breaks or confuses.

## Next games and side-by-side stats in step 1 (Dec 6, 2026)

- Step 1 now shows his next two games as squares. Tap one to pick it: it fills in the opponent and date. "A different game" opens the old date and opponent boxes. The squares appear once the nightly update has loaded the schedule.
- Under his last 5 games, two side-by-side tables for the game you picked (last 30 days, with the league average):
  - His team's offence vs the opponent's defence: points per 100 with rank, grade, eFG%, turnovers, free-throw rate, 3-point share, pace.
  - Him vs what the opponent allows: true shooting, free throws per shot, points, plus a plain-words note (for example, "LAL allows true shooting 2.9 points below the league average, so shots tend to be harder against them").
