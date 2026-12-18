<?php

namespace Tests\Feature;

use App\Models\PortfolioProject;
use App\Models\User;
use Database\Seeders\PortfolioProjectSeeder;
use DOMDocument;
use DOMXPath;
use Illuminate\Console\Command;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class ProjectDatesTest extends TestCase
{
    use RefreshDatabase;

    private string $root;

    private string $exportPath;

    protected function setUp(): void
    {
        parent::setUp();

        $this->root = sys_get_temp_dir().'/portfolio-dates-'.uniqid();
        $this->exportPath = $this->root.'/frontend/public/data/projects.json';
        File::ensureDirectoryExists(dirname($this->exportPath));
        config([
            'portfolio.export_path' => $this->exportPath,
            'portfolio.repo_root' => $this->root,
            'portfolio.allow_remote_admin' => false,
        ]);
        Cache::flush();
        Http::fake(['api.github.com/*' => Http::response([
            ['name' => 'A', 'html_url' => 'https://github.com/ayberkaarda/A'],
        ])]);
    }

    protected function tearDown(): void
    {
        File::deleteDirectory($this->root);
        parent::tearDown();
    }

    private function form(array $extra = []): array
    {
        return [
            'visible' => '1', 'sort' => 1, 'year' => 2026, 'stack' => 'PHP',
            'texts' => collect(config('portfolio.languages'))->mapWithKeys(fn ($l) => [$l => [
                'name' => "Name $l", 'summary' => 'Summary', 'description' => 'Description', 'highlights' => '',
            ]])->all(),
            ...$extra,
        ];
    }

    private function project(array $attributes = []): PortfolioProject
    {
        return PortfolioProject::create(['slug' => 'a', 'repo' => 'A', 'visible' => true, 'sort' => 1, ...$attributes]);
    }

    private function exported(): array
    {
        return json_decode(File::get($this->exportPath), true)['projects'];
    }

    public function test_dates_are_saved_and_exported_as_iso_days(): void
    {
        $project = $this->project();
        $this->actingAs(User::factory()->create());

        $this->put("/admin/projects/{$project->id}", $this->form([
            'started_on' => '2025-05-18',
            'updated_on' => '2026-10-19',
        ]))->assertSessionHasNoErrors();

        $project->refresh();
        $this->assertSame('2025-05-18', $project->started_on->format('Y-m-d'));
        $this->assertSame('2026-10-19', $project->updated_on->format('Y-m-d'));

        $this->artisan('portfolio:export')->assertExitCode(0);
        $exported = $this->exported()[0];
        $this->assertSame('2025-05-18', $exported['startedOn']);
        $this->assertSame('2026-10-19', $exported['updatedOn']);
    }

    public function test_same_day_and_single_dates_are_accepted(): void
    {
        $project = $this->project();
        $this->actingAs(User::factory()->create());

        $this->put("/admin/projects/{$project->id}", $this->form([
            'started_on' => '2026-12-14', 'updated_on' => '2026-12-14',
        ]))->assertSessionHasNoErrors();
        $this->assertSame('2026-12-14', $project->refresh()->updated_on->format('Y-m-d'));

        $this->put("/admin/projects/{$project->id}", $this->form([
            'started_on' => '', 'updated_on' => '2026-12-14',
        ]))->assertSessionHasNoErrors();
        $project->refresh();
        $this->assertNull($project->started_on);
        $this->assertSame('2026-12-14', $project->updated_on->format('Y-m-d'));
    }

    public function test_empty_dates_are_cleared_and_exported_as_null(): void
    {
        $project = $this->project(['started_on' => '2026-01-02', 'updated_on' => '2026-03-04']);
        $this->actingAs(User::factory()->create());

        $this->put("/admin/projects/{$project->id}", $this->form(['started_on' => '', 'updated_on' => '']))
            ->assertSessionHasNoErrors();

        $project->refresh();
        $this->assertNull($project->started_on);
        $this->assertNull($project->updated_on);

        $this->artisan('portfolio:export')->assertExitCode(0);
        $exported = $this->exported()[0];
        $this->assertArrayHasKey('startedOn', $exported);
        $this->assertArrayHasKey('updatedOn', $exported);
        $this->assertNull($exported['startedOn']);
        $this->assertNull($exported['updatedOn']);
    }

    public static function invalidDates(): array
    {
        return [
            'day first' => ['18-05-2025'],
            'slashes' => ['2025/05/18'],
            'no padding' => ['2025-5-18'],
            'impossible day' => ['2025-02-30'],
            'month 13' => ['2025-13-01'],
            'with time' => ['2025-05-18 10:00:00'],
            'free text' => ['last spring'],
        ];
    }

    #[DataProvider('invalidDates')]
    public function test_malformed_dates_are_rejected(string $value): void
    {
        $project = $this->project();
        $this->actingAs(User::factory()->create());

        $this->put("/admin/projects/{$project->id}", $this->form(['started_on' => $value, 'updated_on' => $value]))
            ->assertSessionHasErrors(['started_on', 'updated_on']);
        $project->refresh();
        $this->assertNull($project->started_on);
        $this->assertNull($project->updated_on);
    }

    public function test_last_commit_before_first_commit_is_rejected(): void
    {
        $project = $this->project(['started_on' => '2026-01-02', 'updated_on' => '2026-03-04']);
        $this->actingAs(User::factory()->create());

        $this->put("/admin/projects/{$project->id}", $this->form([
            'started_on' => '2026-10-19', 'updated_on' => '2026-10-18',
        ]))->assertSessionHasErrors(['updated_on' => 'Son commit tarihi ilk commit tarihinden önce olamaz.']);

        $project->refresh();
        $this->assertSame('2026-01-02', $project->started_on->format('Y-m-d'));
        $this->assertSame('2026-03-04', $project->updated_on->format('Y-m-d'));
    }

    public function test_panel_shows_the_date_fields_and_restores_rejected_input(): void
    {
        $project = $this->project(['started_on' => '2026-11-11', 'updated_on' => '2026-11-14']);
        $this->actingAs(User::factory()->create());

        $this->get('/admin')->assertOk()
            ->assertSee("for=\"started-on-{$project->id}\"", false)
            ->assertSee("id=\"started-on-{$project->id}\" name=\"started_on\"", false)
            ->assertSee("for=\"updated-on-{$project->id}\"", false)
            ->assertSee("id=\"updated-on-{$project->id}\" name=\"updated_on\"", false)
            ->assertSee('value="2026-11-11"', false)
            ->assertSee('value="2026-11-14"', false);

        $this->from('/admin')->put("/admin/projects/{$project->id}", $this->form([
            'started_on' => '2026-12-01', 'updated_on' => '2026-11-30',
        ]))->assertRedirect('/admin')->assertSessionHasErrors('updated_on');

        $document = new DOMDocument;
        $document->loadHTML($this->get('/admin')->getContent(), LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING);
        $xpath = new DOMXPath($document);
        $action = route('admin.projects.update', $project);
        $this->assertSame('2026-12-01', $xpath->evaluate("string(//form[@action='$action']//input[@name='started_on']/@value)"));
        $this->assertSame('2026-11-30', $xpath->evaluate("string(//form[@action='$action']//input[@name='updated_on']/@value)"));
    }

    public function test_seeder_and_import_seed_read_the_date_keys(): void
    {
        $items = json_decode(File::get(database_path('seeders/data/projects.json')), true);

        $this->seed(PortfolioProjectSeeder::class);
        foreach ($items as $item) {
            $project = PortfolioProject::where('slug', $item['slug'])->firstOrFail();
            $this->assertSame($item['startedOn'] ?? null, $project->started_on?->format('Y-m-d'), $item['slug']);
            $this->assertSame($item['updatedOn'] ?? null, $project->updated_on?->format('Y-m-d'), $item['slug']);
        }

        PortfolioProject::query()->update(['started_on' => null, 'updated_on' => null]);
        $this->artisan('portfolio:import-seed')
            ->expectsOutput('Created 0 projects, updated '.count($items).'.')
            ->assertExitCode(Command::SUCCESS);

        foreach ($items as $item) {
            $project = PortfolioProject::where('slug', $item['slug'])->firstOrFail();
            $this->assertSame($item['startedOn'] ?? null, $project->started_on?->format('Y-m-d'), $item['slug']);
            $this->assertSame($item['updatedOn'] ?? null, $project->updated_on?->format('Y-m-d'), $item['slug']);
        }
    }

    public function test_seed_dates_are_ordered_and_match_the_year(): void
    {
        $items = json_decode(File::get(database_path('seeders/data/projects.json')), true);

        foreach ($items as $item) {
            $this->assertMatchesRegularExpression('/\A\d{4}-\d{2}-\d{2}\z/', $item['startedOn'], $item['slug']);
            $this->assertMatchesRegularExpression('/\A\d{4}-\d{2}-\d{2}\z/', $item['updatedOn'], $item['slug']);
            $this->assertLessThanOrEqual($item['updatedOn'], $item['startedOn'], $item['slug']);
            $this->assertSame((int) substr($item['startedOn'], 0, 4), $item['year'], $item['slug']);
        }
    }
}
