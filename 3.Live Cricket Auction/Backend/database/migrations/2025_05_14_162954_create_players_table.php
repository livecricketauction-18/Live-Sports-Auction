<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreatePlayersTable extends Migration
{
    public function up()
    {
        Schema::create('players', function (Blueprint $table) {
            $table->id();

            $table->foreignId('auction_id')->constrained('auctions')->onDelete('cascade');
            $table->foreignId('team_id')->nullable()->constrained('teams')->nullOnDelete();

            $table->string('image')->nullable();
            $table->string('image_public_id')->nullable();

            $table->string('name');
            $table->string('mobile')->nullable();
            $table->integer('age')->nullable();
            $table->string('jersey_name')->nullable();
            $table->string('jersey_number')->nullable();
            $table->string('jersey_style')->nullable();
            $table->string('jersey_size')->nullable();
            $table->string('batting_style')->nullable();
            $table->string('bowling_style')->nullable();
            $table->string('playing_style')->nullable();
            $table->decimal('base_price', 8, 2)->nullable();
            $table->integer('sold_price')->nullable();
            $table->boolean('is_sold')->default(false);
            $table->string('sold_status')->nullable();

            $table->foreignId('sold_team_id')->nullable()->constrained('teams')->nullOnDelete();

            $table->enum('sport_type', ['cricket', 'badminton'])->default('cricket');
            $table->string('playing_category')->nullable();
            $table->string('player_style')->nullable();
            $table->string('competitive_level')->nullable();
            $table->string('dominant_hand')->nullable();

            $table->timestamps();
        });
    }

    public function down()
    {
        Schema::dropIfExists('players');
    }
}
