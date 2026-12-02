import { Component, computed, input, viewChild } from '@angular/core';
import { Tooltip, TooltipModule } from 'primeng/tooltip';
import { FIELD_HELP, FieldHelpKey } from './field-help';

/**
 * Ícono (i) con una explicación simple. Se abre al pasar el mouse, con el teclado o al
 * tocarlo en el celular (autoHide=false: queda visible hasta tocar otro lugar).
 */
@Component({
  selector: 'app-info-hint',
  imports: [TooltipModule],
  template: `<i
    class="pi pi-info-circle"
    role="button"
    tabindex="0"
    [attr.aria-label]="text()"
    [pTooltip]="text()"
    tooltipEvent="both"
    tooltipPosition="top"
    [tooltipOptions]="{ tooltipStyleClass: 'info-hint-tooltip' }"
    [autoHide]="false"
    (click)="onClick($event)"
  ></i>`,
  styles: `
    :host { display: inline-flex; vertical-align: middle; margin-left: .35rem; }
    i { color: var(--p-text-muted-color); font-size: .9rem; cursor: help; outline: none; border-radius: 50%; }
    i:hover, i:focus-visible { color: var(--p-primary-color); }
  `,
})
export class InfoHintComponent {
  readonly key = input.required<FieldHelpKey>();
  protected readonly text = computed(() => FIELD_HELP[this.key()]);
  private readonly tooltip = viewChild.required(Tooltip);

  /**
   * PrimeNG oculta el tooltip al hacer click. En celular "tocar" = touchstart + click,
   * así que lo volvemos a mostrar después del click para que se pueda leer.
   */
  protected onClick(ev: Event): void {
    ev.preventDefault();
    ev.stopPropagation();
    setTimeout(() => this.tooltip().activate());
  }

}
