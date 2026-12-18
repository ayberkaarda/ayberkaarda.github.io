<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('portfolio_projects', function (Blueprint $table) {
            // Day of the first and of the latest commit; the site shows the span between them.
            $table->date('started_on')->nullable()->after('year');
            $table->date('updated_on')->nullable()->after('started_on');
        });
    }

    public function down(): void
    {
        Schema::table('portfolio_projects', function (Blueprint $table) {
            $table->dropColumn(['started_on', 'updated_on']);
        });
    }
};
