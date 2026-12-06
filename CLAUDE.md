# Points Predictor: project notes for Claude Code

Dijon Campbell's tool for calling how many points an NBA player will score. He's a K-5 PE teacher and youth basketball coach who wants to think like a front office, not a casual fan. This is its own tool, separate from his NFL app Stat That: "Stat That, but more in-depth and intentional."

## The model (don't change it without asking Dijon)

- **Tickets (volume)** = FGA + 0.44 × FTA (true shooting attempts). Free throws mostly come in pairs, so about 2 free throws use 1 possession.
- **Points per ticket (efficiency)** = points ÷ tickets. Halve it and you get true shooting %.
- **Prediction** = adjusted tickets × adjusted points per ticket.
- Each factor (teammate out, supporting cast, own health, teammate returning, opponent defence, pace, rest, blowout risk, venue) moves tickets by a %, points per ticket by a %, or both. The % values in `FACTORS` are starting estimates, and Dijon can tune them on the page.
- Turnovers are tickets worth zero, and they rise with usage.
- The bridge chart shows usual points → what volume adds → what efficiency costs → the call, with a likely range.

## What Dijon worked out himself (keep these ideas in the tool)

- A star's volume boost depends on how well the supporting cast steps up.
- Efficiency drops when there are fewer threats on the court.
- Missing tickets aren't split evenly. They go to whoever fills the team's need that night.
- A second good guard splits the star's volume and gets open shots when the defence collapses.
- Turnovers climb at high usage: fatigue, fewer reps with certain teammates, receivers in the wrong spot, defences learning tendencies.

## Ground rules

- **Public repo: no secrets in it, ever.** API keys go in GitHub Actions secrets.
- Stay a plain static site on GitHub Pages: `index.html` plus JSON data files. No build step unless Dijon agrees to one.
- Stats come only from a source whose terms allow automated use. Never scrape a site that forbids it.
- Avoid NBA and team logos or other trademarked art. Player and team names in text are fine.
- This is for analysis and learning, not betting. No sportsbook odds, lines or betting branding.
- Keep the current look (Barlow Condensed and Inter, ball orange for volume, court blue for efficiency) unless a step says to restyle. For any new design work, use Leonxlnx's Taste Skill.
- Plain words in the UI. Dijon learns the concepts by using it, so labels should teach as well as label.
- Test at phone width (about 390 px) and laptop width after every change. Dijon uses a Samsung Galaxy S26 and a Windows laptop.

## How to work with Dijon

- **One step at a time.** Finish a step, commit, push to `main`, add a line to `CHANGELOG.md`, then tell him what changed so he can try it before the next step. He watches his usage, so don't batch several steps into one long run.
- When a choice is his to make (data source, how something should look, what counts as "consistent"), ask a short question with options instead of guessing.
- Flag anything that could break a site's terms, a law or a policy before doing it, as a quick check-in.

See `HANDOFF.md` for the version 2 build plan.
