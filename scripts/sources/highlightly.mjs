// Highlightly NBA API (free Basic plan: 100 requests a day).
// This is the only file that knows about Highlightly. To switch sources,
// write another module with the same two functions and change the import in fetch-data.mjs.
//
//   listSeasonGames(season) -> [{ id, date, home, away, finished }]
//   getBoxScore(game)       -> [{ playerId, name, team, min, pts, fgm, fga, fg3m, fg3a, ftm, fta, reb, ast, tov, stl, blk, pm }]

const BASE = 'https://nba.highlightly.net';
const KEY = process.env.HIGHLIGHTLY_API_KEY;

export const name = 'Highlightly';
export let requestsUsed = 0;
export let requestsRemaining = Infinity;

async function get(path) {
  if (!KEY) throw new Error('HIGHLIGHTLY_API_KEY is not set');
  const res = await fetch(BASE + path, { headers: { 'x-rapidapi-key': KEY } });
  requestsUsed++;
  const left = Number(res.headers.get('x-ratelimit-requests-remaining'));
  if (Number.isFinite(left)) requestsRemaining = left;
  if (!res.ok) throw new Error(`GET ${path} -> ${res.status} ${await res.text()}`);
  return res.json();
}

// Highlightly labels a season by the year it ends: 2026-27 is season 2027.
export async function listSeasonGames(season) {
  const games = [];
  for (let offset = 0; ; offset += 100) {
    const body = await get(`/matches?league=NBA&season=${season}&limit=100&offset=${offset}`);
    for (const g of body.data ?? []) {
      games.push({
        id: g.id,
        date: easternDate(g.date),
        home: g.homeTeam?.abbreviation,
        away: g.awayTeam?.abbreviation,
        homeId: g.homeTeam?.id,
        awayId: g.awayTeam?.id,
        finished: g.state?.description === 'Finished',
      });
    }
    const total = body.pagination?.totalCount ?? 0;
    if (!body.data?.length || offset + 100 >= total) break;
  }
  return games;
}

const STAT = {
  'Total Minutes Played': 'min',
  'Total Points Scored': 'pts',
  'Successful Field Goals': 'fgm',
  'Total Field Goals': 'fga',
  'Successful 3PT Field Goals': 'fg3m',
  'Total 3PT Field Goals': 'fg3a',
  'Successful Free Throws': 'ftm',
  'Total Free Throws': 'fta',
  'Total Rebounds': 'reb',
  'Total Assists': 'ast',
  'Total Turnovers': 'tov',
  'Total Steals': 'stl',
  'Total Blocks': 'blk',
  'Plus Minus': 'pm',
};

export async function getBoxScore(game) {
  const body = await get(`/box-score/${game.id}`);
  const rows = [];
  const sides = Array.isArray(body) ? body : [];
  for (const [i, side] of sides.entries()) {
    // Match by team id; fall back to order (the docs say home team comes first).
    const id = side.team?.id;
    const team = id === game.homeId ? game.home : id === game.awayId ? game.away : i === 0 ? game.home : game.away;
    for (const entry of side.boxScores ?? []) {
      const row = { playerId: entry.player?.id, name: entry.player?.name, team };
      for (const s of entry.statistics ?? []) if (STAT[s.name]) row[STAT[s.name]] = Number(s.value) || 0;
      if (row.playerId != null) rows.push(row);
    }
  }
  return rows;
}

// Game times come in UTC. A 10:30 PM Eastern tip-off is the next day in UTC,
// so convert to the Eastern calendar date that fans use.
function easternDate(iso) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date(iso));
}
