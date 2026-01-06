<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::create('auctions', function (Blueprint $table) {
            $table->id();

            $table->enum('sport_type', ['cricket', 'badminton'])->default('cricket');

            $table->string('auction_logo')->nullable();
            $table->string('auction_logo_public_id')->nullable();

            $table->string('auction_name');
            $table->string('auction_season');
            $table->string('auction_code')->unique();
            $table->date('auction_date');
            $table->time('auction_time');
            $table->integer('points_per_team');
            $table->integer('base_bid');
            $table->integer('bid_increase_by');
            $table->integer('max_players_per_team');
            $table->integer('min_players_per_team');

            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('auctions');
    }
};
