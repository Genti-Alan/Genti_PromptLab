import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { ChatStore } from '../../core/state/chat-store.service';
import { CredentialsService } from '../../core/state/credentials.service';
import { UiService } from '../../core/state/ui.service';

const DARK_KEY = 'promptlab.dark';

@Component({
  selector: 'app-sidebar',
  imports: [ButtonModule, TagModule, TooltipModule, RouterLink, RouterLinkActive],
  template: `
    <nav class="sidebar">
      <div class="top">
        <div class="brand"><i class="pi pi-sparkles"></i> Gemini Prompt Lab</div>
        <p-button label="Nueva Charla" icon="pi pi-plus" styleClass="w-full new-chat" size="large" (onClick)="newChat()" />
      </div>

      <div class="list">
        @for (c of store.summaries(); track c.id) {
          <a class="item" [routerLink]="['/chat', c.id]" routerLinkActive="active" (click)="ui.mobileSidebarOpen.set(false)">
            <span class="name">{{ c.name }}</span>
            <span class="model">{{ c.model }}</span>
          </a>
        } @empty {
          <div class="empty">Todavía no hay charlas guardadas.</div>
        }
      </div>

      <div class="bottom">
        <p-button
          label="Configuración / API Keys"
          icon="pi pi-key"
          [text]="true"
          severity="secondary"
          styleClass="w-full justify-start"
          (onClick)="ui.openCredentials(); ui.mobileSidebarOpen.set(false)"
          [badge]="credentials.hasKey() ? undefined : '!'"
          badgeSeverity="danger"
        />
        <p-button
          [icon]="dark() ? 'pi pi-sun' : 'pi pi-moon'"
          [text]="true"
          severity="secondary"
          (onClick)="toggleDark()"
          [pTooltip]="dark() ? 'Modo claro' : 'Modo oscuro'"
          ariaLabel="Cambiar tema"
        />
      </div>
    </nav>
  `,
  styles: `
    .sidebar { display: flex; flex-direction: column; height: 100%; padding: 1rem 0.75rem; gap: 1rem;
      padding-top: max(1rem, env(safe-area-inset-top)); padding-bottom: max(1rem, env(safe-area-inset-bottom)); }
    .brand { font-weight: 700; font-size: 1.05rem; margin: 0 0.25rem 0.75rem; display: flex; gap: .5rem; align-items: center; }
    .brand i { color: var(--p-primary-color); }
    :host ::ng-deep .new-chat { border-radius: 999px; }
    .list { flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 2px; }
    .item { display: flex; flex-direction: column; padding: .6rem .75rem; border-radius: 10px; text-decoration: none; color: inherit; }
    .item:hover { background: var(--p-content-hover-background); }
    .item.active { background: var(--p-highlight-background); color: var(--p-highlight-color); }
    .name { font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .model { font-size: .75rem; color: var(--p-text-muted-color); }
    .empty { color: var(--p-text-muted-color); font-size: .9rem; padding: .5rem .75rem; }
    .bottom { display: flex; gap: .25rem; border-top: 1px solid var(--p-content-border-color); padding-top: .75rem; }
    .bottom > :first-child { flex: 1; }
    :host ::ng-deep .justify-start { justify-content: flex-start; }
  `,
})
export class SidebarComponent {
  protected readonly store = inject(ChatStore);
  protected readonly credentials = inject(CredentialsService);
  protected readonly ui = inject(UiService);
  private readonly router = inject(Router);

  protected readonly dark = signal(
    localStorage.getItem(DARK_KEY) === null
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : localStorage.getItem(DARK_KEY) === '1',
  );

  constructor() {
    document.documentElement.classList.toggle('app-dark', this.dark());
  }

  newChat(): void {
    this.ui.mobileSidebarOpen.set(false);
    // `new` + query param único fuerza un formulario limpio aunque ya estemos en /chat/new.
    this.router.navigate(['/chat', 'new'], { queryParams: { t: Date.now() } });
  }

  toggleDark(): void {
    this.dark.update((d) => !d);
    localStorage.setItem(DARK_KEY, this.dark() ? '1' : '0');
    document.documentElement.classList.toggle('app-dark', this.dark());
  }
}
