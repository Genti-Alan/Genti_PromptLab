import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'chat/new' },
  {
    path: 'chat/:id',
    loadComponent: () => import('./features/chat/chat-page.component').then((m) => m.ChatPageComponent),
  },
  { path: '**', redirectTo: 'chat/new' },
];
