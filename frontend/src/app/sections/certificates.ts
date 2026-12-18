import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CERT_TEXT, certificates, highlights } from '../certificates';
import { formatMonth, ui, type Lang } from '../i18n';
import { Reveal } from '../reveal';

/** Home section: a few highlighted certificates and a link to the full list. */
@Component({
  selector: 'app-certificates',
  imports: [RouterLink, Reveal],
  template: `
    <section id="certificates" class="section" aria-labelledby="h-certificates">
      <div class="container">
        <h2 id="h-certificates" class="section-num" reveal revealKind="heading">
          03 — {{ t().nav.certificates }}
        </h2>
        <ul class="cert-highlights" role="list">
          @for (c of items; track c.id) {
            <li class="cert-highlight" reveal>
              <p class="mono cert-highlight__meta">
                {{ c.issuer }} · <time [attr.datetime]="iso(c.issued)">{{ month(c.issued) }}</time>
              </p>
              <h3 class="cert-highlight__title">{{ c.title }}</h3>
            </li>
          }
        </ul>
        <a class="cert-all mono" [routerLink]="['/', lang(), 'certificates']">
          {{ ct().all(total) }} <span aria-hidden="true">→</span>
        </a>
      </div>
    </section>
  `,
})
export class CertificatesSection {
  readonly lang = input.required<Lang>();
  protected readonly t = computed(() => ui[this.lang()]);
  protected readonly ct = computed(() => CERT_TEXT[this.lang()]);
  protected readonly items = highlights;
  protected readonly total = certificates.length;

  protected month([year, month]: [number, number]): string {
    return formatMonth(year, month, this.lang());
  }

  protected iso([year, month]: [number, number]): string {
    return `${year}-${String(month).padStart(2, '0')}`;
  }
}
