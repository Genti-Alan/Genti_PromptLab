import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { DrawerModule } from 'primeng/drawer';
import { ToastModule } from 'primeng/toast';
import { UiService } from './core/state/ui.service';
import { CredentialsDialogComponent } from './features/settings/credentials-dialog.component';
import { SidebarComponent } from './features/sidebar/sidebar.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, SidebarComponent, CredentialsDialogComponent, ToastModule, ConfirmDialogModule, DrawerModule, ButtonModule],
  template: `
    <div class="layout">
      <aside class="layout-sidebar">
        <app-sidebar />
      </aside>

      <p-drawer
        [visible]="ui.mobileSidebarOpen()"
        (visibleChange)="ui.mobileSidebarOpen.set($event)"
        position="left"
        styleClass="mobile-sidebar"
        [showCloseIcon]="false"
      >
        <app-sidebar />
      </p-drawer>

      <main class="layout-main">
        <div class="mobile-topbar">
          <p-button icon="pi pi-bars" [text]="true" (onClick)="ui.mobileSidebarOpen.set(true)" ariaLabel="Abrir menú" />
          <span class="brand">Gemini Prompt Lab</span>
        </div>
        <router-outlet />
      </main>
    </div>

    <app-credentials-dialog />
    <p-toast position="top-center" />
    <p-confirmdialog />
  `,
})
export class App {
  protected readonly ui = inject(UiService);
}
