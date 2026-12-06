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
