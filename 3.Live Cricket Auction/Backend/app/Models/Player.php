<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Player extends Model
{
    use HasFactory;

   protected $fillable = [
    'name',
    'mobile',
    'age',
    'auction_id',
    'sport_type',
    'base_price',
    'jersey_name',
    'jersey_number',
    'jersey_style',
    'jersey_size',

    // cricket
    'batting_style',
    'bowling_style',
    'playing_style',

    // badminton
    'playing_category',
    'player_style',
    'competitive_level',
    'dominant_hand',

    // image
    'image',
    'image_public_id',

    // auction
    'team_id',
    'sold_price',
    'is_sold',
    'sold_status',
    'sold_team_id',
];

    public function team()
{
    return $this->belongsTo(Team::class);
    return $this->belongsTo(Team::class, 'sold_team_id');
}
}

