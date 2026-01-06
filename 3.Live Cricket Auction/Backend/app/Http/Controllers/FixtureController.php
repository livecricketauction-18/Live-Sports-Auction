<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Team;
use App\Models\Fixture;
use Carbon\Carbon;
use DB;
use App\Models\PointsTable;

class FixtureController extends Controller
{
    public function index($auction_id)
    {
        $fixtures = Fixture::where('auction_id', $auction_id)
            ->with(['team1', 'team2'])
            ->get();

        return response()->json([
    'fixtures' => $fixtures->map(function ($f) {
        return [
            'id' => $f->id,
            'date' => $f->date,
            'sport_type' => $f->sport_type,
            'time' => $f->time,
            'venue' => $f->venue,
            'overs' => $f->sport_type === 'cricket' ? $f->overs : null,
            'best_of_games' => $f->sport_type === 'badminton' ? $f->best_of_games : null,
            'fixture_type' => $f->fixture_type,

            // teams
            'team1_id' => $f->team1_id,
            'team2_id' => $f->team2_id,
            'team1_name' => $f->team1->team_name,
            'team2_name' => $f->team2->team_name,
            'team1_logo' => $f->team1->team_logo ? url($f->team1->team_logo) : null,
            'team2_logo' => $f->team2->team_logo ? url($f->team2->team_logo) : null,

            // ✅ ADD RESULT DATA (THIS IS THE FIX)
            'team1_score' => $f->team1_score,
            'team2_score' => $f->team2_score,
            'team1_wickets' => $f->team1_wickets,
            'team2_wickets' => $f->team2_wickets,
            'winner_team_id' => $f->winner_team_id,
            'game_scores' => $f->game_scores,
            'status' => $f->status,
            'result_text' => $f->result_text,
        ];
    })
]);

    }
public function generateFixtures(Request $request, $auction_id)
{
    $type = $request->input('fixture_type');
    $teamIds = $request->input('team_ids'); // 👈 Get selected team IDs

    // If specific teams are selected, filter by them
    $teams = $teamIds 
        ? Team::where('auction_id', $auction_id)->whereIn('id', $teamIds)->get()
        : Team::where('auction_id', $auction_id)->get();

    if ($teams->count() < 2) {
        return response()->json(['error' => 'Not enough teams'], 400);
    }

    DB::beginTransaction();

    try {
        Fixture::where('auction_id', $auction_id)->delete();

        $fixtures = [];

        switch ($type) {
            case 'knockout':
                $fixtures = $this->generateKnockout($teams, $auction_id);
                break;
            case 'round_robin':
                $fixtures = $this->generateRoundRobin($teams, $auction_id, false);
                break;
            case 'double_round_robin':
                $fixtures = $this->generateRoundRobin($teams, $auction_id, true);
                break;
            case 'playoff':
                $fixtures = $this->generatePlayoffs($teams, $auction_id);
                break;
            case 'best_of':
                $fixtures = $this->generateBestOf($teams, $auction_id, 3);
                break;
            case 'triangular':
                $fixtures = $this->generateRoundRobin($teams->take(3), $auction_id, false);
                break;
            case 'quadrangular':
                $fixtures = $this->generateRoundRobin($teams->take(4), $auction_id, false);
                break;
            case 'royal_rumble':
                $fixtures = $this->generateRoyalRumble($teams, $auction_id);
                break;
            case 'manual':
                $fixtures = $this->saveManualFixtures($teams, $auction_id);
                break;
            default:
                return response()->json(['error' => 'Invalid fixture type'], 400);
        }

        Fixture::insert($fixtures);
        DB::commit();

        return response()->json(['message' => 'Fixtures generated', 'count' => count($fixtures)]);
    } catch (\Exception $e) {
        DB::rollBack();
        return response()->json([
            'error' => 'Fixture generation failed',
            'details' => $e->getMessage()
        ], 500);
    }
}


   public function resetFixtures($auction_id)
{
    DB::beginTransaction();

    try {
        // 1️⃣ Delete all fixtures
        Fixture::where('auction_id', $auction_id)->delete();

        // 2️⃣ Reset points table completely
        PointsTable::where('auction_id', $auction_id)->update([
    'played' => 0,
    'won' => 0,
    'lost' => 0,
    'points' => 0,
    'net_run_rate' => 0,
    'runs_scored' => 0,
    'runs_conceded' => 0,
    'overs_faced' => 0,
    'overs_bowled' => 0,
    'sets_won' => 0,
    'sets_lost' => 0,
]);


        DB::commit();

        return response()->json([
            'message' => 'Fixtures and points table reset successfully'
        ]);
    } catch (\Exception $e) {
        DB::rollBack();

        return response()->json([
            'error' => 'Reset failed',
            'details' => $e->getMessage()
        ], 500);
    }
}

    private function generateRoundRobin($teams, $auction_id, $double = false)
    {
        $rawFixtures = [];

        for ($i = 0; $i < $teams->count(); $i++) {
            for ($j = $i + 1; $j < $teams->count(); $j++) {
                $team1 = $teams[$i];
                $team2 = $teams[$j];

                $rawFixtures[] = [
                    'team1_id' => $team1->id,
                    'team2_id' => $team2->id,
                ];

                if ($double) {
                    $rawFixtures[] = [
                        'team1_id' => $team2->id,
                        'team2_id' => $team1->id,
                    ];
                }
            }
        }

        $scheduledFixtures = $this->spreadOutMatches($rawFixtures);
        $date = Carbon::now()->addDay();
        $fixtures = [];
        $auction = \App\Models\Auction::find($auction_id);

        foreach ($scheduledFixtures as $fixture) {
            $fixtures[] = [
                'auction_id' => $auction_id,
                'team1_id' => $fixture['team1_id'],
                'team2_id' => $fixture['team2_id'],
                'date' => $date->toDateString(),
                'time' => $date->format('H:i'),
                'venue' => 'Ground ' . chr(65 + rand(0, 4)),
                'overs' => $auction->sport_type === 'cricket' ? 20 : null,
                'best_of_games' => $auction->sport_type === 'badminton' ? 3 : null,
                'sport_type' => $auction->sport_type,
                'fixture_type' => $double ? 'double_round_robin' : 'round_robin',
                'created_at' => now(),
                'updated_at' => now()
            ];
            $date->addDay();
        }

        return $fixtures;
    }

    private function spreadOutMatches($fixtures)
    {
        $schedule = [];
        $usedTeams = [];

        while (!empty($fixtures)) {
            foreach ($fixtures as $key => $fixture) {
                if (
                    !in_array($fixture['team1_id'], $usedTeams) &&
                    !in_array($fixture['team2_id'], $usedTeams)
                ) {
                    $schedule[] = $fixture;
                    $usedTeams[] = $fixture['team1_id'];
                    $usedTeams[] = $fixture['team2_id'];
                    unset($fixtures[$key]);
                }
            }
            $usedTeams = []; // Reset for the next day
        }

        return $schedule;
    }

    private function generateKnockout($teams, $auction_id)
    {
        $fixtures = [];
        $date = Carbon::now()->addDay();
        $teamIds = $teams->pluck('id')->shuffle()->toArray();

        while (count($teamIds) > 1) {
            $team1 = array_shift($teamIds);
            $team2 = array_shift($teamIds);
            $fixtures[] = $this->makeMatch($auction_id, $team1, $team2, $date, '', 'knockout');
            $date->addDay();
        }

        return $fixtures;
    }

    private function generatePlayoffs($teams, $auction_id)
    {
        $fixtures = [];
        $date = Carbon::now()->addDay();
        $sorted = $teams->sortByDesc('points');
        $teamIds = $sorted->pluck('id')->toArray();

        if (count($teamIds) < 4) return [];

        $fixtures[] = $this->makeMatch($auction_id, $teamIds[0], $teamIds[1], $date, 'Qualifier 1', 'playoff');
        $date->addDay();
        $fixtures[] = $this->makeMatch($auction_id, $teamIds[2], $teamIds[3], $date, 'Eliminator', 'playoff');
        $date->addDay();
        $fixtures[] = $this->makeMatch($auction_id, $teamIds[1], $teamIds[2], $date, 'Qualifier 2', 'playoff');
        $date->addDay();
        $fixtures[] = $this->makeMatch($auction_id, $teamIds[0], $teamIds[1], $date, 'Final', 'playoff');

        return $fixtures;
    }

    private function generateBestOf($teams, $auction_id, $matches = 3)
    {
        $fixtures = [];
        $date = Carbon::now()->addDay();
        $team1 = $teams[0];
        $team2 = $teams[1];

        for ($i = 1; $i <= $matches; $i++) {
            $fixtures[] = $this->makeMatch($auction_id, $team1->id, $team2->id, $date, "Match $i", 'best_of');
            $date->addDay();
        }

        return $fixtures;
    }

    private function generateRoyalRumble($teams, $auction_id)
    {
        $fixtures = [];
        $date = Carbon::now()->addDay();

        for ($i = 0; $i < $teams->count(); $i += 2) {
            if (!isset($teams[$i + 1])) break;
            $fixtures[] = $this->makeMatch($auction_id, $teams[$i]->id, $teams[$i + 1]->id, $date, 'Rumble Match', 'royal_rumble');
            $date->addDay();
        }

        return $fixtures;
    }

    private function makeMatch($auction_id, $team1, $team2, $date, $venue = '', $type = 'custom')
{
    $auction = \App\Models\Auction::find($auction_id);

    return [
        'auction_id' => $auction_id,
        'team1_id' => $team1,
        'team2_id' => $team2,
        'sport_type' => $auction->sport_type,
        'date' => $date->toDateString(),
        'time' => $date->format('H:i'),
        'venue' => $venue ?: 'Venue ' . chr(65 + rand(0, 4)),
        'overs' => $auction->sport_type === 'cricket' ? 20 : null,
        'best_of_games' => $auction->sport_type === 'badminton' ? 3 : null,
        'fixture_type' => $type,
        'created_at' => now(),
        'updated_at' => now()
    ];
}


public function saveManualFixtures(Request $request, $auction_id)
{
    $fixtures = $request->input('fixtures');

    foreach ($fixtures as $fixtureData) {
        $fixture = Fixture::find($fixtureData['id'] ?? null);

        if ($fixture) {
            // Update only provided fields
            $fixture->date = $fixtureData['date'] ?? $fixture->date;
            $fixture->time = $fixtureData['time'] ?? $fixture->time;
            $fixture->venue = $fixtureData['venue'] ?? $fixture->venue;
            if ($fixture->sport_type === 'cricket' && isset($fixtureData['overs'])) {
            $fixture->overs = $fixtureData['overs'];
            }
            if ($fixture->sport_type === 'badminton' && isset($fixtureData['best_of_games'])) {
            $fixture->best_of_games = $fixtureData['best_of_games'];
            }
            $fixture->fixture_type = $fixtureData['fixture_type'] ?? $fixture->fixture_type;

            if (isset($fixtureData['team1_id'])) {
                $fixture->team1_id = $fixtureData['team1_id'];
            }

            if (isset($fixtureData['team2_id'])) {
                $fixture->team2_id = $fixtureData['team2_id'];
            }
            if (isset($fixture['team1_id'], $fixture['team2_id']) && $fixture['team1_id'] === $fixture['team2_id']) {
            return response()->json([
                'error' => 'Both teams cannot be the same for a fixture.'
            ], 422); // Unprocessable Entity status code
        }
            $fixture->save();
        } else {
           $auction = \App\Models\Auction::find($auction_id);

           $cleanData = $fixtureData;
           $cleanData['sport_type'] = $auction->sport_type;

            // ❌ remove invalid fields
           if ($auction->sport_type === 'badminton') {
            unset($cleanData['overs']);
           }
           if ($auction->sport_type === 'cricket') {
           unset($cleanData['best_of_games']);
           }

Fixture::create(array_merge(
  ['auction_id' => $auction_id],
  $cleanData
));

        }
    }

    return response()->json(['message' => 'Fixtures updated successfully']);
}


public function deleteFixture($auction_id, $fixture_id)
{
    $fixture = Fixture::where('auction_id', $auction_id)
        ->where('id', $fixture_id)
        ->first();

    if (!$fixture) {
        return response()->json(['error' => 'Fixture not found'], 404);
    }

    DB::beginTransaction();

    try {
        // 🔥 IMPORTANT: rollback points if completed
        $this->rollbackTeamPoints($fixture);

        $fixture->delete();

        DB::commit();

        return response()->json(['message' => 'Fixture deleted and points updated']);
    } catch (\Exception $e) {
        DB::rollBack();

        return response()->json([
            'error' => 'Failed to delete fixture',
            'details' => $e->getMessage()
        ], 500);
    }
}


public function updateStatus(Request $request, $fixture_id)
{
    $request->validate([
        'status' => 'required|in:scheduled,live,completed',
    ]);

    $fixture = Fixture::findOrFail($fixture_id);

    $fixture->status = $request->status;
    $fixture->save();

    return response()->json([
        'message' => 'Match status updated',
        'status' => $fixture->status
    ]);
}

public function saveResult(Request $request, $fixture_id)
{
    $fixture = Fixture::findOrFail($fixture_id);

    if ($fixture->status === 'completed') {
      return response()->json([
        'message' => 'Result already saved. Points not recalculated.',
        'fixture' => $fixture
    ]);
}


    if ($fixture->sport_type === 'cricket') {

        $request->validate([
            'team1_score' => 'required|integer|min:0',
            'team2_score' => 'required|integer|min:0',
            'team1_wickets' => 'nullable|integer|min:0|max:10',
            'team2_wickets' => 'nullable|integer|min:0|max:10',
            'winner_team_id' => 'required|exists:teams,id',
            'result_text' => 'required|string',
        ]);

        $fixture->update([
            'team1_score' => $request->team1_score,
            'team2_score' => $request->team2_score,
            'team1_wickets' => $request->team1_wickets,
            'team2_wickets' => $request->team2_wickets,
            'winner_team_id' => $request->winner_team_id,
            'result_text' => $request->result_text,
            'status' => 'completed',
        ]);
    }

    if ($fixture->sport_type === 'badminton') {

        $request->validate([
            'match_type' => 'required|in:singles,doubles,mixed',
            'best_of_games' => 'required|integer|in:1,3,5',
            'game_scores' => 'required|array',
            'winner_team_id' => 'required|exists:teams,id',
            'result_text' => 'required|string',
        ]);

        $fixture->update([
            'match_type' => $request->match_type,
            'best_of_games' => $request->best_of_games,
            'game_scores' => $request->game_scores,
            'winner_team_id' => $request->winner_team_id,
            'result_text' => $request->result_text,
            'status' => 'completed',
        ]);
    }

    $this->updateTeamPoints($fixture);

    return response()->json([
        'message' => 'Match result saved successfully',
        'fixture' => $fixture
    ]);
}

public function fixturesByAuction($auction_id)
{
    $fixtures = Fixture::where('auction_id', $auction_id)
        ->with(['team1', 'team2', 'winner'])
        ->orderBy('date')
        ->orderBy('time')
        ->get();

    return response()->json([
        'fixtures' => $fixtures
    ]);
}

private function updateTeamPoints(Fixture $fixture)
{
    $team1Id = $fixture->team1_id;
    $team2Id = $fixture->team2_id;
    $winnerId = $fixture->winner_team_id;

    // Ensure rows exist
    $this->ensurePointsRow($fixture->auction_id, $team1Id);
    $this->ensurePointsRow($fixture->auction_id, $team2Id);

    $team1Row = PointsTable::where('auction_id', $fixture->auction_id)
        ->where('team_id', $team1Id)->first();

    $team2Row = PointsTable::where('auction_id', $fixture->auction_id)
        ->where('team_id', $team2Id)->first();

    // Played increment
    $team1Row->increment('played');
    $team2Row->increment('played');

    // Winner logic
    if ($winnerId === $team1Id) {
        $team1Row->increment('won');
        $team1Row->increment('points', 2);
        $team2Row->increment('lost');
    } elseif ($winnerId === $team2Id) {
        $team2Row->increment('won');
        $team2Row->increment('points', 2);
        $team1Row->increment('lost');
    }

    /* =========================
     | CRICKET EXTRA
     ========================= */
if ($fixture->sport_type === 'cricket') {

    $overs = $fixture->overs ?: 20;

    // Team 1
    $team1Row->runs_scored += $fixture->team1_score;
    $team1Row->runs_conceded += $fixture->team2_score;
    $team1Row->overs_faced += $overs;
    $team1Row->overs_bowled += $overs;

    // Team 2
    $team2Row->runs_scored += $fixture->team2_score;
    $team2Row->runs_conceded += $fixture->team1_score;
    $team2Row->overs_faced += $overs;
    $team2Row->overs_bowled += $overs;

    // 🔢 Calculate NRR
    $team1Row->net_run_rate =
        ($team1Row->runs_scored / max(1, $team1Row->overs_faced)) -
        ($team1Row->runs_conceded / max(1, $team1Row->overs_bowled));

    $team2Row->net_run_rate =
        ($team2Row->runs_scored / max(1, $team2Row->overs_faced)) -
        ($team2Row->runs_conceded / max(1, $team2Row->overs_bowled));
}


    /* =========================
     | BADMINTON EXTRA
     ========================= */
    if ($fixture->sport_type === 'badminton' && is_array($fixture->game_scores)) {
        foreach ($fixture->game_scores as $game) {
            if ($game['team1'] > $game['team2']) {
                $team1Row->increment('sets_won');
                $team2Row->increment('sets_lost');
            } else {
                $team2Row->increment('sets_won');
                $team1Row->increment('sets_lost');
            }
        }
    }

    $team1Row->save();
    $team2Row->save();
}


private function ensurePointsRow($auctionId, $teamId)
{
    PointsTable::firstOrCreate([
        'auction_id' => $auctionId,
        'team_id' => $teamId
    ]);
}

public function pointsTable($auction_id)
{
    // 🔑 Ensure every team has a row
    $teams = Team::where('auction_id', $auction_id)->get();

    foreach ($teams as $team) {
        PointsTable::firstOrCreate(
            [
                'auction_id' => $auction_id,
                'team_id' => $team->id,
            ],
            [
                'played' => 0,
                'won' => 0,
                'lost' => 0,
                'points' => 0,
                'net_run_rate' => 0,
                'sets_won' => 0,
                'sets_lost' => 0,
            ]
        );
    }

    // 🏆 Fetch sorted table
    $table = PointsTable::where('auction_id', $auction_id)
        ->with('team')
        ->orderByDesc('points')
        ->orderByDesc('net_run_rate')
        ->orderByDesc('won')
        ->get();

    return response()->json([
        'points_table' => $table
    ]);
}


private function rollbackTeamPoints(Fixture $fixture)
{
    if ($fixture->status !== 'completed') {
        return;
    }

    $team1Id = $fixture->team1_id;
    $team2Id = $fixture->team2_id;
    $winnerId = $fixture->winner_team_id;

    $team1Row = PointsTable::where('auction_id', $fixture->auction_id)
        ->where('team_id', $team1Id)->first();

    $team2Row = PointsTable::where('auction_id', $fixture->auction_id)
        ->where('team_id', $team2Id)->first();

    if (!$team1Row || !$team2Row) {
        return;
    }

    /* 🔁 Played */
    $team1Row->decrement('played');
    $team2Row->decrement('played');

    /* 🔁 Winner / Loser */
    if ($winnerId === $team1Id) {
        $team1Row->decrement('won');
        $team1Row->decrement('points', 2);
        $team2Row->decrement('lost');
    } elseif ($winnerId === $team2Id) {
        $team2Row->decrement('won');
        $team2Row->decrement('points', 2);
        $team1Row->decrement('lost');
    }

    /* 🏸 BADMINTON: rollback sets */
    if ($fixture->sport_type === 'badminton' && is_array($fixture->game_scores)) {
        foreach ($fixture->game_scores as $game) {
            if ($game['team1'] > $game['team2']) {
                $team1Row->decrement('sets_won');
                $team2Row->decrement('sets_lost');
            } else {
                $team2Row->decrement('sets_won');
                $team1Row->decrement('sets_lost');
            }
        }
    }

    if ($fixture->sport_type === 'cricket') {
    $overs = $fixture->overs ?: 20;

    $team1Row->runs_scored -= $fixture->team1_score;
    $team1Row->runs_conceded -= $fixture->team2_score;
    $team1Row->overs_faced -= $overs;
    $team1Row->overs_bowled -= $overs;

    $team2Row->runs_scored -= $fixture->team2_score;
    $team2Row->runs_conceded -= $fixture->team1_score;
    $team2Row->overs_faced -= $overs;
    $team2Row->overs_bowled -= $overs;

    $team1Row->net_run_rate =
        ($team1Row->runs_scored / max(1, $team1Row->overs_faced)) -
        ($team1Row->runs_conceded / max(1, $team1Row->overs_bowled));

    $team2Row->net_run_rate =
        ($team2Row->runs_scored / max(1, $team2Row->overs_faced)) -
        ($team2Row->runs_conceded / max(1, $team2Row->overs_bowled));
}


    $team1Row->save();
    $team2Row->save();
}

private function oversToFloat($overs)
{
    return (float) $overs; // simple case
}

}
