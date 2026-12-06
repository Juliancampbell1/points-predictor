// Nightly data pull. Run by .github/workflows/nightly-data.yml (or by hand: node scripts/fetch-data.mjs).
//
// 1. Lists this season's games, then fetches box scores for finished games from the last
//    WINDOW_DAYS (30) it hasn't stored yet, newest first, inside the free plan's daily request limit.
//    Dijon works day by day and week by week, so older games aren't needed.
// 2. Saves every box score in data/boxscores.json, so earlier games are never fetched twice.
// 3. Builds data/players.json (30-day averages + last 10 games for every player who has played),
//    data/results.json (last 30 days of final scores, to grade saved calls), data/teams.json (team totals per game),
//    data/schedule.json (the next 14 days of games) and data/updated.json (when this ran).

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import * as source from './sources/highlightly.mjs';

const DATA = new URL('../data/', import.meta.url);
const BUDGET = Number(process.env.REQUEST_BUDGET ?? 90); // of 100 a day; leaves room for a hand-run test
const KEEP_IN_RESERVE = 5;
const WINDOW_DAYS = Number(process.env.WINDOW_DAYS ?? 30); // how far back the averages and box scores go

// Box score rows are stored as arrays in this column order, to keep the file small.
const COLS = ['playerId', 'team', 'min', 'pts', 'fgm', 'fga', 'fg3m', 'fg3a', 'ftm', 'fta', 'reb', 'ast', 'tov', 'stl', 'blk', 'pm'];
// Team totals per game (data/teams.json), in this column order.
const TEAM_COLS = ['date', 'team', 'opp', 'home', 'min', 'pts', 'fgm', 'fga', 'fg3m', 'fg3a', 'ftm', 'fta', 'reb', 'ast', 'tov', 'stl', 'blk'];

const now = new Date();
const season = now.getUTCMonth() >= 7 ? now.getUTCFullYear() + 1 : now.getUTCFullYear(); // Aug onward = next season
const seasonLabel = `${season - 1}-${String(season).slice(2)}`;
const windowFrom = isoDaysAgo(WINDOW_DAYS);

await mkdir(DATA, { recursive: true });
const store = await loadStore();

// `node scripts/fetch-data.mjs --rebuild` remakes players.json from the stored box scores
// without calling the API (for when the output format changes).
if (process.argv.includes('--rebuild')) {
  const players = buildPlayers();
  await writeJson('players.json', players);
  await writeJson('results.json', buildResults());
  await writeJson('teams.json', buildTeams());
  console.log(`Rebuilt ${players.length} players from ${Object.keys(store.games).length} stored games. No API requests.`);
  process.exit(0);
}

// 1. Which finished games are still missing?
const games = await source.listSeasonGames(season);
const finished = games.filter(g => g.finished && g.date >= windowFrom).sort((a, b) => b.date.localeCompare(a.date));
const missing = finished.filter(g => !store.games[g.id]);
console.log(`${seasonLabel}: ${games.length} games listed, ${finished.length} finished since ${windowFrom}, ${missing.length} not stored yet`);

// 2. Fetch what the budget allows.
let fetched = 0;
for (const game of missing) {
  if (source.requestsUsed >= BUDGET || source.requestsRemaining <= KEEP_IN_RESERVE) {
    console.log(`Stopping for today: ${source.requestsUsed} requests used, ${source.requestsRemaining} left on the plan.`);
    break;
  }
  try {
    const rows = await source.getBoxScore(game);
    if (rows.length === 0) { console.log(`  ${game.date} ${game.away} @ ${game.home}: no box score yet, will retry`); continue; }
    for (const r of rows) store.names[r.playerId] = r.name;
    store.games[game.id] = { date: game.date, home: game.home, away: game.away, players: rows.map(r => COLS.map(c => r[c] ?? 0)) };
    fetched++;
  } catch (err) {
    console.log(`  ${game.date} ${game.away} @ ${game.home}: ${err.message}`);
    if (/-> 429/.test(err.message)) break; // out of requests
  }
}
console.log(`Fetched ${fetched} box scores with ${source.requestsUsed} requests.`);

// 3. Write the files.
await saveStore();
const players = buildPlayers();
await writeJson('players.json', players);
await writeJson('results.json', buildResults());
await writeJson('teams.json', buildTeams());
await writeJson('schedule.json', buildSchedule(games));
const stillMissing = finished.filter(g => !store.games[g.id]).length;
await writeJson('updated.json', {
  updated: now.toISOString(),
  source: source.name,
  season: seasonLabel,
  gamesStored: Object.keys(store.games).length,
  windowDays: WINDOW_DAYS,
  windowFrom,
  gamesFinished: finished.length,
  gamesStillToFetch: stillMissing,
  players: players.length,
  requestsUsed: source.requestsUsed,
});
console.log(`Wrote ${players.length} players. ${stillMissing ? `${stillMissing} games still to fetch on later nights.` : 'All finished games stored.'}`);

// ---------------------------------------------------------------------------

async function loadStore() {
  try {
    const s = JSON.parse(await readFile(new URL('boxscores.json', DATA), 'utf8'));
    if (s.season === season) return s;
    console.log(`New season (${seasonLabel}): starting a fresh box score file.`);
  } catch { /* first run */ }
  return { season, columns: COLS, names: {}, games: {} };
}

// One game per line, so each night's commit shows only the new games.
async function saveStore() {
  const ids = Object.keys(store.games).sort((a, b) => store.games[a].date.localeCompare(store.games[b].date) || a - b);
  const lines = ids.map(id => `    ${JSON.stringify(id)}: ${JSON.stringify(store.games[id])}`);
  const text = `{\n  "season": ${season},\n  "columns": ${JSON.stringify(COLS)},\n  "names": ${JSON.stringify(store.names)},\n  "games": {\n${lines.join(',\n')}\n  }\n}\n`;
  await writeFile(new URL('boxscores.json', DATA), text);
}

async function writeJson(file, value) {
  await writeFile(new URL(file, DATA), JSON.stringify(value, null, 1) + '\n');
}

function buildPlayers() {
  const byPlayer = new Map();
  for (const [id, g] of Object.entries(store.games)) {
    if (g.date < windowFrom) continue; // older games stay stored but don't count
    for (const arr of g.players) {
      const r = Object.fromEntries(COLS.map((c, i) => [c, arr[i]]));
      if (!r.min) continue; // on the roster but didn't play
      const opp = r.team === g.home ? g.away : g.home;
      const log = { date: g.date, gameId: Number(id), team: r.team, opp, home: r.team === g.home, ...r };
      if (!byPlayer.has(r.playerId)) byPlayer.set(r.playerId, []);
      byPlayer.get(r.playerId).push(log);
    }
  }

  const avg = (logs, key) => round(logs.reduce((s, l) => s + l[key], 0) / logs.length);
  const out = [];
  for (const [playerId, logs] of byPlayer) {
    logs.sort((a, b) => b.date.localeCompare(a.date) || b.gameId - a.gameId);
    out.push({
      id: playerId,
      name: store.names[playerId] ?? String(playerId),
      team: logs[0].team, // team in his most recent game
      season: { // the last WINDOW_DAYS, not the whole season (the page calls it "last 30 days")
        games: logs.length,
        min: avg(logs, 'min'), pts: avg(logs, 'pts'), fga: avg(logs, 'fga'), fta: avg(logs, 'fta'), tov: avg(logs, 'tov'),
        reb: avg(logs, 'reb'), ast: avg(logs, 'ast'), stl: avg(logs, 'stl'), blk: avg(logs, 'blk'),
      },
      last10: logs.slice(0, 10).map(l => ({
        date: l.date, opp: l.opp, home: l.home, min: l.min, pts: l.pts, fga: l.fga, fta: l.fta, tov: l.tov,
        reb: l.reb, ast: l.ast, stl: l.stl, blk: l.blk,
      })),
    });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

// Final box scores from the last WINDOW_DAYS, for grading saved calls on the page.
// games: every stored final game, so the page can tell "didn't play" from "not played yet".
// games: { date, home, away, hs, as } with the final score (hs = home points), to spot blowouts.
// players: { playerId: [[date, points, minutes, FGA, FTA, turnovers, team], ...] }, including
// 0-minute (did not play) rows. The page uses the extra columns to explain why a call missed.
function buildResults() {
  const from = windowFrom;
  const out = { from, games: [], players: {} };
  const ids = Object.keys(store.games).filter(id => store.games[id].date >= from)
    .sort((a, b) => store.games[a].date.localeCompare(store.games[b].date));
  for (const id of ids) {
    const g = store.games[id];
    const score = {};
    for (const arr of g.players) {
      const r = Object.fromEntries(COLS.map((c, i) => [c, arr[i]]));
      score[r.team] = (score[r.team] ?? 0) + r.pts;
      (out.players[r.playerId] ??= []).push([g.date, r.pts, r.min, r.fga, r.fta, r.tov, r.team]);
    }
    out.games.push({ date: g.date, home: g.home, away: g.away, hs: score[g.home] ?? 0, as: score[g.away] ?? 0 });
  }
  return out;
}

// Team totals for every game in the window: one row per team per game, so the page can rank
// offences and defences (points per 100 possessions, shooting, turnovers, pace) for any span of days.
function buildTeams() {
  const rows = [];
  for (const g of Object.values(store.games)) {
    if (g.date < windowFrom) continue;
    const tot = {};
    for (const arr of g.players) {
      const r = Object.fromEntries(COLS.map((c, i) => [c, arr[i]]));
      const t = (tot[r.team] ??= Object.fromEntries(TEAM_COLS.slice(4).map(c => [c, 0])));
      for (const c of TEAM_COLS.slice(4)) t[c] += r[c] ?? 0;
    }
    for (const [team, t] of Object.entries(tot)) {
      const home = team === g.home;
      rows.push([g.date, team, home ? g.away : g.home, home ? 1 : 0, ...TEAM_COLS.slice(4).map(c => t[c])]);
    }
  }
  rows.sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]));
  return { from: windowFrom, cols: TEAM_COLS, rows };
}

// Games still to be played in the next 14 days, so "Save this call" can offer his next game.
function buildSchedule(games) {
  const today = easternToday(), until = isoDaysAgo(-14);
  return games.filter(g => !g.finished && g.date >= today && g.date <= until)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(g => ({ date: g.date, home: g.home, away: g.away }));
}

function easternToday() { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(now); }
function isoDaysAgo(n) {
  const d = new Date(easternToday() + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

function round(n) { return Math.round(n * 10) / 10; }
