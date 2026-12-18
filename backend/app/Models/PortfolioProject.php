<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PortfolioProject extends Model
{
    protected $fillable = [
        'slug', 'repo', 'extra_repos', 'visible', 'featured', 'sort',
        'image', 'demo_url', 'demo', 'year', 'started_on', 'updated_on', 'wip', 'stack', 'texts',
    ];

    protected function casts(): array
    {
        return [
            'extra_repos' => 'array',
            'stack' => 'array',
            'texts' => 'array',
            'visible' => 'boolean',
            'featured' => 'boolean',
            'wip' => 'boolean',
            'started_on' => 'date:Y-m-d',
            'updated_on' => 'date:Y-m-d',
        ];
    }
}
