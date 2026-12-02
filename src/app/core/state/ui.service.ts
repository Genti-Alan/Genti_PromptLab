import { Injectable, signal } from '@angular/core';

/** Estado de UI compartido entre componentes (diálogos, sidebar móvil). */
@Injectable({ providedIn: 'root' })
export class UiService {
  readonly credentialsOpen = signal(false);
  /** Mensaje opcional al abrir credenciales (ej. "cargá tu key para enviar"). */
  readonly credentialsReason = signal<string | null>(null);
  readonly mobileSidebarOpen = signal(false);

  openCredentials(reason: string | null = null): void {
    this.credentialsReason.set(reason);
    this.credentialsOpen.set(true);
  }
}
