<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::create('teams', function (Blueprint $table) {
            $table->id();

            $table->string('team_logo')->nullable();
            $table->string('team_logo_public_id')->nullable();

            $table->string('team_name');
            $table->string('team_short_name');
            $table->string('team_code')->unique();
            $table->string('owner_name');
            $table->string('owner_contact');
            $table->decimal('amount_available', 12, 2);
            $table->text('details')->nullable();

            $table->foreignId('auction_id')->constrained('auctions')->onDelete('cascade');

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('teams');
    }
};
