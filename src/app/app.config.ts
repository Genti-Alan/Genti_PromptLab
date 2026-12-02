import { registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';
import { ApplicationConfig, LOCALE_ID, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';
import { ConfirmationService, MessageService } from 'primeng/api';
import { providePrimeNG } from 'primeng/config';

import { routes } from './app.routes';
import { provideDataAccess } from './core/data/data-access.providers';
import { DataStore } from './core/data/repositories';
import { ChatStore } from './core/state/chat-store.service';
import { CredentialsService } from './core/state/credentials.service';
import { ES_TRANSLATION } from './primeng-es';

registerLocaleData(localeEs);

const PromptLabPreset = definePreset(Aura, {
  semantic: {
    primary: {
      50: '{indigo.50}', 100: '{indigo.100}', 200: '{indigo.200}', 300: '{indigo.300}', 400: '{indigo.400}',
      500: '{indigo.500}', 600: '{indigo.600}', 700: '{indigo.700}', 800: '{indigo.800}', 900: '{indigo.900}', 950: '{indigo.950}',
    },
  },
});

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    { provide: LOCALE_ID, useValue: 'es' }, // números como 2.048 y 0,7
    provideRouter(routes, withComponentInputBinding()),
    providePrimeNG({
      theme: { preset: PromptLabPreset, options: { darkModeSelector: '.app-dark' } },
      ripple: true,
      translation: ES_TRANSLATION,
    }),
    MessageService,
    ConfirmationService,

    // ─── Acceso a datos ───────────────────────────────────────────────
    // Hoy: SQLite local (web = jeep-sqlite/IndexedDB, Android = SQLite nativo).
    // Para migrar a un backend: provideDataAccess({ backend: 'http', apiBaseUrl: 'https://...' })
    provideDataAccess({ backend: 'sqlite' }),

    provideAppInitializer(async () => {
      // inject() solo funciona antes del primer await.
      const [store, chats, credentials] = [inject(DataStore), inject(ChatStore), inject(CredentialsService)];
      await store.init();
      await Promise.all([chats.refresh(), credentials.load()]);
    }),
  ],
};
