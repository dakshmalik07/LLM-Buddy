// Uses api-football.com (api-sports.io) free tier
// Requires FOOTBALL_API_KEY in .env (free signup at https://dashboard.api-football.com)
// Free tier: 100 requests/day

export interface FootballResult {
    query_type: string;
    data: any;
    summary: string;
}

import axios from 'axios';

const API_BASE = 'https://v3.football.api-sports.io';

async function footballFetch(path: string): Promise<any> {
    const apiKey = process.env.FOOTBALL_API_KEY;

    if (!apiKey) {
        throw new Error('FOOTBALL_API_KEY is not configured. Sign up for a free API key at https://dashboard.api-football.com and set it in your environment.');
    }

    try {
        const res = await axios.get(`${API_BASE}${path}`, {
            headers: { 'x-apisports-key': apiKey },
        });
        const data = res.data;

        if (data.errors && Object.keys(data.errors).length > 0) {
            throw new Error(`Football API error: ${JSON.stringify(data.errors)}`);
        }
        return data;
    } catch (err: any) {
        if (axios.isAxiosError(err)) {
            const status = err.response?.status;
            const body = err.response?.data;
            throw new Error(`Football API request failed${status ? ` (status ${status})` : ''}: ${JSON.stringify(body)}`);
        }
        throw err;
    }
}

export async function runFootball(args: {
    query_type: 'top_scorers' | 'player_search' | 'league_winner';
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

    if (args.query_type === 'league_winner') {
        const leagueId = args.league_id ?? 39;
        const data = await footballFetch(`/standings?league=${leagueId}&season=${season}`);

        const league = data.response?.[0]?.league;
        const standings = league?.standings?.[0];
        if (!Array.isArray(standings) || standings.length === 0) {
            throw new Error(`No standings available for league=${leagueId}, season=${season}`);
        }

        const champion = standings.find((row: any) => row?.rank === 1) ?? standings[0];
        const teamName = champion?.team?.name ?? 'Unknown';

        return {
            query_type: 'league_winner',
            data: {
                league: league?.name,
                country: league?.country,
                season: league?.season ?? season,
                team: {
                    id: champion?.team?.id,
                    name: teamName,
                },
                rank: champion?.rank,
                points: champion?.points,
                record: champion?.all,
            },
            summary: `${teamName} won ${league?.name ?? `league ${leagueId}`} (${league?.season ?? season} season)`,
        };
    }

    throw new Error(`Unknown query_type: ${args.query_type}`);
}
