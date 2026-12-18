<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('portfolio_projects', function (Blueprint $table) {
            // Live deployment of the project (https only, validated by the panel).
            $table->string('demo_url')->nullable()->after('image');
            // Source file name of an animated recording, e.g. "chokepoint.gif".
            $table->string('demo')->nullable()->after('demo_url');
        });
    }

    public function down(): void
    {
        Schema::table('portfolio_projects', function (Blueprint $table) {
            $table->dropColumn(['demo_url', 'demo']);
        });
    }
};
