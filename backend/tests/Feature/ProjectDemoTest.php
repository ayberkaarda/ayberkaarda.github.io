<?php

namespace Tests\Feature;

use App\Models\PortfolioProject;
use App\Models\User;
use Database\Seeders\PortfolioProjectSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;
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

    public static function invalidDemoUrls(): array
    {
        return [
            'plain http' => ['http://a.vercel.app'],
            'javascript scheme' => ['javascript:alert(1)'],
            'no scheme' => ['a.vercel.app'],
            'user info' => ['https://user:pass@a.vercel.app'],
            'whitespace' => ['https://a.vercel.app/x y'],
            'too long' => ['https://a.vercel.app/'.str_repeat('a', 300)],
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
        $this->project(['demo_url' => 'https://a.github.io/app/', 'demo' => 'a-demo.gif']);
        $this->actingAs(User::factory()->create());

        $this->get('/admin')->assertOk()
            ->assertSee('name="demo_url"', false)
            ->assertSee('name="demo"', false)
            ->assertSee('value="https://a.github.io/app/"', false)
            ->assertSee('value="a-demo.gif"', false);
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
