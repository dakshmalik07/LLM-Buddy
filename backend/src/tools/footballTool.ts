// Uses api-football.com (api-sports.io) free tier
// Requires FOOTBALL_API_KEY in .env (free signup at https://dashboard.api-football.com)
// Free tier: 100 requests/day

export interface FootballResult {
    query_type: string;
    data: any;
    summary: string;
}

const API_BASE = 'https://v3.football.api-sports.io';

async function footballFetch(path: string): Promise<any> {
    const apiKey = process.env.FOOTBALL_API_KEY;
    if (!apiKey) {
        throw new Error(
            'FOOTBALL_API_KEY is not configured. ' +
            'Sign up free at https://dashboard.api-football.com, ' +
            'then add FOOTBALL_API_KEY=your_key to your backend .env file.'
        );
    }

    const res = await fetch(`${API_BASE}${path}`, {
        headers: { 'x-apisports-key': apiKey },
    });
    const data = await res.json() as any;

    if (data.errors && Object.keys(data.errors).length > 0) {
        throw new Error(`Football API error: ${JSON.stringify(data.errors)}`);
    }
    return data;
}

export async function runFootball(args: {
    query_type: 'top_scorers' | 'player_search';
    league_id?: number;
    player_name?: string;
    season?: number;
}): Promise<FootballResult> {

    // Default to 2024: the free-tier API (api-football.com) only has data
    // through the 2024 season. Using getFullYear() would return 2026 and get
    // an empty response. Override by passing `season` explicitly in args.
    const season = args.season ?? 2024;

    if (args.query_type === 'top_scorers') {
        const leagueId = args.league_id ?? 39; // Default: Premier League
        const data = await footballFetch(`/players/topscorers?league=${leagueId}&season=${season}`);
        const scorers = (data.response ?? []).slice(0, 5).map((entry: any) => ({
            name: entry.player.name,
            nationality: entry.player.nationality,
            team: entry.statistics[0]?.team?.name,
            goals: entry.statistics[0]?.goals?.total ?? 0,
            assists: entry.statistics[0]?.goals?.assists ?? 0,
            appearances: entry.statistics[0]?.games?.appearences ?? 0,
        }));

        const leagueNames: Record<number, string> = {
            39: 'Premier League', 140: 'La Liga', 135: 'Serie A', 78: 'Bundesliga', 61: 'Ligue 1',
        };
        const leagueName = leagueNames[leagueId] ?? `League ${leagueId}`;

        return {
            query_type: 'top_scorers',
            data: scorers,
            summary: `Top scorers in ${leagueName} (${season} season)`,
        };
    }

    if (args.query_type === 'player_search') {
        if (!args.player_name) throw new Error('player_name is required for player_search');
        const data = await footballFetch(`/players?search=${encodeURIComponent(args.player_name)}&season=${season}`);
        const players = (data.response ?? []).slice(0, 3).map((entry: any) => ({
            name: entry.player.name,
            age: entry.player.age,
            nationality: entry.player.nationality,
            team: entry.statistics[0]?.team?.name,
            league: entry.statistics[0]?.league?.name,
            goals: entry.statistics[0]?.goals?.total ?? 0,
            assists: entry.statistics[0]?.goals?.assists ?? 0,
            appearances: entry.statistics[0]?.games?.appearences ?? 0,
        }));

        return {
            query_type: 'player_search',
            data: players,
            summary: `Player stats for "${args.player_name}" (${season} season)`,
        };
    }

    throw new Error(`Unknown query_type: ${args.query_type}`);
}
