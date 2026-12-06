// One-off check that Highlightly's free plan has what the nightly pipeline needs.
// Uses about 5 requests. Never prints the API key.
const KEY = process.env.HIGHLIGHTLY_API_KEY;
if (!KEY) { console.error('HIGHLIGHTLY_API_KEY is not set'); process.exit(1); }
const BASE = 'https://nba.highlightly.net';

async function get(path) {
  const res = await fetch(BASE + path, { headers: { 'x-rapidapi-key': KEY } });
  const quota = [...res.headers].filter(([k]) => /ratelimit|remaining|quota/i.test(k));
  const body = await res.json().catch(() => null);
  console.log(`GET ${path} -> ${res.status}`, quota.length ? JSON.stringify(Object.fromEntries(quota)) : '');
  return { status: res.status, body };
}

const dates = ['2026-12-03', '2026-12-04'];
let finished = null;
for (const date of dates) {
  const { body } = await get(`/matches?league=NBA&date=${date}&timezone=America/New_York&limit=100`);
  const games = body?.data ?? [];
  console.log(`\n${date}: ${games.length} games (totalCount ${body?.pagination?.totalCount}), plan: ${JSON.stringify(body?.plan)}`);
  for (const g of games) {
    console.log(`  ${g.id}  ${g.awayTeam?.abbreviation} @ ${g.homeTeam?.abbreviation}  ${g.state?.description}  season=${g.season}  ${g.date}`);
    if (!finished && g.state?.description === 'Finished') finished = g;
  }
}

const season = await get('/matches?league=NBA&season=2026&limit=1');
console.log(`\nseason=2026 totalCount: ${season.body?.pagination?.totalCount}, first: ${season.body?.data?.[0]?.date}`);

if (finished) {
  const { body } = await get(`/box-score/${finished.id}`);
  const teams = Array.isArray(body) ? body : [];
  console.log(`\nBox score ${finished.awayTeam?.abbreviation} @ ${finished.homeTeam?.abbreviation}: ${teams.length} teams`);
  for (const t of teams) console.log(`  ${t.team?.name}: ${t.team?.boxScores?.length} players`);
  const p = teams[0]?.team?.boxScores?.[0];
  if (p) {
    console.log(`  Stat names: ${p.statistics.map(s => s.name).join(' | ')}`);
    console.log(`  Sample player: ${p.player?.name} ->`, JSON.stringify(Object.fromEntries(p.statistics.map(s => [s.name, s.value]))));
  } else {
    console.log('  Raw (first 1500 chars):', JSON.stringify(body).slice(0, 1500));
  }
} else {
  console.log('\nNo finished game found to test the box score.');
}
