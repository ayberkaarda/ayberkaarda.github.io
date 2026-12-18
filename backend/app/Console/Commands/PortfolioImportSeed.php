<?php

namespace App\Console\Commands;

use App\Models\PortfolioProject;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;

class PortfolioImportSeed extends Command
{
    protected $signature = 'portfolio:import-seed';

    protected $description = 'Create or update projects from the seed data';

    public function handle(): int
    {
        $items = json_decode(File::get(database_path('seeders/data/projects.json')), true, flags: JSON_THROW_ON_ERROR);

        [$created, $updated] = DB::transaction(function () use ($items): array {
            $created = 0;
            $updated = 0;

            foreach ($items as $item) {
                $project = PortfolioProject::updateOrCreate(
                    ['slug' => $item['slug']],
                    [
                        'repo' => $item['repo'],
                        'extra_repos' => $item['extraRepos'] ?? [],
                        'visible' => $item['visible'],
                        'featured' => $item['featured'],
                        'sort' => $item['sort'],
                        'image' => $item['image'],
                        'demo_url' => $item['demoUrl'] ?? null,
                        'demo' => $item['demo'] ?? null,
                        'year' => $item['year'],
                        'started_on' => $item['startedOn'] ?? null,
                        'updated_on' => $item['updatedOn'] ?? null,
                        'wip' => $item['wip'],
                        'stack' => $item['stack'],
                        'texts' => $item['texts'],
                    ],
                );

                if ($project->wasRecentlyCreated) {
                    $created++;
                } elseif ($project->wasChanged()) {
                    $updated++;
                }
            }

            return [$created, $updated];
        });

        $this->info("Created $created projects, updated $updated.");

        return self::SUCCESS;
    }
}
