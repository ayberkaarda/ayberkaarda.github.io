import { Component, ElementRef, computed, inject, input, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ui, type Lang } from './i18n';
import { THEMES, THEME_TEXT, ThemeService } from './theme';
import { ThemeIcon } from './theme-icon';

export interface MenuItem {
  id: string;
  label: string;
  /** Router commands of a page of its own; section items link to a fragment of `target`. */
  page?: string[];
}

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Small-screen section menu: a modal <dialog> that slides up from the bottom.
 * showModal() makes the rest of the page inert; Tab is kept inside the sheet,
 * Esc closes it and focus goes back to the button that opened it.
 */
@Component({
  selector: 'app-mobile-menu',
  imports: [RouterLink, ThemeIcon],
  template: `
    <dialog
      #dlg
      class="m-menu"
      [attr.aria-label]="t().menuLabel"
      (close)="onClose()"
      (click)="onBackdrop($event)"
      (keydown)="trap($event)"
    >
      <div class="m-menu__head">
        <span class="label">{{ t().menuLabel }}</span>
        <button type="button" class="m-menu__close" (click)="close()">
          {{ t().menu.close }}
        </button>
      </div>
      <nav [attr.aria-label]="t().menuLabel">
        <ul class="m-menu__list" role="list">
          @for (s of items(); track s.id) {
            <li>
              <a
                class="m-menu__link"
                [routerLink]="s.page ?? target()"
                [fragment]="s.page ? undefined : s.id"
                [class.active]="active() === s.id"
                [attr.aria-current]="active() === s.id ? current() : null"
                (click)="close()"
                >{{ s.label }}</a
              >
            </li>
          }
        </ul>
      </nav>
      <p id="m-theme-label" class="label m-menu__themes-label">{{ tt().label }}</p>
      <div class="m-menu__themes" role="group" aria-labelledby="m-theme-label">
        @for (th of themes; track th) {
          <button
            type="button"
            class="btn btn--ghost"
            [attr.aria-pressed]="th === theme.theme()"
            (click)="theme.set(th)"
          >
            <app-theme-icon [theme]="th" />
            <span>{{ tt()[th] }}</span>
          </button>
        }
      </div>
    </dialog>
  `,
})
export class MobileMenu {
  readonly lang = input.required<Lang>();
  readonly items = input<MenuItem[]>([]);
  /** routerLink commands for the section links (fragment is added per item). */
  readonly target = input<string[]>([]);
  readonly active = input('');
  /** aria-current value for the active item: a section in view, or the page being shown. */
  readonly current = input<'location' | 'page'>('location');

  protected readonly t = computed(() => ui[this.lang()]);
  protected readonly tt = computed(() => THEME_TEXT[this.lang()]);
  protected readonly theme = inject(ThemeService);
  protected readonly themes = THEMES;

  readonly isOpen = signal(false);

  private readonly dlg = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');
  private opener: HTMLElement | null = null;

  open(opener?: HTMLElement): void {
    const d = this.dlg().nativeElement;
    if (d.open) return;
    this.opener = opener ?? (document.activeElement as HTMLElement | null);
    d.showModal();
    this.isOpen.set(true);
  }

  close(): void {
    const d = this.dlg().nativeElement;
    if (d.open) d.close();
  }

  protected onClose(): void {
    this.isOpen.set(false);
    const el = this.opener;
    this.opener = null;
    if (el?.isConnected) el.focus();
  }

  /** A click on the dialog box itself (not its content) is a click on the backdrop. */
  protected onBackdrop(e: MouseEvent): void {
    const d = this.dlg().nativeElement;
    if (e.target !== d) return;
    const r = d.getBoundingClientRect();
    const inside =
      e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (!inside) this.close();
  }

  protected trap(e: KeyboardEvent): void {
    if (e.key !== 'Tab') return;
    const nodes = Array.from(
      this.dlg().nativeElement.querySelectorAll<HTMLElement>(FOCUSABLE),
    ).filter((n) => n.offsetParent !== null);
    if (!nodes.length) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
}
