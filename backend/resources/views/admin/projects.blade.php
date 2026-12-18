@extends('admin.layout')

@section('title', 'Projeler')

@section('content')
  <div class="row" style="justify-content: space-between;">
    <h1>Projeler</h1>
    <form method="post" action="{{ route('logout') }}">@csrf<button class="ghost" type="submit">Çıkış</button></form>
  </div>
  <p class="muted">
    Yalnızca <strong>Görünür</strong> işaretli projeler sitede yer alır. GitHub'a eklediğin yeni repolar kendiliğinden
    sitede çıkmaz; aşağıdan elle eklersin.
  </p>

  @if (session('ok')) <div class="flash ok">{{ session('ok') }}</div> @endif
  @if (session('error')) <div class="flash error">{{ session('error') }}</div> @endif
  @if ($errors->any())
    <div class="flash error">
      @foreach ($errors->all() as $e) <div>{{ $e }}</div> @endforeach
    </div>
  @endif
  @unless ($githubOk)
    <div class="flash error">GitHub'a ulaşılamadı; repo listesi boş. Mevcut projeler etkilenmez.</div>
  @endunless
  @if ($privateOrMissing->isNotEmpty())
    <div class="flash error">
      Bu projelerin repoları herkese açık listede yok (gizli ya da silinmiş olabilir):
      {{ $privateOrMissing->implode(', ') }}
    </div>
  @endif

  <div class="row">
    <form method="post" action="{{ route('admin.export') }}">@csrf<button class="ghost" type="submit">Dışa aktar (projects.json)</button></form>
    @if ($publishEnabled)
      <form method="post" action="{{ route('admin.publish') }}">@csrf<button type="submit">Yayınla (commit + push)</button></form>
    @else
      <span class="muted">Yayınla düğmesi kapalı: .env içinde PORTFOLIO_PUBLISH_ENABLED=true</span>
    @endif
  </div>

  <h2>Siteye eklenmiş projeler ({{ $projects->count() }})</h2>

  @foreach ($projects as $p)
    @php
      $hasOldInput = old('project_id') == $p->id;
      $fieldValue = static function (string $name, $default = null) use ($hasOldInput) {
        $value = $hasOldInput ? old($name, $default) : $default;
        return is_scalar($value) || $value === null ? $value : $default;
      };
    @endphp
    <div class="card">
      <div class="row" style="justify-content: space-between;">
        <strong>{{ $p->texts['en']['name'] ?? $p->slug }}</strong>
        <span>
          <span class="pill {{ $p->visible ? 'on' : '' }}">{{ $p->visible ? 'görünür' : 'gizli' }}</span>
          <a href="https://github.com/{{ $githubUser }}/{{ $p->repo }}" target="_blank" rel="noopener">{{ $p->repo }}</a>
        </span>
      </div>

      <form method="post" action="{{ route('admin.projects.update', $p) }}">
        @csrf @method('PUT')
        <input type="hidden" name="project_id" value="{{ $p->id }}">
        <div class="row" style="margin-top:.6rem;">
          <label class="check"><input type="checkbox" name="visible" value="1" @checked($hasOldInput ? filter_var(old('visible'), FILTER_VALIDATE_BOOLEAN) : $p->visible)> Görünür</label>
          <label class="check"><input type="checkbox" name="featured" value="1" @checked($hasOldInput ? filter_var(old('featured'), FILTER_VALIDATE_BOOLEAN) : $p->featured)> Öne çıkan</label>
          <label class="check"><input type="checkbox" name="wip" value="1" @checked($hasOldInput ? filter_var(old('wip'), FILTER_VALIDATE_BOOLEAN) : $p->wip)> Geliştiriliyor</label>
        </div>

        <div class="grid">
          <div><label>Sıra</label><input type="number" name="sort" min="0" value="{{ $fieldValue('sort', $p->sort) }}"></div>
          <div><label>Yıl</label><input type="number" name="year" value="{{ $fieldValue('year', $p->year) }}"></div>
          <div><label>Teknolojiler (virgülle)</label><input type="text" name="stack" value="{{ $fieldValue('stack', implode(', ', $p->stack ?? [])) }}"></div>
        </div>

        <div class="grid">
          <div>
            <label for="started-on-{{ $p->id }}">İlk commit</label>
            <input type="date" id="started-on-{{ $p->id }}" name="started_on"
              value="{{ $fieldValue('started_on', $p->started_on?->format('Y-m-d')) }}">
          </div>
          <div>
            <label for="updated-on-{{ $p->id }}">Son commit</label>
            <input type="date" id="updated-on-{{ $p->id }}" name="updated_on"
              value="{{ $fieldValue('updated_on', $p->updated_on?->format('Y-m-d')) }}">
          </div>
        </div>

        <div class="grid">
          <div>
            <label for="demo-url-{{ $p->id }}">Canlı demo adresi (isteğe bağlı, yalnızca https)</label>
            <input type="url" id="demo-url-{{ $p->id }}" name="demo_url" maxlength="255" placeholder="https://proje.vercel.app"
              value="{{ $fieldValue('demo_url', $p->demo_url) }}">
          </div>
          <div>
            <label for="demo-{{ $p->id }}">Demo kaydı (isteğe bağlı, assets-src/projects/demos içindeki .gif ya da animasyonlu .webp)</label>
            <input type="text" id="demo-{{ $p->id }}" name="demo" maxlength="100" pattern="[a-z0-9]+(-[a-z0-9]+)*\.(gif|webp)" placeholder="proje.gif"
              value="{{ $fieldValue('demo', $p->demo) }}">
          </div>
        </div>

        <details>
          <summary>Metinler (TR / EN / FR / DE)</summary>
          @foreach ($languages as $lang)
            @php $t = $p->texts[$lang] ?? []; @endphp
            <div class="lang">
              <strong>{{ strtoupper($lang) }}</strong>
              <label>Ad</label>
              <input type="text" name="texts[{{ $lang }}][name]" value="{{ $fieldValue("texts.$lang.name", $t['name'] ?? '') }}" required>
              <label>Tek satır özet</label>
              <input type="text" name="texts[{{ $lang }}][summary]" value="{{ $fieldValue("texts.$lang.summary", $t['summary'] ?? '') }}" required>
              <label>Açıklama</label>
              <textarea name="texts[{{ $lang }}][description]" required>{{ $fieldValue("texts.$lang.description", $t['description'] ?? '') }}</textarea>
              <label>Öne çıkanlar (her satıra bir madde)</label>
              <textarea name="texts[{{ $lang }}][highlights]">{{ $fieldValue("texts.$lang.highlights", implode("\n", $t['highlights'] ?? [])) }}</textarea>
              <label>Detay (isteğe bağlı, en fazla 6000 karakter)</label>
              <textarea name="texts[{{ $lang }}][details]" rows="10" maxlength="6000"
                placeholder="## Genel bakış&#10;Boş satırla ayrılan paragraflar.&#10;&#10;## Mimari&#10;- Madde bir&#10;- Madde iki&#10;&#10;Yalnızca ## başlık, paragraf ve - madde; başka biçim yorumlanmaz.">{{ $fieldValue("texts.$lang.details", $t['details'] ?? '') }}</textarea>
            </div>
          @endforeach
        </details>

        <p><button type="submit">Kaydet</button></p>
      </form>
    </div>
  @endforeach

  <h2>GitHub'daki diğer açık repolar ({{ $available->count() }})</h2>
  <p class="muted">Eklenen proje önce gizli olur. Metinleri düzenleyip "Görünür" yapınca siteye girer.</p>
  @forelse ($available as $r)
    <div class="card row" style="justify-content: space-between;">
      <div>
        <a href="{{ $r['url'] }}" target="_blank" rel="noopener">{{ $r['name'] }}</a>
        @if ($r['fork']) <span class="pill">fork</span> @endif
        <div class="muted">{{ $r['language'] ?? '—' }} · {{ $r['description'] ?? 'açıklama yok' }}</div>
      </div>
      <form method="post" action="{{ route('admin.projects.store') }}">
        @csrf
        <input type="hidden" name="repo" value="{{ $r['name'] }}">
        <button class="ghost" type="submit">Ekle (gizli)</button>
      </form>
    </div>
  @empty
    <p class="muted">Eklenecek başka açık repo yok.</p>
  @endforelse
@endsection
