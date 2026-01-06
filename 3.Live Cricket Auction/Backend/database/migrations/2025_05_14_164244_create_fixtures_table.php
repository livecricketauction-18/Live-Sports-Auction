<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('fixtures', function (Blueprint $table) {
            $table->id();

            $table->unsignedBigInteger('auction_id');
            $table->unsignedBigInteger('team1_id');
            $table->unsignedBigInteger('team2_id');
            $table->unsignedBigInteger('winner_team_id')->nullable();

            $table->string('sport_type');
            $table->enum('status', ['scheduled', 'live', 'completed'])->default('scheduled');

            $table->date('date');
            $table->time('time');
            $table->string('venue');
            $table->string('fixture_type')->nullable(); 
            $table->integer('overs')->nullable();
            $table->integer('team1_score')->nullable();
            $table->integer('team2_score')->nullable();
            $table->integer('team1_wickets')->nullable();
            $table->integer('team2_wickets')->nullable();
            $table->string('match_type')->nullable(); 
            $table->integer('best_of_games')->nullable(); 
            $table->json('game_scores')->nullable(); 
            $table->string('result_text')->nullable();
            $table->timestamps();

            $table->foreign('auction_id')
                  ->references('id')->on('auctions')
                  ->cascadeOnDelete();

            $table->foreign('team1_id')
                  ->references('id')->on('teams')
                  ->cascadeOnDelete();

            $table->foreign('team2_id')
                  ->references('id')->on('teams')
                  ->cascadeOnDelete();

            $table->foreign('winner_team_id')
                  ->references('id')->on('teams')
                  ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('fixtures');
    }
};
