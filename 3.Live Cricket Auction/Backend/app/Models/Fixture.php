<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class Fixture extends Model
{
    use HasFactory;
    protected $fillable = [
        'auction_id',

        'team1_id',
        'team2_id',
        'winner_team_id',

        'sport_type',
        'status',

        'date',
        'time',
        'venue',
        'fixture_type',

        // Cricket
        'overs',
        'team1_score',
        'team2_score',
        'team1_wickets',
        'team2_wickets',

        // Badminton
        'match_type',
        'best_of_games',
        'game_scores',

        // Result
        'result_text',
    ];

    protected $casts = [
        'date' => 'date',
        'game_scores' => 'array',
    ];

    public function auction()
    {
        return $this->belongsTo(Auction::class);
    }

    public function team1()
    {
        return $this->belongsTo(Team::class, 'team1_id');
    }

    public function team2()
    {
        return $this->belongsTo(Team::class, 'team2_id');
    }

    public function winner()
    {
        return $this->belongsTo(Team::class, 'winner_team_id');
    }

    public function scopeCricket($query)
    {
        return $query->where('sport_type', 'cricket');
    }

    public function scopeBadminton($query)
    {
        return $query->where('sport_type', 'badminton');
    }

    public function scopeCompleted($query)
    {
        return $query->where('status', 'completed');
    }

    public function scopeLive($query)
    {
        return $query->where('status', 'live');
    }

    public function scopeScheduled($query)
    {
        return $query->where('status', 'scheduled');
    }

    public function isCricket(): bool
    {
        return $this->sport_type === 'cricket';
    }

    public function isBadminton(): bool
    {
        return $this->sport_type === 'badminton';
    }

    public function isCompleted(): bool
    {
        return $this->status === 'completed';
    }
}
