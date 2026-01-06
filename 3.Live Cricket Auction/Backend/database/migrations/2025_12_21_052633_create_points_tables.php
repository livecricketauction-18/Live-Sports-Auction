<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('points_tables', function (Blueprint $table) {
            $table->id();

            $table->unsignedBigInteger('auction_id');
            $table->unsignedBigInteger('team_id');

            /* ================= COMMON ================= */
            $table->integer('played')->default(0);
            $table->integer('won')->default(0);
            $table->integer('lost')->default(0);
            $table->integer('points')->default(0);

            /* ================= CRICKET ================= */
            $table->integer('runs_scored')->default(0);
            $table->integer('runs_conceded')->default(0);
            $table->decimal('overs_faced', 6, 2)->default(0);
            $table->decimal('overs_bowled', 6, 2)->default(0);
            $table->float('net_run_rate')->default(0);

            /* ================= BADMINTON ================= */
            $table->integer('sets_won')->default(0);
            $table->integer('sets_lost')->default(0);

            $table->timestamps();

            /* ================= CONSTRAINTS ================= */
            $table->unique(['auction_id', 'team_id']);

            $table->foreign('auction_id')
                ->references('id')
                ->on('auctions')
                ->cascadeOnDelete();

            $table->foreign('team_id')
                ->references('id')
                ->on('teams')
                ->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('points_tables');
    }
};
