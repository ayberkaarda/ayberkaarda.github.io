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
use Illuminate\Support\Facades\Process;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class ProjectDemoTest extends TestCase
{
    use RefreshDatabase;

    private string $root;

    private string $exportPath;

    protected function setUp(): void
    {
        parent::setUp();

        $this->root = sys_get_temp_dir().'/portfolio-demo-'.uniqid();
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

    private function putDemoAssets(string $name, bool $includePoster = true): void
    {
        $directory = $this->root.'/frontend/public/projects/demos';
        File::ensureDirectoryExists($directory);
        File::put("$directory/$name.webp", 'animation');
        if ($includePoster) {
            File::put("$directory/$name-poster.webp", 'poster');
        }
    }

    public function test_demo_fields_are_saved_and_exported(): void
    {
        $project = $this->project();
        $this->actingAs(User::factory()->create());

        $this->put("/admin/projects/{$project->id}", $this->form([
            'demo_url' => 'https://chokepoint.vercel.app/',
            'demo' => 'chokepoint.gif',
        ]))->assertSessionHasNoErrors();

        $project->refresh();
        $this->assertSame('https://chokepoint.vercel.app/', $project->demo_url);
        $this->assertSame('chokepoint.gif', $project->demo);

        $this->putDemoAssets('chokepoint');
        $this->artisan('portfolio:export')->assertExitCode(0);
        $exported = $this->exported()[0];
        $this->assertSame('https://chokepoint.vercel.app/', $exported['demoUrl']);
        $this->assertSame('/projects/demos/chokepoint.gif', $exported['demo']);
    }

    public function test_animated_webp_demo_is_accepted_and_exported(): void
    {
        $project = $this->project();
        $this->actingAs(User::factory()->create());

        $this->put("/admin/projects/{$project->id}", $this->form(['demo' => 'rankwise.webp']))
            ->assertSessionHasNoErrors();

        $this->putDemoAssets('rankwise');
        $this->artisan('portfolio:export')->assertExitCode(0);
        $this->assertSame('/projects/demos/rankwise.webp', $this->exported()[0]['demo']);
    }

    public function test_empty_demo_fields_are_cleared_and_exported_as_null(): void
    {
        $project = $this->project(['demo_url' => 'https://a.netlify.app', 'demo' => 'a.gif']);
        $this->actingAs(User::factory()->create());

        $this->put("/admin/projects/{$project->id}", $this->form(['demo_url' => '', 'demo' => '']))
            ->assertSessionHasNoErrors();

        $project->refresh();
        $this->assertNull($project->demo_url);
        $this->assertNull($project->demo);

        $this->artisan('portfolio:export')->assertExitCode(0);
        $exported = $this->exported()[0];
        $this->assertArrayHasKey('demoUrl', $exported);
        $this->assertArrayHasKey('demo', $exported);
        $this->assertNull($exported['demoUrl']);
        $this->assertNull($exported['demo']);
    }

    public function test_missing_demo_poster_blocks_console_and_panel_exports_before_publish_writes(): void
    {
        $this->project(['demo' => 'tour.gif']);
        $this->putDemoAssets('tour', includePoster: false);
        File::put($this->exportPath, 'existing export');

        $this->artisan('portfolio:export')
            ->expectsOutput('a: Demo dosyası eksik: frontend/public/projects/demos/tour-poster.webp')
            ->assertExitCode(Command::FAILURE);
        $this->assertSame('existing export', File::get($this->exportPath));

        $this->actingAs(User::factory()->create())->post('/admin/export')
            ->assertSessionHas('error', 'Dışa aktarım doğrulanamadı.')
            ->assertSessionMissing('ok');
        $this->assertSame('existing export', File::get($this->exportPath));

        config(['portfolio.publish_enabled' => true, 'portfolio.publish_branch' => 'main']);
        Process::fake(fn ($process) => Process::result(
            output: ($process->command[1] ?? null) === 'rev-list' ? "0\n" : '',
        ));
        $this->post('/admin/publish')
            ->assertSessionHas('error', 'Dışa aktarım doğrulanamadı.')
            ->assertSessionMissing('ok');
        Process::assertRanTimes(fn ($process) => true, 3);
        Process::assertDidntRun(fn ($process) => in_array($process->command[1] ?? null, ['add', 'commit', 'push'], true));
        $this->assertSame('existing export', File::get($this->exportPath));
    }

    public static function validDemoUrls(): array
    {
        return [
            'maximum port' => ['https://a.vercel.app:65535/'],
            '255 characters' => [str_pad('https://a.vercel.app/', 255, 'a')],
        ];
    }

    #[DataProvider('validDemoUrls')]
    public function test_valid_demo_url_boundaries_are_saved(string $url): void
    {
        $project = $this->project();
        $this->actingAs(User::factory()->create());

        $this->put("/admin/projects/{$project->id}", $this->form(['demo_url' => $url]))
            ->assertSessionHasNoErrors();
        $this->assertSame($url, $project->refresh()->demo_url);
    }

    public static function invalidDemoUrls(): array
    {
        return [
            'plain http' => ['http://a.vercel.app'],
            'javascript scheme' => ['javascript:alert(1)'],
            'no scheme' => ['a.vercel.app'],
            'user info' => ['https://user:pass@a.vercel.app'],
            'whitespace' => ['https://a.vercel.app/x y'],
            'port zero' => ['https://a.vercel.app:0/'],
            'port out of range' => ['https://a.vercel.app:65536/'],
            'invalid IPv4' => ['https://256.256.256.256/'],
            'IPv4 literal' => ['https://127.0.0.1/'],
            'short IPv4 literal' => ['https://127.1/'],
            'hex IPv4 literal' => ['https://0x7f.0x1/'],
            'IPv6 literal' => ['https://[::1]/'],
            'single label' => ['https://localhost/'],
            '256 characters' => [str_pad('https://a.vercel.app/', 256, 'a')],
        ];
    }

    #[DataProvider('invalidDemoUrls')]
    public function test_invalid_demo_urls_are_rejected(string $url): void
    {
        $project = $this->project();
        $this->actingAs(User::factory()->create());

        $this->put("/admin/projects/{$project->id}", $this->form(['demo_url' => $url]))
            ->assertSessionHasErrors('demo_url');
        $this->assertNull($project->refresh()->demo_url);
    }

    public static function invalidDemoFiles(): array
    {
        return [
            'path traversal' => ['../secret.gif'],
            'sub folder' => ['demos/a.gif'],
            'not a gif' => ['a.mp4'],
            'upper case' => ['Demo.gif'],
            'spaces' => ['my demo.gif'],
            'double extension' => ['a.gif.php'],
        ];
    }

    #[DataProvider('invalidDemoFiles')]
    public function test_invalid_demo_file_names_are_rejected(string $file): void
    {
        $project = $this->project();
        $this->actingAs(User::factory()->create());

        $this->put("/admin/projects/{$project->id}", $this->form(['demo' => $file]))
            ->assertSessionHasErrors('demo');
        $this->assertNull($project->refresh()->demo);
    }

    public function test_panel_shows_the_demo_fields(): void
    {
        $project = $this->project(['demo_url' => 'https://a.github.io/app/', 'demo' => 'a-demo.gif']);
        $this->actingAs(User::factory()->create());

        $this->get('/admin')->assertOk()
            ->assertSee("for=\"demo-url-{$project->id}\"", false)
            ->assertSee("id=\"demo-url-{$project->id}\" name=\"demo_url\" maxlength=\"255\"", false)
            ->assertSee("for=\"demo-{$project->id}\"", false)
            ->assertSee("id=\"demo-{$project->id}\" name=\"demo\"", false)
            ->assertSee('value="https://a.github.io/app/"', false)
            ->assertSee('value="a-demo.gif"', false);
    }

    public function test_failed_update_restores_only_the_submitted_projects_form(): void
    {
        $first = $this->project(['demo_url' => 'https://a.example/', 'demo' => 'a.gif']);
        $second = $this->project([
            'slug' => 'b', 'repo' => 'B', 'demo_url' => 'https://b.example/', 'demo' => 'b.gif',
            'sort' => 2, 'year' => 2025, 'stack' => ['Go', 'SQLite'], 'texts' => ['en' => ['name' => 'Project B']],
        ]);
        $payload = $this->form([
            'project_id' => $second->id, 'sort' => 9, 'year' => 1999,
            'demo_url' => '', 'demo' => 'draft.gif',
        ]);

        $this->actingAs(User::factory()->create())->from('/admin')
            ->put("/admin/projects/{$first->id}", $payload)
            ->assertRedirect('/admin')
            ->assertSessionHasErrors('year')
            ->assertSessionHasInput('project_id', $first->id);

        $response = $this->get('/admin')->assertOk();
        $document = new DOMDocument;
        $document->loadHTML($response->getContent(), LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING);
        $xpath = new DOMXPath($document);

        foreach ([
            [$first, ['sort' => '9', 'year' => '1999', 'stack' => 'PHP', 'demo_url' => '', 'demo' => 'draft.gif', 'texts[en][name]' => 'Name en']],
            [$second, ['sort' => '2', 'year' => '2025', 'stack' => 'Go, SQLite', 'demo_url' => 'https://b.example/', 'demo' => 'b.gif', 'texts[en][name]' => 'Project B']],
        ] as [$project, $fields]) {
            $action = route('admin.projects.update', $project);
            $fields['project_id'] = (string) $project->id;
            foreach ($fields as $name => $expected) {
                $input = "//form[@action='$action']//input[@name='$name']";
                $this->assertSame(1, $xpath->query($input)->length);
                $this->assertSame($expected, $xpath->evaluate("string($input/@value)"), "$project->slug: $name");
            }
        }
    }

    public function test_import_seed_updates_existing_projects_by_slug_and_creates_missing_projects(): void
    {
        $items = array_column(json_decode(File::get(database_path('seeders/data/projects.json')), true), null, 'slug');
        $existing = $this->project([
            'slug' => 'flowyard', 'demo_url' => 'https://old.example/', 'demo' => 'old.gif',
            'texts' => ['en' => ['name' => 'Old project text']],
        ]);
        $created = count($items) - 1;

        $this->artisan('portfolio:import-seed')
            ->expectsOutput("Created $created projects, updated 1.")
            ->assertExitCode(Command::SUCCESS);

        $this->assertDatabaseCount('portfolio_projects', count($items));
        $existing->refresh();
        $this->assertSame($items['flowyard']['repo'], $existing->repo);
        $this->assertSame($items['flowyard']['texts'], $existing->texts);
        $this->assertSame($items['flowyard']['demo'], $existing->demo);
        $this->assertSame($items['flowyard']['demoUrl'] ?? null, $existing->demo_url);
        $this->assertSame($items['orrery']['demoUrl'], PortfolioProject::where('slug', 'orrery')->firstOrFail()->demo_url);
    }

    public function test_seeder_reads_optional_demo_keys(): void
    {
        $this->seed(PortfolioProjectSeeder::class);

        $items = json_decode(File::get(database_path('seeders/data/projects.json')), true);
        foreach ($items as $item) {
            $project = PortfolioProject::where('slug', $item['slug'])->firstOrFail();
            $this->assertSame($item['demoUrl'] ?? null, $project->demo_url);
            $this->assertSame($item['demo'] ?? null, $project->demo);
        }
    }
}
