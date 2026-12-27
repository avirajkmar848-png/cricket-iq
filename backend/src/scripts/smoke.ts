/**
 * Contract smoke test: hits every endpoint once and asserts the status
 * and a key value. Run it with the API up:
 *
 *   npm run smoke
 *
 * Exits 1 if anything drifts. This is not a unit test â€” it's the cheap
 * net that catches "we changed a service and broke three endpoints".
 */

const BASE = process.env.API_URL ?? "http://localhost:5000";

type Check = {
  name: string;
  path: string;
  method?: "GET" | "POST";
  expect: number;
  /** Return an error message, or null when the body looks right. */
  verify?: (body: any) => string | null;
};

const checks: Check[] = [
  { name: "GET /", path: "/", expect: 200 },

  {
    name: "reference/seasons",
    path: "/api/reference/seasons",
    expect: 200,
    verify: (b) =>
      b?.count === 19 && b?.data?.[0]?.season === 2008
        ? null
        : `count=${b?.count}, first=${b?.data?.[0]?.season}`,
  },
  {
    name: "reference/overview",
    path: "/api/reference/overview",
    expect: 200,
    verify: (b) =>
      b?.data?.deliveries === 295732 && b?.data?.players === 806
        ? null
        : JSON.stringify(b?.data),
  },
  {
    name: "reference/teams",
    path: "/api/reference/teams",
    expect: 200,
    verify: (b) => (b?.count === 15 ? null : `count=${b?.count}`),
  },
  {
    name: "reference/venues",
    path: "/api/reference/venues",
    expect: 200,
    verify: (b) => (b?.count === 36 ? null : `count=${b?.count}`),
  },

  {
    name: "players/search?q=koh",
    path: "/api/players/search?q=koh",
    expect: 200,
    verify: (b) => (b?.count === 3 ? null : `count=${b?.count}`),
  },
  {
    name: "players/browse page 1",
    path: "/api/players/browse?page=1&pageSize=5",
    expect: 200,
    verify: (b) =>
      b?.total === 806 && b?.data?.length === 5
        ? null
        : `total=${b?.total}, rows=${b?.data?.length}`,
  },
  {
    name: "players/112/profile (career)",
    path: "/api/players/112/profile",
    expect: 200,
    verify: (b) => (b?.data?.batting?.runs === 9336 ? null : `runs=${b?.data?.batting?.runs}`),
  },
  {
    name: "players/112/profile (2024)",
    path: "/api/players/112/profile?season=2024",
    expect: 200,
    verify: (b) =>
      b?.data?.batting?.runs === 741 && b?.data?.bowling === null
        ? null
        : `runs=${b?.data?.batting?.runs}, bowling=${JSON.stringify(b?.data?.bowling)}`,
  },
  {
    name: "players/112/splits/batting/phase",
    path: "/api/players/112/splits/batting/phase",
    expect: 200,
    verify: (b) => (b?.count >= 3 ? null : `count=${b?.count}`),
  },
  {
    name: "players/8/splits/bowling/phase",
    path: "/api/players/8/splits/bowling/phase",
    expect: 200,
  },

  {
    name: "players/112/matchups/bowlers",
    path: "/api/players/112/matchups/bowlers?limit=5",
    expect: 200,
    verify: (b) =>
      b?.data?.[0]?.bowler === "RA Jadeja" && b?.data?.[0]?.balls === 160
        ? null
        : JSON.stringify(b?.data?.[0]),
  },
  {
    name: "players/8/matchups/batters",
    path: "/api/players/8/matchups/batters?limit=5",
    expect: 200,
    verify: (b) =>
      b?.data?.[0]?.batter === "DA Warner" ? null : JSON.stringify(b?.data?.[0]),
  },
  {
    name: "head-to-head 112 vs 8",
    path: "/api/matchups/head-to-head?batterId=112&bowlerId=8",
    expect: 200,
    verify: (b) =>
      b?.data?.balls === 53 && b?.data?.runs === 72 && b?.data?.outs === 2
        ? null
        : JSON.stringify(b?.data),
  },
  {
    name: "compare/batting 112 vs 170",
    path: "/api/compare/batting?aId=112&bId=170",
    expect: 200,
    verify: (b) =>
      b?.a?.stats?.runs === 9336 && b?.leaders?.sr === "b"
        ? null
        : `runs=${b?.a?.stats?.runs}, srLeader=${b?.leaders?.sr}`,
  },
  {
    name: "compare/bowling 8 vs 49",
    path: "/api/compare/bowling?aId=8&bId=49",
    expect: 200,
    verify: (b) =>
      b?.leaders?.wickets === "a" && b?.leaders?.economy === "b"
        ? null
        : JSON.stringify(b?.leaders),
  },

    {
    name: "compare/radar batting 112 vs 170",
    path: "/api/compare/radar?aId=112&bId=170&discipline=batting",
    expect: 200,
    verify: (b) =>
      b?.discipline === "batting" &&
      b?.poolSize === 392 &&
      b?.minimum?.balls === 60 &&
      b?.a?.id === 112 &&
      b?.b?.id === 170 &&
      b?.a?.qualified === true &&
      b?.b?.qualified === true &&
      b?.axes?.length === 6 &&
      b?.axes?.[0]?.key === "runs" &&
      b?.axes?.[0]?.a?.value === 9336 &&
      b?.axes?.[0]?.b?.value === 5815 &&
      b?.axes?.[0]?.b?.percentile === 99
        ? null
        : JSON.stringify({
            discipline: b?.discipline,
            poolSize: b?.poolSize,
            firstAxis: b?.axes?.[0],
          }),
  },
  {
    name: "compare/radar bowling 8 vs 49",
    path: "/api/compare/radar?aId=8&bId=49&discipline=bowling",
    expect: 200,
    verify: (b) =>
      b?.discipline === "bowling" &&
      b?.poolSize === 404 &&
      b?.minimum?.wickets === 1 &&
      b?.axes?.length === 5 &&
      b?.axes?.[0]?.key === "wickets" &&
      b?.axes?.[0]?.a?.value === 233 &&
      b?.axes?.[0]?.b?.value === 207 &&
      b?.axes?.[1]?.a?.value === 8.18 &&
      b?.axes?.[1]?.b?.value === 6.92 &&
      b?.axes?.[1]?.b?.percentile === 97
        ? null
        : JSON.stringify({
            discipline: b?.discipline,
            poolSize: b?.poolSize,
            axes: b?.axes?.slice(0, 2),
          }),
  },
  {
    name: "400 radar bad discipline",
    path: "/api/compare/radar?aId=112&bId=170&discipline=fielding",
    expect: 400,
  },
  {
    name: "400 radar same player",
    path: "/api/compare/radar?aId=112&bId=112&discipline=batting",
    expect: 400,
    verify: (b) =>
      b?.message === "Choose two different players"
        ? null
        : JSON.stringify(b),
  },
  {
    name: "404 radar unknown player",
    path: "/api/compare/radar?aId=112&bId=999999&discipline=batting",
    expect: 404,
    verify: (b) =>
      b?.message === "Player not found" ? null : JSON.stringify(b),
  },

  {
    name: "leaderboards/batting/runs",
    path: "/api/leaderboards/batting/runs?limit=3",
    expect: 200,
    verify: (b) =>
      b?.data?.[0]?.value === 9336 && b?.data?.[0]?.id === 112
        ? null
        : JSON.stringify(b?.data?.[0]),
  },
    {
    name: "leaderboards/bowling/economy",
    path: "/api/leaderboards/bowling/economy?limit=3&minBalls=500",
    expect: 200,
    verify: (b) =>
      b?.data?.length === 3 &&
      b.data.every((row: any) => row.stats.balls >= 500)
        ? null
        : JSON.stringify(b?.data?.[0]),
  },
    {
    name: "leaderboards/bowling/wickets 2024",
    path: "/api/leaderboards/bowling/wickets?season=2024&limit=3",
    expect: 200,
    verify: (b) =>
      b?.data?.length === 3 &&
      b.data.every(
        (row: any, index: number) =>
          index === 0 || b.data[index - 1].value >= row.value,
      )
        ? null
        : JSON.stringify(b?.data),
  },

    {
    name: "players/112/similar/batting",
    path: "/api/players/112/similar/batting?limit=3",
    expect: 200,
    verify: (b) =>
      b?.data?.length === 3 && b?.player?.id === 112
        ? null
        : `count=${b?.data?.length}, player=${b?.player?.id}`,
  },
  {
    name: "teams/1 profile",
    path: "/api/teams/1",
    expect: 200,
    verify: (b) => (b?.data?.id === 1 ? null : JSON.stringify(b?.data?.id)),
  },
  {
    name: "partnerships page",
    path: "/api/partnerships?season=2024&pageSize=3",
    expect: 200,
    verify: (b) =>
      b?.data?.length === 3 && b?.pageSize === 3
        ? null
        : `count=${b?.data?.length}, pageSize=${b?.pageSize}`,
  },
  {
    name: "chases 2024",
    path: "/api/chases?season=2024",
    expect: 200,
    verify: (b) =>
      b?.data?.season === 2024 && typeof b?.data?.winPct === "number"
        ? null
        : JSON.stringify(b?.data?.season),
  },
  {
    name: "records with limit",
    path: "/api/records?limit=3",
    expect: 200,
    verify: (b) =>
      b?.data?.highestTotals?.length === 3 &&
      b?.data?.mostHundreds?.length === 3 &&
      b?.data?.hatTricks?.length === 3
        ? null
        : `totals=${b?.data?.highestTotals?.length}, hundreds=${b?.data?.mostHundreds?.length}, hatTricks=${b?.data?.hatTricks?.length}`,
  },
  {
    name: "seasons list",
    path: "/api/seasons",
    expect: 200,
    verify: (b) => (b?.data?.length === 19 ? null : `count=${b?.data?.length}`),
  },

    {
    name: "matches list",
    path: "/api/matches",
    expect: 200,
    verify: (b) =>
      b?.total === 1243 &&
      b?.data?.length === 25 &&
      b?.data?.[0]?.id === 3729 &&
      b?.data?.[0]?.result === "Royal Challengers Bengaluru won by 5 wickets"
        ? null
        : `total=${b?.total}, rows=${b?.data?.length}, first=${b?.data?.[0]?.id}, result=${b?.data?.[0]?.result}`,
  },
  {
    name: "matches list season 2026",
    path: "/api/matches?season=2026",
    expect: 200,
    verify: (b) =>
      b?.total === 74 && b?.data?.every((m: any) => m.season === 2026)
        ? null
        : `total=${b?.total}`,
  },
  {
    name: "matches list MI 2026",
    path: "/api/matches?season=2026&teamId=7&pageSize=5",
    expect: 200,
    verify: (b) =>
      b?.total === 14 && b?.data?.length === 5 && b?.totalPages === 3
        ? null
        : `total=${b?.total}, rows=${b?.data?.length}, pages=${b?.totalPages}`,
  },
  {
    name: "matches list past end",
    path: "/api/matches?season=2008&page=99",
    expect: 200,
    verify: (b) =>
      b?.total === 58 && b?.data?.length === 0
        ? null
        : `total=${b?.total}, rows=${b?.data?.length}`,
  },
  {
    name: "match 3729 detail",
    path: "/api/matches/3729",
    expect: 200,
    verify: (b) =>
      b?.data?.date === "2026-05-31" &&
      b?.data?.result === "Royal Challengers Bengaluru won by 5 wickets" &&
      b?.data?.winner?.shortName === "RCB" &&
      b?.data?.innings?.length === 2 &&
      b?.data?.innings?.[0]?.runs === 155 &&
      b?.data?.innings?.[1]?.runs === 161 &&
      b?.data?.innings?.[1]?.overs?.length === 18
        ? null
        : JSON.stringify({
            date: b?.data?.date,
            result: b?.data?.result,
            innings: b?.data?.innings?.map((i: any) => [
              i.label,
              i.team?.shortName,
              i.runs,
              i.wickets,
              i.overs?.length,
            ]),
          }),
  },
  {
    name: "match 2553 detail (super over)",
    path: "/api/matches/2553",
    expect: 200,
    verify: (b) =>
      b?.data?.result === "Match tied; Rajasthan Royals won the Super Over" &&
      b?.data?.superOverCount === 1 &&
      b?.data?.innings?.length === 4 &&
      b?.data?.innings?.[2]?.label === "Super Over" &&
      b?.data?.innings?.[3]?.team?.shortName === "RR" &&
      b?.data?.innings?.[3]?.runs === 18
        ? null
        : JSON.stringify({
            result: b?.data?.result,
            labels: b?.data?.innings?.map((i: any) => i.label),
            so: b?.data?.innings?.slice(2).map((i: any) => [i.team?.shortName, i.runs, i.wickets]),
          }),
  },
  {
    name: "match 3278 detail (two super overs)",
    path: "/api/matches/3278",
    expect: 200,
    verify: (b) =>
      b?.data?.result === "Match tied; Punjab Kings won the second Super Over" &&
      b?.data?.superOverCount === 2 &&
      b?.data?.innings?.length === 6 &&
      b?.data?.innings?.[2]?.label === "Super Over 1" &&
      b?.data?.innings?.[5]?.label === "Super Over 2" &&
      b?.data?.innings?.[5]?.runs === 15
        ? null
        : JSON.stringify({
            result: b?.data?.result,
            labels: b?.data?.innings?.map((i: any) => i.label),
            soRuns: b?.data?.innings?.slice(2).map((i: any) => [i.team?.shortName, i.runs, i.wickets]),
          }),
  },
  {
    name: "match 2728 detail (no result)",
    path: "/api/matches/2728",
    expect: 200,
    verify: (b) =>
      b?.data?.result === "No result" &&
      b?.data?.winner === null &&
      b?.data?.innings?.length === 1 &&
      b?.data?.innings?.[0]?.team?.shortName === "DC" &&
      b?.data?.innings?.[0]?.runs === 56 &&
      b?.data?.innings?.[0]?.overs?.length === 11
        ? null
        : JSON.stringify(b?.data?.innings?.map((i: any) => [i.team?.shortName, i.runs, i.wickets, i.overs?.length])),
  },

  {
    name: "400 records bad limit",
    path: "/api/records?limit=0",
    expect: 400,
  },


  // Negative paths: the errors are part of the contract too.
  {
    name: "404 unknown player",
    path: "/api/players/999999/profile",
    expect: 404,
    verify: (b) => (b?.message === "Player not found" ? null : JSON.stringify(b)),
  },
  { name: "400 non-numeric id", path: "/api/players/abc/profile", expect: 400 },
  {
    name: "400 unknown split dimension",
    path: "/api/players/112/splits/batting/nonsense",
    expect: 400,
  },
  {
    name: "404 unknown endpoint",
    path: "/api/does-not-exist",
    expect: 404,
    verify: (b) => (b?.success === false ? null : "non-JSON body"),
  },
  {
    name: "bulk list removed",
    path: "/api/players",
    expect: 404,
    verify: (b) => (b?.success === false ? null : "non-JSON body"),
  },
  {
    name: "writes removed",
    path: "/api/players",
    method: "POST",
    expect: 404,
    verify: (b) => (b?.success === false ? null : "non-JSON body"),
  },

    {
    name: "404 unknown match",
    path: "/api/matches/999999",
    expect: 404,
    verify: (b) =>
      b?.message === "Match not found" ? null : JSON.stringify(b),
  },
  {
    name: "400 non-numeric match id",
    path: "/api/matches/abc",
    expect: 400,
  },
  {
    name: "400 matches bad season",
    path: "/api/matches?season=abc",
    expect: 400,
  },
  {
    name: "400 matches bad page",
    path: "/api/matches?page=0",
    expect: 400,
  },
  {
    name: "400 matches bad teamId",
    path: "/api/matches?teamId=0",
    expect: 400,
  },

];

let failures = 0;

for (const check of checks) {
  let reason: string | null = null;

  try {
    const response = await fetch(`${BASE}${check.path}`, {
      method: check.method ?? "GET",
    });
    const body = await response.json().catch(() => null);

    if (response.status !== check.expect) {
      reason = `got ${response.status}, expected ${check.expect}`;
    } else if (check.verify) {
      reason = check.verify(body);
    }
  } catch (error) {
    reason = error instanceof Error ? error.message : "request failed";
  }

  if (reason) {
    failures += 1;
    console.log(`FAIL  ${check.name.padEnd(34)} ${reason}`);
  } else {
    console.log(`ok    ${check.name}`);
  }
}

console.log(
  failures === 0
    ? `\n${checks.length} checks passed`
    : `\n${failures} of ${checks.length} checks failed`,
);

process.exit(failures === 0 ? 0 : 1);