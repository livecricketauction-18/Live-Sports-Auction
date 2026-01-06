<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class PointsTable extends Model
{
    use HasFactory;

    protected $fillable = [
        'auction_id',
        'team_id',
        'played',
        'won',
        'lost',
        'points',
        'net_run_rate',
        'sets_won',
        'sets_lost',
    ];

    public function team()
    {
        return $this->belongsTo(Team::class);
    }

    public function auction()
    {
        return $this->belongsTo(Auction::class);
    }
}
