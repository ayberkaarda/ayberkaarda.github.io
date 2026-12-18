import { Component, ElementRef, afterNextRender, computed, effect, inject, input, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiteHeader } from '../header';
import { BADGE_SIZE, CERT_TEXT, badgeSrc, badgeSrcset, byIssuer, certificates } from '../certificates';
import { formatMonth, type Lang } from '../i18n';
import { person } from '../profile';
import { SeoService } from '../seo.service';

/** Every certificate, grouped by issuer, newest first within each group. */
@Component({
  selector: 'app-certificates-page',
  imports: [RouterLink, SiteHeader],
  template: `
    <app-header [lang]="lang()" [rest]="['certificates']" [inHome]="false" active="certificates" />

    <main id="main" class="page cert-page">
      <a class="pp-back mono" [routerLink]="['/', lang()]">
        <span aria-hidden="true">←</span> {{ ct().home }}
      </a>

      <header class="cert-head">
        <p class="label">{{ ct().count(total) }}</p>
        <h1 #heading tabindex="-1" class="cert-title">{{ ct().title }}</h1>
        <p class="cert-lead">{{ ct().intro }}</p>
      </header>

      @for (g of groups; track g.issuer) {
        <section class="cert-group" [attr.aria-labelledby]="'issuer-' + slug(g.issuer)">
          <h2 class="cert-group__head" [id]="'issuer-' + slug(g.issuer)">
            <!-- Issuer names are brand names: keep them out of language-specific casing. -->
            <span lang="en">{{ g.issuer }}</span>
            <span class="mono cert-group__count">{{ g.items.length }}</span>
          </h2>
          <ul class="cert-list" role="list">
            @for (c of g.items; track c.id) {
              <li class="cert">
                @if (c.badge; as badge) {
                  <img
                    class="cert-badge cert__badge"
                    [src]="badgeSrc(badge)"
                    [attr.srcset]="badgeSrcset(badge)"
                    sizes="(max-width: 639.98px) 7.5rem, 11rem"
                    [width]="badgeSize.width"
                    [height]="badgeSize.height"
                    loading="lazy"
                    decoding="async"
                    [alt]="ct().badgeAlt(c.title, c.issuer)"
                  />
                } @else {
                  <!-- No badge image from the issuer: a plain frame keeps the rows aligned. -->
                  <div class="cert-badge cert-badge--none cert__badge" aria-hidden="true">
                    <span class="mono" lang="en">{{ c.issuer }}</span>
                  </div>
                }
                <div class="cert__main">
                  <h3 class="cert__title">{{ c.title }}</h3>
                  <dl class="cert__facts">
                    <div>
                      <dt class="label">{{ ct().issued }}</dt>
                      <dd class="mono">
                        <time [attr.datetime]="iso(c.issued)">{{ month(c.issued) }}</time>
                      </dd>
                    </div>
                    @if (c.expires) {
                      <div>
                        <dt class="label">{{ ct().expires }}</dt>
                        <dd class="mono">
                          <time [attr.datetime]="iso(c.expires)">{{ month(c.expires) }}</time>
                        </dd>
                      </div>
                    }
                    @if (c.credentialId) {
                      <div>
                        <dt class="label">{{ ct().credential }}</dt>
                        <dd class="mono cert__id">{{ c.credentialId }}</dd>
                      </div>
                    }
                  </dl>
                  @if (c.note) {
                    <p class="cert__note">{{ c.note[lang()] }}</p>
                  }
                  @if (c.skills.length) {
                    <ul class="cert__skills" role="list">
                      @for (s of c.skills; track s) {
                        <li class="mono">{{ s }}</li>
                      }
                    </ul>
                  }
                </div>
                @if (c.url) {
                  <a class="cert__verify mono" [href]="c.url" target="_blank" rel="noopener">
                    {{ ct().verify }}<span class="sr-only">: {{ c.title }}</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                }
              </li>
            }
          </ul>
        </section>
      }
    </main>

    <footer class="page pp-footer mono">© {{ year }} {{ person.name }}</footer>
  `,
})
export class CertificatesPage {
  /** Bound from the route's `data: { lang }`. */
  readonly lang = input.required<Lang>();

  protected readonly person = person;
  protected readonly year = new Date().getFullYear();
  protected readonly ct = computed(() => CERT_TEXT[this.lang()]);
  protected readonly groups = byIssuer(certificates);
  protected readonly total = certificates.length;
  protected readonly badgeSrc = badgeSrc;
  protected readonly badgeSrcset = badgeSrcset;
  protected readonly badgeSize = BADGE_SIZE;

  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');

  constructor() {
    const seo = inject(SeoService);
    effect(() => {
      const lang = this.lang();
      seo.update({
        lang,
        title: `${CERT_TEXT[lang].title} — ${person.name}`,
        description: CERT_TEXT[lang].description,
        rest: 'certificates',
      });
    });

    // Start reading at the page heading, as the project page does.
    afterNextRender(() => this.heading().nativeElement.focus({ preventScroll: true }));
  }

  protected month([year, month]: [number, number]): string {
    return formatMonth(year, month, this.lang());
  }

  protected iso([year, month]: [number, number]): string {
    return `${year}-${String(month).padStart(2, '0')}`;
  }

  protected slug(issuer: string): string {
    return issuer.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  }
}
